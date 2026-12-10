import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { DirectoryService } from "../directory";
import { UsersService } from "../users";
import { ClinicalService } from "../records/clinical.service";
import { NotificationsService } from "../notifications/notifications.service";
import type { Identity } from "../auth/auth.types";
import {
  ProductDto,
  PharmacyOrderDto,
  PharmacistScopeDto,
  PharmacyReviewDto,
  PharmacyTransitionDto,
} from "./pharmacy.dto";
@Injectable()
export class PharmacyService {
  async logisticsOffer(c: PoolClient, actor: string, id: string) {
    const r = (
      await c.query(
        "SELECT id,patient_user_id,organization_id,address,state FROM pharmacy_orders WHERE id=$1 AND patient_user_id=$2 AND mode='delivery' AND state='dispatched' AND paid_at IS NOT NULL FOR UPDATE",
        [id, actor],
      )
    ).rows[0];
    if (!r) throw new NotFoundException();
    await this.users.assertCurrentConsentInTransaction(c, actor);
    await this.directory.pharmacyAccess(c, r.organization_id);
    const products = (
      await c.query(
        "SELECT p.active,p.restricted,p.cold_chain FROM pharmacy_order_items i JOIN pharmacy_products p ON p.id=i.product_id WHERE i.order_id=$1 FOR SHARE OF p",
        [id],
      )
    ).rows;
    if (
      !products.length ||
      products.some((p) => !p.active || p.restricted || p.cold_chain)
    )
      throw new ConflictException();
    return {
      ...r,
      facility_address: await this.directory.fulfillmentLocation(
        c,
        r.organization_id,
      ),
    };
  }
  async completeDelivery(
    c: PoolClient,
    id: string,
    actor: string,
    evidence: string,
  ) {
    const seed = (
      await c.query("SELECT patient_user_id FROM pharmacy_orders WHERE id=$1", [
        id,
      ])
    ).rows[0];
    if (!seed) throw new NotFoundException();
    await this.logisticsOffer(c, seed.patient_user_id, id);
    await c.query(
      "UPDATE pharmacy_orders SET state='completed',version=version+1,tracking_reference=$2,updated_at=now() WHERE id=$1",
      [id, evidence],
    );
    await c.query(
      "INSERT INTO pharmacy_events(order_id,state,actor_id) VALUES($1,'completed',$2)",
      [id, actor],
    );
    await this.notifications.enqueue(
      c,
      seed.patient_user_id,
      "pharmacy-delivery:" + id,
    );
    await audit(c, actor, "pharmacy", id);
  }
  constructor(
    private readonly db: DatabaseService,
    private readonly directory: DirectoryService,
    private readonly users: UsersService,
    private readonly clinical: ClinicalService,
    private readonly notifications: NotificationsService,
  ) {}
  catalogue(offset: number) {
    return transaction(this.db, async (c) => {
      const ids = await this.directory.pharmacyIds(c);
      return {
        items: (
          await c.query(
            // The pharmacy's public listing name and location, so patients know who they're ordering from.
            `SELECT p.id,p.organization_id,p.sku,p.name,p.strength,p.prescription_required,p.price_minor,p.currency,p.stock,p.version,
                    o.name AS pharmacy_name,pp.city AS pharmacy_city,pp.state AS pharmacy_state
             FROM pharmacy_products p JOIN organizations o ON o.id=p.organization_id JOIN partner_profiles pp ON pp.organization_id=p.organization_id
             WHERE p.organization_id=ANY($1::uuid[]) AND p.active AND NOT p.restricted AND NOT p.cold_chain ORDER BY p.name,p.id LIMIT 50 OFFSET $2`,
            [ids, offset],
          )
        ).rows,
        offset,
        limit: 50,
      };
    });
  }
  product(actor: string, org: string, d: ProductDto, id?: string) {
    return transaction(this.db, async (c) => {
      await this.directory.pharmacyAccess(c, org, actor, "facility_admin");
      let row;
      if (id) {
        const old = (
          await c.query(
            "SELECT * FROM pharmacy_products WHERE id=$1 AND organization_id=$2 FOR UPDATE",
            [id, org],
          )
        ).rows[0];
        if (!old) throw new NotFoundException();
        if (
          old.version !== d.version ||
          old.sku !== d.sku ||
          old.name !== d.name ||
          old.strength !== d.strength ||
          old.prescription_required !== d.prescriptionRequired
        )
          throw new ConflictException();
        row = (
          await c.query(
            "UPDATE pharmacy_products SET price_minor=$3,stock=$4,active=$5,restricted=$6,cold_chain=$7,version=version+1 WHERE id=$1 AND organization_id=$2 RETURNING *",
            [
              id,
              org,
              d.priceMinor,
              d.stock,
              d.active,
              d.restricted,
              d.coldChain,
            ],
          )
        ).rows[0];
      } else
        row = (
          await c.query(
            "INSERT INTO pharmacy_products(organization_id,sku,name,strength,prescription_required,restricted,cold_chain,price_minor,stock,active) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *",
            [
              org,
              d.sku,
              d.name,
              d.strength,
              d.prescriptionRequired,
              d.restricted,
              d.coldChain,
              d.priceMinor,
              d.stock,
              d.active,
            ],
          )
        ).rows[0];
      await audit(c, actor, "pharmacy", row.id);
      return row;
    });
  }
  scope(actor: string, org: string, d: PharmacistScopeDto) {
    return transaction(this.db, async (c) => {
      await this.directory.pharmacyAccess(c, org, d.userId, "provider");
      if (new Date(d.expiresAt).getTime() <= Date.now())
        throw new BadRequestException();
      await c.query(
        "INSERT INTO pharmacist_scopes(user_id,organization_id,enabled,licence_reference,expires_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,organization_id) DO UPDATE SET enabled=EXCLUDED.enabled,licence_reference=EXCLUDED.licence_reference,expires_at=EXCLUDED.expires_at",
        [d.userId, org, d.enabled, d.licenceReference, d.expiresAt],
      );
      await audit(c, actor, "pharmacy", org);
      return { enabled: d.enabled };
    });
  }
  async create(identity: Identity, d: PharmacyOrderDto) {
    if (
      (d.mode === "delivery" && !d.address) ||
      Boolean(d.prescriptionConsultationId) !==
        Boolean(d.prescriptionArtifactId) ||
      new Set(d.items.map((x) => x.productId)).size !== d.items.length
    )
      throw new BadRequestException();
    const prescription = d.prescriptionArtifactId
      ? await this.clinical.dispensingPrescription(
          identity,
          d.prescriptionConsultationId!,
          d.prescriptionArtifactId,
        )
      : null;
    return transaction(this.db, async (c) => {
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        identity.userId,
      ]);
      await this.users.assertCurrentConsentInTransaction(c, identity.userId);
      const previous = (
        await c.query(
          "SELECT * FROM pharmacy_orders WHERE patient_user_id=$1 AND request_key=$2",
          [identity.userId, d.requestKey],
        )
      ).rows[0];
      if (previous) {
        const lines = (
          await c.query(
            "SELECT product_id,quantity FROM pharmacy_order_items WHERE order_id=$1 ORDER BY product_id",
            [previous.id],
          )
        ).rows;
        if (
          previous.organization_id !== d.organizationId ||
          previous.mode !== d.mode ||
          previous.address !== (d.address ?? null) ||
          previous.prescription_artifact_id !==
            (d.prescriptionArtifactId ?? null) ||
          JSON.stringify(lines) !==
            JSON.stringify(
              [...d.items]
                .sort((a, b) => a.productId.localeCompare(b.productId))
                .map((x) => ({
                  product_id: x.productId,
                  quantity: x.quantity,
                })),
            )
        )
          throw new ConflictException();
        return previous;
      }
      await this.directory.pharmacyAccess(c, d.organizationId);
      const products = [];
      let total = 0;
      for (const item of [...d.items].sort((a, b) =>
        a.productId.localeCompare(b.productId),
      )) {
        const p = (
          await c.query(
            "SELECT * FROM pharmacy_products WHERE id=$1 AND organization_id=$2 FOR UPDATE",
            [item.productId, d.organizationId],
          )
        ).rows[0];
        if (
          !p ||
          !p.active ||
          p.restricted ||
          p.cold_chain ||
          p.stock < item.quantity
        )
          throw new ConflictException();
        if (
          p.prescription_required &&
          !prescription?.items.some(
            (x) => x.code === p.sku && x.quantity >= item.quantity,
          )
        )
          throw new ForbiddenException();
        products.push({ ...p, quantity: item.quantity });
        total += p.price_minor * item.quantity;
      }
      if (total > 2000000000) throw new BadRequestException();
      const order = (
        await c.query(
          "INSERT INTO pharmacy_orders(patient_user_id,organization_id,request_key,mode,address,total_minor,prescription_consultation_id,prescription_artifact_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
          [
            identity.userId,
            d.organizationId,
            d.requestKey,
            d.mode,
            d.address ?? null,
            total,
            d.prescriptionConsultationId ?? null,
            d.prescriptionArtifactId ?? null,
          ],
        )
      ).rows[0];
      for (const p of products) {
        await c.query(
          "UPDATE pharmacy_products SET stock=stock-$2,version=version+1 WHERE id=$1",
          [p.id, p.quantity],
        );
        await c.query(
          "INSERT INTO pharmacy_order_items(order_id,product_id,name,strength,quantity,price_minor,prescription_required) VALUES($1,$2,$3,$4,$5,$6,$7)",
          [
            order.id,
            p.id,
            p.name,
            p.strength,
            p.quantity,
            p.price_minor,
            p.prescription_required,
          ],
        );
      }
      await this.event(c, identity.userId, order, "submitted");
      return order;
    });
  }
  private async event(
    c: PoolClient,
    actor: string,
    order: { id: string; patient_user_id: string; version: number },
    state: string,
  ) {
    await c.query(
      "INSERT INTO pharmacy_events(order_id,state,actor_id) VALUES($1,$2,$3)",
      [order.id, state, actor],
    );
    await this.notifications.enqueue(
      c,
      order.patient_user_id,
      `pharmacy:${order.id}:${order.version}:${state}`,
    );
    await audit(c, actor, "pharmacy", order.id);
  }
  private async own(c: PoolClient, id: string, actor?: string, org?: string) {
    const row = (
      await c.query("SELECT * FROM pharmacy_orders WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (
      !row ||
      (actor && row.patient_user_id !== actor) ||
      (org && row.organization_id !== org)
    )
      throw new NotFoundException();
    return row;
  }
  private async pharmacist(c: PoolClient, identity: Identity, org: string) {
    if (!identity.mfaVerified || !identity.roles.includes("provider"))
      throw new ForbiddenException();
    await this.directory.pharmacyAccess(c, org, identity.userId, "provider");
    if (
      !(
        await c.query(
          "SELECT user_id FROM pharmacist_scopes WHERE user_id=$1 AND organization_id=$2 AND enabled AND expires_at>now() FOR SHARE",
          [identity.userId, org],
        )
      ).rows.length
    )
      throw new ForbiddenException();
  }
  list(identity: Identity, offset: number, org?: string) {
    return transaction(this.db, async (c) => {
      if (org) await this.pharmacist(c, identity, org);
      const items = (
        await c.query(
          org
            ? "SELECT id,state,mode,total_minor,currency,version,created_at FROM pharmacy_orders WHERE organization_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2"
            : "SELECT * FROM pharmacy_orders WHERE patient_user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2",
          [org ?? identity.userId, offset],
        )
      ).rows;
      for (const x of items)
        await audit(c, identity.userId, "pharmacy", x.id, "read");
      return { items, offset, limit: 50 };
    });
  }
  read(identity: Identity, id: string, org?: string) {
    return transaction(this.db, async (c) => {
      if (org) await this.pharmacist(c, identity, org);
      const row = await this.own(c, id, org ? undefined : identity.userId, org);
      if (org)
        await this.users.assertCurrentConsentInTransaction(
          c,
          row.patient_user_id,
        );
      await audit(c, identity.userId, "pharmacy", id, "read");
      return {
        ...row,
        items: (
          await c.query(
            "SELECT * FROM pharmacy_order_items WHERE order_id=$1 ORDER BY product_id",
            [id],
          )
        ).rows,
        events: (
          await c.query(
            "SELECT state,created_at FROM pharmacy_events WHERE order_id=$1 ORDER BY created_at,id",
            [id],
          )
        ).rows,
      };
    });
  }
  async review(
    identity: Identity,
    org: string,
    id: string,
    d: PharmacyReviewDto,
  ) {
    // Linked clinical content never inherits pharmacy/organization access. Existing treating scope still applies.
    const info = await this.read(identity, id, org);
    if (info.prescription_artifact_id)
      await this.clinical.dispensingPrescription(
        identity,
        info.prescription_consultation_id,
        info.prescription_artifact_id,
      );
    return transaction(this.db, async (c) => {
      await this.pharmacist(c, identity, org);
      const row = await this.own(c, id, undefined, org);
      await this.users.assertCurrentConsentInTransaction(
        c,
        row.patient_user_id,
      );
      if (
        row.patient_user_id === identity.userId ||
        row.version !== d.version ||
        row.state !== "submitted"
      )
        throw new ConflictException();
      if (d.action === "reject") await this.release(c, id);
      const r = (
        await c.query(
          "UPDATE pharmacy_orders SET state=$2,reviewed_by=$3,review_reference=$4,reviewed_at=now(),version=version+1,updated_at=now() WHERE id=$1 RETURNING *",
          [
            id,
            d.action === "verify" ? "verified" : "rejected",
            identity.userId,
            d.evidenceReference,
          ],
        )
      ).rows[0];
      await this.event(c, identity.userId, r, r.state);
      return r;
    });
  }
  private async release(c: PoolClient, id: string) {
    const lines = (
      await c.query(
        "SELECT product_id,quantity FROM pharmacy_order_items WHERE order_id=$1 ORDER BY product_id",
        [id],
      )
    ).rows;
    for (const x of lines)
      await c.query(
        "UPDATE pharmacy_products SET stock=stock+$2,version=version+1 WHERE id=$1",
        [x.product_id, x.quantity],
      );
  }
  transition(
    identity: Identity,
    id: string,
    d: PharmacyTransitionDto,
    org?: string,
  ) {
    return transaction(this.db, async (c) => {
      if (org) await this.pharmacist(c, identity, org);
      const row = await this.own(c, id, org ? undefined : identity.userId, org);
      if (row.version !== d.version) throw new ConflictException();
      let state;
      if (d.action === "cancel") {
        if (!["submitted", "verified"].includes(row.state) || row.paid_at)
          throw new ConflictException();
        state = "cancelled";
        await this.release(c, id);
      } else {
        if (!org || !row.paid_at) throw new ForbiddenException();
        await this.users.assertCurrentConsentInTransaction(
          c,
          row.patient_user_id,
        );
        const available = (
          await c.query(
            "SELECT p.active,p.restricted,p.cold_chain FROM pharmacy_order_items i JOIN pharmacy_products p ON p.id=i.product_id WHERE i.order_id=$1 FOR SHARE OF p",
            [id],
          )
        ).rows;
        if (available.some((p) => !p.active || p.restricted || p.cold_chain))
          throw new ConflictException();
        if (d.action === "ready" && row.state === "verified") state = "ready";
        else if (
          d.action === "dispatch" &&
          row.state === "ready" &&
          row.mode === "delivery"
        )
          state = "dispatched";
        else if (
          d.action === "complete" &&
          (row.state === "dispatched" ||
            (row.state === "ready" && row.mode === "pickup"))
        )
          state = "completed";
        else throw new ConflictException();
      }
      const r = (
        await c.query(
          "UPDATE pharmacy_orders SET state=$2,version=version+1,tracking_reference=$3,updated_at=now() WHERE id=$1 RETURNING *",
          [id, state, d.evidenceReference],
        )
      ).rows[0];
      await this.event(c, identity.userId, r, state);
      return r;
    });
  }
  async paymentOffer(c: PoolClient, actor: string, id: string) {
    await this.users.assertCurrentConsentInTransaction(c, actor);
    const row = await this.own(c, id, actor);
    if (
      row.state !== "verified" ||
      row.paid_at ||
      new Date(row.created_at).getTime() < Date.now() - 86400000
    )
      throw new ConflictException();
    await this.directory.pharmacyAccess(c, row.organization_id);
    if (
      !(
        await c.query(
          "SELECT user_id FROM pharmacist_scopes WHERE user_id=$1 AND organization_id=$2 AND enabled AND expires_at>now() FOR SHARE",
          [row.reviewed_by, row.organization_id],
        )
      ).rows.length
    )
      throw new ConflictException();
    const items = (
      await c.query(
        "SELECT p.* FROM pharmacy_order_items i JOIN pharmacy_products p ON p.id=i.product_id WHERE i.order_id=$1 FOR SHARE OF p",
        [id],
      )
    ).rows;
    if (items.some((p) => !p.active || p.restricted || p.cold_chain))
      throw new ConflictException();
    return {
      amount: row.total_minor,
      currency: row.currency,
      organizationId: row.organization_id,
    };
  }
  async confirmPayment(
    c: PoolClient,
    actor: string,
    id: string,
    amount: number,
    currency: string,
  ) {
    await c.query("SAVEPOINT pharmacy_payment");
    try {
      const offer = await this.paymentOffer(c, actor, id);
      if (offer.amount !== amount || offer.currency !== currency)
        throw new ConflictException();
      const row = (
        await c.query(
          "UPDATE pharmacy_orders SET paid_at=now(),version=version+1 WHERE id=$1 RETURNING *",
          [id],
        )
      ).rows[0];
      await this.event(c, actor, row, "paid");
      await c.query("RELEASE SAVEPOINT pharmacy_payment");
      return true;
    } catch (e) {
      await c.query("ROLLBACK TO SAVEPOINT pharmacy_payment");
      await c.query("RELEASE SAVEPOINT pharmacy_payment");
      if (
        e instanceof ConflictException ||
        e instanceof ForbiddenException ||
        e instanceof NotFoundException
      )
        return false;
      throw e;
    }
  }
  async settlementEligible(c: PoolClient, id: string) {
    return (
      (
        await c.query(
          "SELECT id FROM pharmacy_orders WHERE id=$1 AND state='completed' AND paid_at IS NOT NULL FOR SHARE",
          [id],
        )
      ).rows.length > 0
    );
  }
  async expire() {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "SELECT * FROM pharmacy_orders WHERE state IN ('submitted','verified') AND paid_at IS NULL AND created_at<now()-interval '24 hours' ORDER BY id LIMIT 50 FOR UPDATE SKIP LOCKED",
        )
      ).rows;
      for (const row of rows) {
        await this.release(c, row.id);
        await c.query(
          "UPDATE pharmacy_orders SET state='cancelled',version=version+1 WHERE id=$1",
          [row.id],
        );
        await this.event(
          c,
          row.patient_user_id,
          { ...row, version: row.version + 1 },
          "cancelled",
        );
      }
      return { expired: rows.length };
    });
  }
}

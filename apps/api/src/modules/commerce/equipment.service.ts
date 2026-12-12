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
import { NotificationsService } from "../notifications/notifications.service";
import {
  EquipmentProductDto,
  EquipmentOrderDto,
  EquipmentTransitionDto,
  EquipmentReviewDto,
} from "./equipment.dto";
@Injectable()
export class EquipmentService {
  constructor(
    private readonly db: DatabaseService,
    private readonly directory: DirectoryService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
  ) {}
  catalogue(offset: number) {
    return transaction(this.db, async (c) => ({
      items: (
        await c.query(
          "SELECT p.id,p.organization_id,org.name AS vendor_name,o.city AS vendor_city,p.category,p.sku,p.name,p.specifications,p.certification_reference,p.warranty_months,p.usage_guide,p.returns_policy,p.price_minor,p.rental_daily_minor,p.deposit_minor,p.stock,p.installation_available,p.version FROM equipment_products p JOIN partner_profiles o ON o.organization_id=p.organization_id JOIN organizations org ON org.id=p.organization_id WHERE p.active AND p.compliance_approved AND o.category='equipment_vendor' AND o.status='verified' AND o.verification_expires_at>now() ORDER BY p.name,p.id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows,
      offset,
      limit: 50,
    }));
  }
  product(actor: string, org: string, d: EquipmentProductDto, id?: string) {
    return transaction(this.db, async (c) => {
      await this.directory.partnerAccess(
        c,
        org,
        "equipment_vendor",
        actor,
        "vendor",
      );
      const entries = Object.entries(d.specifications);
      if (
        entries.length > 50 ||
        entries.some(
          ([k, v]) =>
            !k.trim() ||
            k.length > 80 ||
            typeof v !== "string" ||
            v.length > 500,
        )
      )
        throw new BadRequestException();
      const old = id
        ? (
            await c.query(
              "SELECT * FROM equipment_products WHERE id=$1 AND organization_id=$2 FOR UPDATE",
              [id, org],
            )
          ).rows[0]
        : null;
      if (id && (!old || old.version !== d.version || old.sku !== d.sku))
        throw new ConflictException();
      if (old)
        await c.query(
          "UPDATE equipment_products SET compliance_approved=false WHERE id=$1",
          [id],
        );
      const values = [
        org,
        d.sku,
        d.name,
        JSON.stringify(d.specifications),
        d.certificationReference,
        d.warrantyMonths,
        d.usageGuide,
        d.returnsPolicy,
        d.priceMinor,
        d.rentalDailyMinor,
        d.depositMinor,
        d.stock,
        d.installationAvailable,
        d.active,
        d.category ?? old?.category ?? "other",
      ];
      const r = old
        ? (
            await c.query(
              "UPDATE equipment_products SET organization_id=$1,sku=$2,name=$3,specifications=$4,certification_reference=$5,warranty_months=$6,usage_guide=$7,returns_policy=$8,price_minor=$9,rental_daily_minor=$10,deposit_minor=$11,stock=$12,installation_available=$13,active=$14,category=$15,version=version+1 WHERE id=$16 RETURNING *",
              [...values, id],
            )
          ).rows[0]
        : (
            await c.query(
              "INSERT INTO equipment_products(organization_id,sku,name,specifications,certification_reference,warranty_months,usage_guide,returns_policy,price_minor,rental_daily_minor,deposit_minor,stock,installation_available,active,category) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *",
              values,
            )
          ).rows[0];
      await audit(c, actor, "equipment", r.id);
      return r;
    });
  }
  review(actor: string, id: string, d: EquipmentReviewDto) {
    return transaction(this.db, async (c) => {
      if (
        (
          await c.query(
            "SELECT 1 FROM equipment_products p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=$1 AND m.user_id=$2 AND m.status='active'",
            [id, actor],
          )
        ).rows.length
      )
        throw new ForbiddenException();
      const r = (
        await c.query(
          "UPDATE equipment_products SET compliance_approved=$2,compliance_reviewer=$3,compliance_reference=$4,version=version+1 WHERE id=$1 AND version=$5 RETURNING *",
          [id, d.approved, actor, d.evidenceReference, d.version],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "equipment", id);
      return r;
    });
  }
  create(actor: string, d: EquipmentOrderDto) {
    return transaction(this.db, async (c) => {
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        actor,
      ]);
      await this.users.assertCurrentConsentInTransaction(c, actor);
      const prior = (
        await c.query(
          "SELECT * FROM equipment_orders WHERE patient_user_id=$1 AND request_key=$2 FOR UPDATE",
          [actor, d.requestKey],
        )
      ).rows[0];
      if (prior) {
        if (
          prior.product_id !== d.productId ||
          prior.quantity !== d.quantity ||
          prior.mode !== d.mode ||
          prior.rental_days !== (d.rentalDays ?? null) ||
          prior.address !== d.address ||
          prior.installation_requested !== d.installationRequested
        )
          throw new ConflictException();
        return prior;
      }
      const p = (
        await c.query(
          "SELECT * FROM equipment_products WHERE id=$1 AND active AND compliance_approved FOR UPDATE",
          [d.productId],
        )
      ).rows[0];
      if (!p) throw new NotFoundException();
      await this.directory.partnerAccess(
        c,
        p.organization_id,
        "equipment_vendor",
      );
      if (
        p.stock < d.quantity ||
        (d.installationRequested && !p.installation_available) ||
        (d.mode === "rental" && (!d.rentalDays || !p.rental_daily_minor)) ||
        (d.mode === "purchase" && d.rentalDays)
      )
        throw new ConflictException();
      const deposit = d.mode === "rental" ? p.deposit_minor * d.quantity : 0;
      const total =
        (d.mode === "rental"
          ? p.rental_daily_minor * d.rentalDays!
          : p.price_minor) *
          d.quantity +
        deposit;
      if (!Number.isSafeInteger(total) || total > 2000000000)
        throw new BadRequestException();
      const r = (
        await c.query(
          "INSERT INTO equipment_orders(patient_user_id,organization_id,request_key,product_id,quantity,mode,rental_days,address,installation_requested,total_minor,deposit_minor,snapshot) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *",
          [
            actor,
            p.organization_id,
            d.requestKey,
            p.id,
            d.quantity,
            d.mode,
            d.rentalDays,
            d.address,
            d.installationRequested,
            total,
            deposit,
            JSON.stringify({
              name: p.name,
              sku: p.sku,
              specifications: p.specifications,
              certificationReference: p.certification_reference,
              warrantyMonths: p.warranty_months,
              usageGuide: p.usage_guide,
              returnsPolicy: p.returns_policy,
              unitPriceMinor: p.price_minor,
              rentalDailyMinor: p.rental_daily_minor,
            }),
          ],
        )
      ).rows[0];
      await c.query(
        "UPDATE equipment_products SET stock=stock-$2,version=version+1 WHERE id=$1",
        [p.id, d.quantity],
      );
      await this.event(c, actor, r, "order-created");
      return r;
    });
  }
  private async event(
    c: PoolClient,
    actor: string,
    r: { id: string; state: string; patient_user_id: string; version: number },
    evidence: string,
  ) {
    await c.query(
      "INSERT INTO equipment_events(order_id,actor_id,state,evidence_reference) VALUES($1,$2,$3,$4)",
      [r.id, actor, r.state, evidence],
    );
    await audit(c, actor, "equipment", r.id);
    await this.notifications.enqueue(
      c,
      r.patient_user_id,
      "equipment:" + r.id + ":" + r.version,
    );
  }
  list(actor: string, offset: number, org?: string) {
    return transaction(this.db, async (c) => {
      if (org)
        await this.directory.partnerAccess(
          c,
          org,
          "equipment_vendor",
          actor,
          "vendor",
        );
      const rows = (
        await c.query(
          `SELECT id,state,mode,quantity,rental_days,total_minor,deposit_minor,version,created_at,snapshot->>'name' AS product_name FROM equipment_orders WHERE ${org ? "organization_id" : "patient_user_id"}=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2`,
          [org ?? actor, offset],
        )
      ).rows;
      for (const r of rows) await audit(c, actor, "equipment", r.id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  read(actor: string, id: string, org?: string) {
    return transaction(this.db, async (c) => {
      if (org)
        await this.directory.partnerAccess(
          c,
          org,
          "equipment_vendor",
          actor,
          "vendor",
        );
      const r = (
        await c.query(
          `SELECT * FROM equipment_orders WHERE id=$1 AND ${org ? "organization_id" : "patient_user_id"}=$2`,
          [id, org ?? actor],
        )
      ).rows[0];
      if (!r) throw new NotFoundException();
      await audit(c, actor, "equipment", id, "read");
      return {
        ...r,
        events: (
          await c.query(
            "SELECT state,created_at FROM equipment_events WHERE order_id=$1 ORDER BY created_at,id",
            [id],
          )
        ).rows,
      };
    });
  }
  transition(
    actor: string,
    id: string,
    d: EquipmentTransitionDto,
    org?: string,
  ) {
    return transaction(this.db, async (c) => {
      if (org)
        await this.directory.partnerAccess(
          c,
          org,
          "equipment_vendor",
          actor,
          "vendor",
        );
      const r = (
        await c.query(
          `SELECT * FROM equipment_orders WHERE id=$1 AND ${org ? "organization_id" : "patient_user_id"}=$2 FOR UPDATE`,
          [id, org ?? actor],
        )
      ).rows[0];
      if (!r) throw new NotFoundException();
      if (r.version !== d.version) throw new ConflictException();
      let state: string;
      if (
        d.action === "cancel" &&
        !org &&
        r.state === "submitted" &&
        !r.paid_at
      ) {
        state = "cancelled";
        await c.query(
          "UPDATE equipment_products SET stock=stock+$2,version=version+1 WHERE id=$1",
          [r.product_id, r.quantity],
        );
      } else if (
        d.action === "request_return" &&
        !org &&
        ["delivered", "installed"].includes(r.state)
      ) {
        state = "return_requested";
      } else if (org && r.paid_at) {
        if (
          d.action !== "receive_return" &&
          !(
            await c.query(
              "SELECT id FROM equipment_products WHERE id=$1 AND active AND compliance_approved FOR SHARE",
              [r.product_id],
            )
          ).rows.length
        )
          throw new ConflictException();
        if (d.action === "dispatch" && r.state === "paid") state = "dispatched";
        else if (d.action === "deliver" && r.state === "dispatched")
          state = "delivered";
        else if (
          d.action === "install" &&
          r.state === "delivered" &&
          r.installation_requested
        )
          state = "installed";
        else if (
          d.action === "receive_return" &&
          r.state === "return_requested"
        )
          state = "returned";
        else throw new ConflictException();
      } else throw new ConflictException();
      // Returned devices are quarantined from sale: a vendor must inspect before explicitly restocking.
      const out = (
        await c.query(
          "UPDATE equipment_orders SET state=$2,version=version+1,delivered_at=CASE WHEN $2='delivered' THEN now() ELSE delivered_at END,rental_due_at=CASE WHEN $2='delivered' AND mode='rental' THEN now()+rental_days*interval '1 day' ELSE rental_due_at END WHERE id=$1 RETURNING *",
          [id, state],
        )
      ).rows[0];
      await this.event(c, actor, out, d.evidenceReference);
      return out;
    });
  }
  async paymentOffer(c: PoolClient, actor: string, id: string) {
    const r = (
      await c.query(
        "SELECT * FROM equipment_orders WHERE id=$1 AND patient_user_id=$2 AND state='submitted' AND paid_at IS NULL AND created_at>now()-interval '24 hours' FOR UPDATE",
        [id, actor],
      )
    ).rows[0];
    if (!r) throw new ConflictException();
    await this.users.assertCurrentConsentInTransaction(c, actor);
    await this.directory.partnerAccess(
      c,
      r.organization_id,
      "equipment_vendor",
    );
    if (
      !(
        await c.query(
          "SELECT id FROM equipment_products WHERE id=$1 AND active AND compliance_approved FOR SHARE",
          [r.product_id],
        )
      ).rows.length
    )
      throw new ConflictException();
    return {
      amount: r.total_minor,
      currency: "NGN",
      organizationId: r.organization_id,
    };
  }
  async confirmPayment(
    c: PoolClient,
    actor: string,
    id: string,
    amount: number,
    currency: string,
  ) {
    await c.query("SAVEPOINT equipment_payment");
    try {
      const offer = await this.paymentOffer(c, actor, id);
      if (offer.amount !== amount || currency !== "NGN")
        throw new ConflictException();
      const r = (
        await c.query(
          "UPDATE equipment_orders SET state='paid',paid_at=now(),version=version+1 WHERE id=$1 RETURNING *",
          [id],
        )
      ).rows[0];
      await this.event(c, actor, r, "verified-payment");
      await c.query("RELEASE SAVEPOINT equipment_payment");
      return true;
    } catch (e) {
      await c.query("ROLLBACK TO SAVEPOINT equipment_payment");
      await c.query("RELEASE SAVEPOINT equipment_payment");
      if (
        e instanceof ConflictException ||
        e instanceof NotFoundException ||
        e instanceof ForbiddenException
      )
        return false;
      throw e;
    }
  }
  async settlementEligible(c: PoolClient, id: string) {
    return (
      (
        await c.query(
          "SELECT id FROM equipment_orders WHERE id=$1 AND mode='purchase' AND paid_at IS NOT NULL AND ((state='delivered' AND NOT installation_requested) OR state='installed') FOR SHARE",
          [id],
        )
      ).rows.length > 0
    );
  }
  process() {
    return transaction(this.db, async (c) => {
      const expired = (
        await c.query(
          "SELECT * FROM equipment_orders WHERE state='submitted' AND paid_at IS NULL AND created_at<=now()-interval '24 hours' ORDER BY id LIMIT 50 FOR UPDATE SKIP LOCKED",
        )
      ).rows;
      for (const r of expired) {
        await c.query(
          "UPDATE equipment_products SET stock=stock+$2,version=version+1 WHERE id=$1",
          [r.product_id, r.quantity],
        );
        await c.query(
          "UPDATE equipment_orders SET state='cancelled',version=version+1 WHERE id=$1",
          [r.id],
        );
        await this.event(
          c,
          r.patient_user_id,
          { ...r, state: "cancelled", version: r.version + 1 },
          "reservation-expired",
        );
      }
      const due = (
        await c.query(
          "SELECT * FROM equipment_orders WHERE mode='rental' AND rental_due_at<=now() AND reminded_at IS NULL AND state IN ('delivered','installed') ORDER BY rental_due_at,id LIMIT 50 FOR UPDATE SKIP LOCKED",
        )
      ).rows;
      for (const r of due) {
        await this.notifications.enqueue(
          c,
          r.patient_user_id,
          "rental-due:" + r.id,
        );
        await c.query(
          "UPDATE equipment_orders SET reminded_at=now() WHERE id=$1",
          [r.id],
        );
      }
      return { expired: expired.length, reminders: due.length };
    });
  }
}

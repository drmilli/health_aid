import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { DiagnosticsService } from "../diagnostics/diagnostics.service";
import { PharmacyService } from "../pharmacy/pharmacy.service";
import { NotificationsService } from "../notifications/notifications.service";
import type { Identity } from "../auth/auth.types";
import {
  OperatorDto,
  LogisticsStaffDto,
  LogisticsRequestDto,
  AssignDto,
  LogisticsTransitionDto,
} from "./logistics.dto";
@Injectable()
export class LogisticsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly diagnostics: DiagnosticsService,
    private readonly pharmacy: PharmacyService,
    private readonly notifications: NotificationsService,
  ) {}
  operator(actor: string, d: OperatorDto) {
    return transaction(this.db, async (c) => {
      if ((d.kind === "partner") !== Boolean(d.organizationId))
        throw new BadRequestException();
      if (
        d.kind === "partner" &&
        !(
          await c.query(
            "SELECT organization_id FROM partner_profiles WHERE organization_id=$1 AND category='logistics' AND status='verified' AND verification_expires_at>now() FOR SHARE",
            [d.organizationId],
          )
        ).rows.length
      )
        throw new NotFoundException();
      if (
        !(
          await c.query(
            "SELECT id FROM users WHERE id=$1 AND status='active'",
            [d.ownerUserId],
          )
        ).rows.length
      )
        throw new NotFoundException();
      const old = d.id
        ? (
            await c.query(
              "SELECT * FROM logistics_operators WHERE id=$1 FOR UPDATE",
              [d.id],
            )
          ).rows[0]
        : null;
      if (
        d.id &&
        (!old ||
          old.version !== d.version ||
          old.kind !== d.kind ||
          old.organization_id !== (d.organizationId ?? null))
      )
        throw new ConflictException();
      const values = [
        d.name,
        d.kind,
        d.organizationId,
        d.ownerUserId,
        d.areas,
        d.services,
        d.enabled,
        d.evidenceReference,
      ];
      const r = old
        ? (
            await c.query(
              "UPDATE logistics_operators SET name=$1,kind=$2,organization_id=$3,owner_user_id=$4,areas=$5,services=$6,enabled=$7,evidence_reference=$8,version=version+1 WHERE id=$9 RETURNING *",
              [...values, d.id],
            )
          ).rows[0]
        : (
            await c.query(
              "INSERT INTO logistics_operators(name,kind,organization_id,owner_user_id,areas,services,enabled,evidence_reference) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
              values,
            )
          ).rows[0];
      await audit(c, actor, "logistics", r.id);
      return r;
    });
  }
  operators(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "SELECT * FROM logistics_operators ORDER BY id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows;
      for (const r of rows) await audit(c, actor, "logistics", r.id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  staff(actor: string, operator: string, d: LogisticsStaffDto) {
    return transaction(this.db, async (c) => {
      if (Date.parse(d.expiresAt) <= Date.now())
        throw new BadRequestException();
      if (
        !(
          await c.query("SELECT id FROM logistics_operators WHERE id=$1", [
            operator,
          ])
        ).rows.length
      )
        throw new NotFoundException();
      if (
        !(
          await c.query(
            "SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id WHERE u.id=$1 AND u.status='active' AND r.role=$2",
            [d.userId, d.clinical ? "provider" : "vendor"],
          )
        ).rows.length
      )
        throw new NotFoundException();
      const r = (
        await c.query(
          "INSERT INTO logistics_staff(operator_id,user_id,clinical,enabled,expires_at,evidence_reference) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(operator_id,user_id) DO UPDATE SET clinical=$3,enabled=$4,expires_at=$5,evidence_reference=$6 RETURNING *",
          [
            operator,
            d.userId,
            d.clinical,
            d.enabled,
            d.expiresAt,
            d.evidenceReference,
          ],
        )
      ).rows[0];
      await audit(c, actor, "logistics", operator);
      return r;
    });
  }
  private async eligible(
    c: PoolClient,
    operator: string,
    user: string,
    kind: string,
    area: string,
  ) {
    const r = (
      await c.query(
        `SELECT o.id FROM logistics_operators o JOIN logistics_staff s ON s.operator_id=o.id JOIN users u ON u.id=s.user_id WHERE o.id=$1 AND s.user_id=$2 AND o.enabled AND s.enabled AND s.expires_at>now() AND u.status='active' AND $3=ANY(o.services) AND $4=ANY(o.areas) AND (o.kind='internal' OR EXISTS(SELECT 1 FROM partner_profiles p WHERE p.organization_id=o.organization_id AND p.category='logistics' AND p.status='verified' AND p.verification_expires_at>now())) AND EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role=CASE WHEN $3='collection' THEN 'provider' ELSE 'vendor' END) AND ($3<>'collection' OR (s.clinical AND EXISTS(SELECT 1 FROM provider_profiles p WHERE p.user_id=u.id AND p.status='verified' AND p.licence_expires_on>CURRENT_DATE AND p.verification_expires_at>now()))) FOR SHARE OF o,s,u`,
        [operator, user, kind, area],
      )
    ).rows[0];
    if (!r) throw new NotFoundException();
  }
  request(i: Identity, d: LogisticsRequestDto) {
    return transaction(this.db, async (c) => {
      if (Boolean(d.pharmacyOrderId) === Boolean(d.diagnosticOrderId))
        throw new BadRequestException();
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        i.userId,
      ]);
      const old = (
        await c.query(
          "SELECT * FROM logistics_tasks WHERE patient_user_id=$1 AND (pharmacy_order_id=$2 OR diagnostic_order_id=$3) FOR UPDATE",
          [i.userId, d.pharmacyOrderId, d.diagnosticOrderId],
        )
      ).rows[0];
      if (old) {
        if (old.area !== d.area) throw new ConflictException();
        return this.publicTask(old);
      }
      const source = d.pharmacyOrderId
        ? await this.pharmacy.logisticsOffer(c, i.userId, d.pharmacyOrderId)
        : await this.diagnostics.logisticsOffer(
            c,
            i.userId,
            d.diagnosticOrderId!,
          );
      if (!d.pharmacyOrderId && source.area !== d.area)
        throw new BadRequestException();
      const r = (
        await c.query(
          "INSERT INTO logistics_tasks(patient_user_id,pharmacy_order_id,diagnostic_order_id,kind,address,area,facility_address,scheduled_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
          [
            i.userId,
            d.pharmacyOrderId,
            d.diagnosticOrderId,
            d.pharmacyOrderId ? "delivery" : "collection",
            source.address,
            d.area,
            source.facility_address,
            source.starts_at ?? null,
          ],
        )
      ).rows[0];
      await this.event(c, r, i.userId, "patient-request");
      return this.publicTask(r);
    });
  }
  private publicTask(r: Record<string, unknown>) {
    return {
      id: r.id,
      kind: r.kind,
      state: r.state,
      version: r.version,
      created_at: r.created_at,
    };
  }
  private async event(
    c: PoolClient,
    r: { id: string; state: string; patient_user_id: string },
    actor: string,
    evidence: string,
  ) {
    await c.query(
      "INSERT INTO logistics_events(task_id,actor_user_id,state,evidence_reference) VALUES($1,$2,$3,$4)",
      [r.id, actor, r.state, evidence],
    );
    await audit(c, actor, "logistics", r.id);
    await this.notifications.enqueue(
      c,
      r.patient_user_id,
      "logistics:" + r.id + ":" + r.state + ":" + evidence,
    );
  }
  list(i: Identity, offset: number, admin = false) {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          `SELECT id,kind,state,version,area,scheduled_at,created_at FROM logistics_tasks ${admin ? "" : "WHERE patient_user_id=$2 OR assignee_user_id=$2"} ORDER BY created_at DESC,id LIMIT 50 OFFSET $1`,
          admin ? [offset] : [offset, i.userId],
        )
      ).rows;
      for (const r of rows) await audit(c, i.userId, "logistics", r.id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  read(i: Identity, id: string) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query("SELECT * FROM logistics_tasks WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (
        !r ||
        (r.patient_user_id !== i.userId && r.assignee_user_id !== i.userId)
      )
        throw new NotFoundException();
      const own = r.patient_user_id === i.userId;
      if (!own) {
        if (
          !i.mfaVerified ||
          ["completed", "cancelled", "failed"].includes(r.state)
        )
          throw new NotFoundException();
        await this.eligible(c, r.operator_id, i.userId, r.kind, r.area);
        await this.source(c, r);
      }
      const events = (
        await c.query(
          "SELECT state,created_at FROM logistics_events WHERE task_id=$1 ORDER BY created_at,id",
          [id],
        )
      ).rows;
      await audit(c, i.userId, "logistics", id, "read");
      return {
        ...this.publicTask(r),
        address: r.address,
        facilityAddress: r.facility_address,
        scheduledAt: r.scheduled_at,
        area: r.area,
        events,
      };
    });
  }
  private async source(
    c: PoolClient,
    r: {
      pharmacy_order_id: string;
      diagnostic_order_id: string;
      patient_user_id: string;
    },
  ) {
    return r.pharmacy_order_id
      ? this.pharmacy.logisticsOffer(c, r.patient_user_id, r.pharmacy_order_id)
      : this.diagnostics.logisticsOffer(
          c,
          r.patient_user_id,
          r.diagnostic_order_id,
        );
  }
  assign(actor: string, id: string, d: AssignDto) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query("SELECT * FROM logistics_tasks WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (!r) throw new NotFoundException();
      if (
        r.version !== d.version ||
        !["requested", "assigned", "failed"].includes(r.state)
      )
        throw new ConflictException();
      await this.source(c, r);
      await this.eligible(c, d.operatorId, d.userId, r.kind, r.area);
      const out = (
        await c.query(
          "UPDATE logistics_tasks SET operator_id=$2,assignee_user_id=$3,state='assigned',version=version+1 WHERE id=$1 RETURNING *",
          [id, d.operatorId, d.userId],
        )
      ).rows[0];
      await this.event(c, out, actor, d.evidenceReference);
      return this.publicTask(out);
    });
  }
  transition(i: Identity, id: string, d: LogisticsTransitionDto) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query("SELECT * FROM logistics_tasks WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (!r) throw new NotFoundException();
      if (r.version !== d.version) throw new ConflictException();
      let state: string;
      if (d.action === "cancel") {
        if (
          r.patient_user_id !== i.userId ||
          !["requested", "assigned"].includes(r.state)
        )
          throw new NotFoundException();
        state = "cancelled";
      } else {
        if (r.assignee_user_id !== i.userId || !i.mfaVerified)
          throw new NotFoundException();
        await this.eligible(c, r.operator_id, i.userId, r.kind, r.area);
        await this.source(c, r);
        const next: Record<string, string> = {
          accept: "assigned",
          collect: "accepted",
          complete: "in_transit",
        };
        if (d.action === "fail") {
          if (!["assigned", "accepted", "in_transit"].includes(r.state))
            throw new ConflictException();
          state = "failed";
        } else {
          if (next[d.action] !== r.state) throw new ConflictException();
          state =
            d.action === "accept"
              ? "accepted"
              : d.action === "collect"
                ? "in_transit"
                : "completed";
        }
        if (state === "completed") {
          if (r.pharmacy_order_id)
            await this.pharmacy.completeDelivery(
              c,
              r.pharmacy_order_id,
              i.userId,
              d.evidenceReference,
            );
          else
            await this.diagnostics.completeCollection(
              c,
              r.diagnostic_order_id,
              i.userId,
            );
        }
      }
      const out = (
        await c.query(
          "UPDATE logistics_tasks SET state=$2,version=version+1 WHERE id=$1 RETURNING *",
          [id, state],
        )
      ).rows[0];
      await this.event(c, out, i.userId, d.evidenceReference);
      return this.publicTask(out);
    });
  }
}

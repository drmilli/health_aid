import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { UsersService } from "../users";
import {
  FamilyInviteDto,
  BusinessDto,
  BusinessReviewDto,
  PlanDto,
  MembershipDto,
} from "./scale.dto";
@Injectable()
export class ScaleService {
  constructor(
    private readonly db: DatabaseService,
    private readonly users: UsersService,
  ) {}
  invite(actor: string, d: FamilyInviteDto) {
    return transaction(this.db, async (c) => {
      await this.users.assertCurrentConsentInTransaction(c, actor);
      if (!d.caregiverUserId === !d.caregiverEmail) throw new BadRequestException();
      const found = (
        await c.query(
          "SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id WHERE (u.id::text=$1 OR lower(u.email)=lower($2)) AND u.status='active' AND r.role IN ('patient','caregiver') LIMIT 1",
          [d.caregiverUserId ?? "", d.caregiverEmail?.trim() ?? ""],
        )
      ).rows[0];
      if (!found) throw new NotFoundException();
      const caregiver: string = found.id;
      if (
        actor === caregiver ||
        Date.parse(d.expiresAt) <= Date.now() ||
        Date.parse(d.expiresAt) > Date.now() + 365 * 86400000
      )
        throw new BadRequestException();
      const r = (
        await c.query(
          "INSERT INTO family_links(patient_user_id,caregiver_user_id,label,expires_at) VALUES($1,$2,$3,$4) RETURNING *",
          [actor, caregiver, d.label, d.expiresAt],
        )
      ).rows[0];
      await audit(c, actor, "consent", r.id);
      return r;
    });
  }
  family(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT f.*,CASE WHEN f.patient_user_id=$1 THEN 'shared_by_me' ELSE 'shared_with_me' END AS direction,
             (SELECT p.first_name FROM user_profiles p WHERE p.user_id=CASE WHEN f.patient_user_id=$1 THEN f.caregiver_user_id ELSE f.patient_user_id END) AS other_first_name
           FROM family_links f WHERE f.patient_user_id=$1 OR f.caregiver_user_id=$1 ORDER BY f.id LIMIT 50 OFFSET $2`,
          [actor, offset],
        )
      ).rows;
      for (const r of items) await audit(c, actor, "consent", r.id, "read");
      return { items, offset, limit: 50 };
    });
  }
  familyAction(actor: string, id: string, version: number, accept: boolean) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          `UPDATE family_links SET state=$4,version=version+1 WHERE id=$1 AND version=$2 AND ${accept ? "caregiver_user_id=$3 AND state='invited' AND expires_at>now()" : "(patient_user_id=$3 OR caregiver_user_id=$3)"} RETURNING *`,
          [id, version, actor, accept ? "accepted" : "revoked"],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "consent", id);
      return r;
    });
  }
  appointments(actor: string, id: string, offset: number) {
    return transaction(this.db, async (c) => {
      const link = (
        await c.query(
          "SELECT * FROM family_links WHERE id=$1 AND caregiver_user_id=$2 AND state='accepted' AND expires_at>now() FOR SHARE",
          [id, actor],
        )
      ).rows[0];
      if (!link) throw new NotFoundException();
      await this.users.assertCurrentConsentInTransaction(
        c,
        link.patient_user_id,
      );
      const items = (
        await c.query(
          "SELECT b.id,b.status,s.starts_at,s.ends_at FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id WHERE b.patient_user_id=$1 ORDER BY s.starts_at DESC,b.id LIMIT 50 OFFSET $2",
          [link.patient_user_id, offset],
        )
      ).rows;
      await audit(c, actor, "consent", id, "read");
      return { items, offset, limit: 50 };
    });
  }
  business(actor: string, d: BusinessDto) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "INSERT INTO business_accounts(owner_user_id,legal_name,registration_reference,billing_address) VALUES($1,$2,$3,$4) RETURNING *",
          [actor, d.legalName, d.registrationReference, d.billingAddress],
        )
      ).rows[0];
      await audit(c, actor, "business", r.id);
      return r;
    });
  }
  businesses(actor: string, offset: number, admin = false) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT * FROM business_accounts ${admin ? "" : "WHERE owner_user_id=$2"} ORDER BY id LIMIT 50 OFFSET $1`,
          admin ? [offset] : [offset, actor],
        )
      ).rows;
      for (const r of items) await audit(c, actor, "business", r.id, "read");
      return { items, offset, limit: 50 };
    });
  }
  businessReview(actor: string, id: string, d: BusinessReviewDto) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "UPDATE business_accounts SET state=$2,evidence_reference=$3,version=version+1 WHERE id=$1 AND version=$4 AND owner_user_id<>$5 RETURNING *",
          [id, d.state, d.evidenceReference, d.version, actor],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "business", id);
      return r;
    });
  }
  statement(actor: string, id: string, offset: number) {
    return transaction(this.db, async (c) => {
      if (
        !(
          await c.query(
            "SELECT id FROM business_accounts WHERE id=$1 AND owner_user_id=$2 AND state='verified'",
            [id, actor],
          )
        ).rows.length
      )
        throw new NotFoundException();
      const items = (
        await c.query(
          "SELECT id,total_minor,deposit_minor,paid_at,state FROM equipment_orders WHERE patient_user_id=$1 AND paid_at IS NOT NULL ORDER BY paid_at DESC,id LIMIT 50 OFFSET $2",
          [actor, offset],
        )
      ).rows;
      await audit(c, actor, "business", id, "read");
      return { currency: "NGN", items, offset, limit: 50 };
    });
  }
  plan(actor: string, d: PlanDto) {
    return transaction(this.db, async (c) => {
      const r = d.id
        ? (
            await c.query(
              "UPDATE subscription_plans SET name=$2,description=$3,duration_days=$4,active=$5,version=version+1 WHERE id=$1 AND version=$6 RETURNING *",
              [
                d.id,
                d.name,
                d.description,
                d.durationDays,
                d.active,
                d.version,
              ],
            )
          ).rows[0]
        : (
            await c.query(
              "INSERT INTO subscription_plans(name,description,duration_days,active) VALUES($1,$2,$3,$4) RETURNING *",
              [d.name, d.description, d.durationDays, d.active],
            )
          ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "membership", r.id);
      return r;
    });
  }
  plans(offset: number) {
    return transaction(this.db, async (c) => ({
      items: (
        await c.query(
          "SELECT id,name,description,duration_days FROM subscription_plans WHERE active ORDER BY id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows,
      offset,
      limit: 50,
    }));
  }
  grant(actor: string, d: MembershipDto) {
    return transaction(this.db, async (c) => {
      const old = (
        await c.query("SELECT * FROM memberships WHERE request_key=$1", [
          d.requestKey,
        ])
      ).rows[0];
      if (old) {
        if (
          old.user_id !== d.userId ||
          old.plan_id !== d.planId ||
          old.evidence_reference !== d.evidenceReference ||
          old.granted_by !== actor
        )
          throw new ConflictException();
        return old;
      }
      const p = (
        await c.query(
          "SELECT * FROM subscription_plans WHERE id=$1 AND active FOR SHARE",
          [d.planId],
        )
      ).rows[0];
      if (!p) throw new NotFoundException();
      if (
        !(
          await c.query(
            "SELECT id FROM users WHERE id=$1 AND status='active'",
            [d.userId],
          )
        ).rows.length
      )
        throw new NotFoundException();
      const r = (
        await c.query(
          "INSERT INTO memberships(user_id,plan_id,request_key,ends_at,evidence_reference,granted_by) VALUES($1,$2,$3,now()+$4*interval '1 day',$5,$6) RETURNING *",
          [
            d.userId,
            d.planId,
            d.requestKey,
            p.duration_days,
            d.evidenceReference,
            actor,
          ],
        )
      ).rows[0];
      await audit(c, actor, "membership", r.id);
      return r;
    });
  }
  memberships(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          "SELECT id,plan_id,starts_at,ends_at,cancelled_at,(cancelled_at IS NULL AND starts_at<=now() AND ends_at>now()) AS active FROM memberships WHERE user_id=$1 ORDER BY starts_at DESC,id LIMIT 50 OFFSET $2",
          [actor, offset],
        )
      ).rows;
      for (const r of items) await audit(c, actor, "membership", r.id, "read");
      return { items, offset, limit: 50 };
    });
  }
  cancel(actor: string, id: string) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "UPDATE memberships SET cancelled_at=COALESCE(cancelled_at,now()) WHERE id=$1 AND user_id=$2 RETURNING id,cancelled_at",
          [id, actor],
        )
      ).rows[0];
      if (!r) throw new NotFoundException();
      await audit(c, actor, "membership", id);
      return r;
    });
  }
  analytics(actor: string) {
    return transaction(this.db, async (c) => {
      const periods =
        "created_at>=date_trunc('month',now())-interval '1 month' AND created_at<date_trunc('month',now())";
      const totals: Record<string, number | null> = {};
      for (const [key, table] of [
        ["bookings", "bookings"],
        ["equipmentOrders", "equipment_orders"],
        ["publishedReviews", "verified_reviews"],
      ]) {
        const n = Number(
          (
            await c.query(
              `SELECT count(*) AS n FROM ${table} WHERE ${periods}${key === "publishedReviews" ? " AND state='published'" : ""}`,
            )
          ).rows[0].n,
        );
        totals[key!] = n >= 10 ? n : null;
      }
      await audit(c, actor, "admin", actor, "read");
      return {
        period: "previous_calendar_month",
        suppressionThreshold: 10,
        totals,
      };
    });
  }
}

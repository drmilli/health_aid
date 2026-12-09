import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { BookingsService } from "../bookings/bookings.service";
import { ReviewDto, ModerateReviewDto } from "./reviews.dto";
@Injectable()
export class ReviewsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly bookings: BookingsService,
  ) {}
  complete(actor: string, id: string, evidence: string) {
    return transaction(this.db, async (c) => {
      const b = await this.bookings.careContext(c, id);
      if (
        b.provider_user_id !== actor ||
        b.patient_user_id === actor ||
        new Date(b.ends_at).getTime() > Date.now()
      )
        throw new ForbiddenException();
      if (
        !(
          await c.query(
            "SELECT 1 FROM directory_services WHERE id=$1 AND mode='in_person'",
            [b.service_id],
          )
        ).rows.length &&
        !(
          await c.query(
            "SELECT 1 FROM consultations WHERE booking_id=$1 AND state='completed'",
            [id],
          )
        ).rows.length
      )
        throw new ConflictException();
      const r = (
        await c.query(
          "INSERT INTO service_completions(booking_id,provider_user_id,evidence_reference) VALUES($1,$2,$3) ON CONFLICT(booking_id) DO NOTHING RETURNING *",
          [id, actor, evidence],
        )
      ).rows[0];
      await audit(c, actor, "booking", id);
      return r ?? { completed: true };
    });
  }
  create(actor: string, d: ReviewDto) {
    return transaction(this.db, async (c) => {
      if ([d.bookingId, d.equipmentOrderId].filter(Boolean).length !== 1)
        throw new BadRequestException();
      let service: string | null = null,
        product: string | null = null;
      if (d.bookingId) {
        const b = (
          await c.query(
            "SELECT s.service_id,p.user_id FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id JOIN directory_services ds ON ds.id=s.service_id JOIN provider_profiles p ON p.id=ds.provider_id WHERE b.id=$1 AND b.patient_user_id=$2 AND b.status='confirmed' AND (EXISTS(SELECT 1 FROM service_completions sc WHERE sc.booking_id=b.id) OR EXISTS(SELECT 1 FROM consultations t WHERE t.booking_id=b.id AND t.state='completed')) FOR SHARE OF b",
            [d.bookingId, actor],
          )
        ).rows[0];
        if (!b || b.user_id === actor) throw new NotFoundException();
        service = b.service_id;
      } else {
        const e = (
          await c.query(
            "SELECT product_id,organization_id FROM equipment_orders WHERE id=$1 AND patient_user_id=$2 AND state IN ('delivered','installed','return_requested','returned') AND paid_at IS NOT NULL FOR SHARE",
            [d.equipmentOrderId, actor],
          )
        ).rows[0];
        if (!e) throw new NotFoundException();
        if (
          (
            await c.query(
              "SELECT 1 FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 AND status='active'",
              [e.organization_id, actor],
            )
          ).rows.length
        )
          throw new ForbiddenException();
        product = e.product_id;
      }
      const r = (
        await c.query(
          "INSERT INTO verified_reviews(patient_user_id,booking_id,equipment_order_id,service_id,product_id,rating,body) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
          [
            actor,
            d.bookingId,
            d.equipmentOrderId,
            service,
            product,
            d.rating,
            d.body,
          ],
        )
      ).rows[0];
      await audit(c, actor, "review", r.id);
      return r;
    });
  }
  mine(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "SELECT * FROM verified_reviews WHERE patient_user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2",
          [actor, offset],
        )
      ).rows;
      for (const r of rows) await audit(c, actor, "review", r.id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  published(kind: "service" | "product", id: string, offset: number) {
    return transaction(this.db, async (c) => {
      const column = kind === "service" ? "service_id" : "product_id";
      return {
        items: (
          await c.query(
            `SELECT id,rating,body,to_char(created_at,'YYYY-MM') AS month FROM verified_reviews WHERE ${column}=$1 AND state='published' ORDER BY created_at DESC,id LIMIT 50 OFFSET $2`,
            [id, offset],
          )
        ).rows,
        summary: (
          await c.query(
            `SELECT count(*)::int AS count,round(avg(rating),1)::float8 AS average FROM verified_reviews WHERE ${column}=$1 AND state='published'`,
            [id],
          )
        ).rows[0],
        offset,
        limit: 50,
      };
    });
  }
  queue(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          // What the review is about, so moderators can judge it; never the patient's identity.
          `SELECT r.id,r.rating,r.body,r.state,r.version,r.created_at,
             ds.name AS service_name,p.display_name AS provider_name,ep.name AS product_name
           FROM verified_reviews r
           LEFT JOIN directory_services ds ON ds.id=r.service_id
           LEFT JOIN provider_profiles p ON p.id=ds.provider_id
           LEFT JOIN equipment_products ep ON ep.id=r.product_id
           WHERE r.state='pending' ORDER BY r.created_at,r.id LIMIT 50 OFFSET $1`,
          [offset],
        )
      ).rows;
      for (const r of rows) await audit(c, actor, "review", r.id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  moderate(actor: string, id: string, d: ModerateReviewDto) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "UPDATE verified_reviews SET state=$2,moderator_id=$3,evidence_reference=$4,version=version+1 WHERE id=$1 AND version=$5 AND patient_user_id<>$3 AND state IN ('pending','published') RETURNING id,state,version",
          [id, d.state, actor, d.evidenceReference, d.version],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "review", id);
      return r;
    });
  }
  withdraw(actor: string, id: string, version: number) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "UPDATE verified_reviews SET state='withdrawn',version=version+1 WHERE id=$1 AND patient_user_id=$2 AND version=$3 RETURNING id,state,version",
          [id, actor, version],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "review", id);
      return r;
    });
  }
}

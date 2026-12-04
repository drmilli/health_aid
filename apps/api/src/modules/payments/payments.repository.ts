import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { BookingsService } from "../bookings/bookings.service";
import {
  PAYMENT_GATEWAY,
  PaymentGateway,
  PaymentProvider,
} from "../../integrations/payments/payment.gateway";
import {
  CheckoutDto,
  FinancePolicyDto,
  SettlementDto,
  RefundReviewDto,
} from "./payments.dto";
import type { Identity } from "../auth/auth.types";
@Injectable()
export class PaymentsRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly bookings: BookingsService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}
  async policy(actor: string, d: FinancePolicyDto) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "INSERT INTO financial_policies(commission_bps,settlement_delay_days,evidence_reference,created_by) VALUES($1,$2,$3,$4) RETURNING *",
          [d.commissionBps, d.settlementDelayDays, d.evidenceReference, actor],
        )
      ).rows[0];
      await audit(c, actor, "payment", r.id);
      return r;
    });
  }
  async checkout(identity: Identity, d: CheckoutDto) {
    const payment = await transaction(this.db, async (c) => {
      // Patient lock is acquired before booking/payment locks consistently with booking mutations.
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        identity.userId,
      ]);
      const prior = (
        await c.query(
          "SELECT * FROM payments WHERE patient_user_id=$1 AND (idempotency_key=$2 OR booking_id=$3) FOR UPDATE",
          [identity.userId, d.idempotencyKey, d.bookingId],
        )
      ).rows[0];
      if (prior) {
        if (
          prior.provider !== d.provider ||
          prior.booking_id !== d.bookingId ||
          prior.idempotency_key !== d.idempotencyKey
        )
          throw new ConflictException();
        return prior;
      }
      const offer = await this.bookings.paymentOffer(
        c,
        identity.userId,
        d.bookingId,
      );
      const policy = (
        await c.query(
          "SELECT * FROM financial_policies ORDER BY created_at DESC,id DESC LIMIT 1",
        )
      ).rows[0];
      if (!policy) throw new ConflictException();
      const r = (
        await c.query(
          "INSERT INTO payments(patient_user_id,booking_id,provider,idempotency_key,amount_minor,currency,policy_id,organization_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
          [
            identity.userId,
            d.bookingId,
            d.provider,
            d.idempotencyKey,
            offer.amount,
            offer.currency,
            policy.id,
            offer.organizationId,
          ],
        )
      ).rows[0];
      await audit(c, identity.userId, "payment", r.id);
      return r;
    });
    if (payment.status !== "pending" || payment.checkout_url)
      return this.read(identity.userId, payment.id);
    const url = await this.gateway.checkout(d.provider, {
      id: payment.id,
      amount: payment.amount_minor,
      email: identity.email,
    });
    await transaction(this.db, async (c) => {
      await c.query(
        "UPDATE payments SET checkout_url=COALESCE(checkout_url,$2) WHERE id=$1",
        [payment.id, url],
      );
    });
    return this.read(identity.userId, payment.id);
  }
  read(actor: string, id: string) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT id,booking_id,provider,amount_minor,currency,status,checkout_url,paid_at,created_at FROM payments WHERE id=$1 AND patient_user_id=$2",
          [id, actor],
        )
      ).rows[0];
      if (!r) throw new NotFoundException();
      await audit(c, actor, "payment", id, "read");
      return r;
    });
  }
  async webhook(
    provider: PaymentProvider,
    raw: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ) {
    const event = this.gateway.webhook(provider, raw, headers);
    if (!event) return { received: true };
    await transaction(this.db, async (c) => {
      await c.query(
        "INSERT INTO payment_events(provider,event_id,payment_reference,event_type) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
        [provider, event.id, event.reference, event.type],
      );
    });
    return { received: true };
  }
  async processEvents() {
    const events = await transaction(
      this.db,
      async (c) =>
        (
          await c.query(
            "SELECT * FROM payment_events WHERE processed_at IS NULL ORDER BY received_at LIMIT 50",
          )
        ).rows,
    );
    let processed = 0,
      failed = 0;
    for (const event of events) {
      try {
        let reference = event.payment_reference;
        if (reference.startsWith("external:")) {
          const match = await transaction(
            this.db,
            async (c) =>
              (
                await c.query(
                  "SELECT id FROM payments WHERE provider=$1 AND provider_payment_id=$2",
                  [event.provider, reference.slice(9)],
                )
              ).rows[0],
          );
          if (!match) throw new ConflictException();
          reference = match.id;
        }
        const v = await this.gateway.verify(event.provider, reference);
        await transaction(this.db, async (c) => {
          const seed = (
            await c.query(
              "SELECT patient_user_id FROM payments WHERE id::text=$1 AND provider=$2",
              [v.reference, event.provider],
            )
          ).rows[0];
          if (!seed) {
            await c.query(
              "UPDATE payment_events SET processed_at=now() WHERE provider=$1 AND event_id=$2",
              [event.provider, event.event_id],
            );
            return;
          }
          await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
            seed.patient_user_id,
          ]);
          const p = (
            await c.query(
              "SELECT * FROM payments WHERE id::text=$1 AND provider=$2 FOR UPDATE",
              [v.reference, event.provider],
            )
          ).rows[0];
          const e = (
            await c.query(
              "SELECT processed_at FROM payment_events WHERE provider=$1 AND event_id=$2 FOR UPDATE",
              [event.provider, event.event_id],
            )
          ).rows[0];
          if (e.processed_at) return;
          if (
            v.reversed ||
            v.currency !== p.currency ||
            v.amount !== p.amount_minor ||
            (p.provider_payment_id && p.provider_payment_id !== v.externalId) ||
            (event.event_type !== "charge.success" &&
              event.event_type !== "payment.succeeded")
          ) {
            await c.query(
              "UPDATE payments SET status='review_required' WHERE id=$1",
              [p.id],
            );
            await c.query(
              "UPDATE settlements SET status='blocked',version=version+1 WHERE payment_id=$1 AND status<>'paid'",
              [p.id],
            );
          } else if (v.paid && p.status === "pending") {
            const allocated = await this.bookings.confirmPayment(
              c,
              p.patient_user_id,
              p.booking_id,
              v.amount,
              v.currency,
            );
            await c.query(
              "UPDATE payments SET status=$2,provider_payment_id=$3,paid_at=now() WHERE id=$1",
              [p.id, allocated ? "paid" : "paid_unallocated", v.externalId],
            );
            if (allocated) {
              const policy = (
                await c.query("SELECT * FROM financial_policies WHERE id=$1", [
                  p.policy_id,
                ])
              ).rows[0];
              const fee = Math.floor(
                (p.amount_minor * policy.commission_bps) / 10000,
              );
              await c.query(
                "INSERT INTO settlements(payment_id,organization_id,gross_minor,commission_minor,net_minor,currency,available_at) VALUES($1,$2,$3,$4,$5,$6,now()+$7*interval '1 day') ON CONFLICT(payment_id) DO NOTHING",
                [
                  p.id,
                  p.organization_id,
                  p.amount_minor,
                  fee,
                  p.amount_minor - fee,
                  p.currency,
                  policy.settlement_delay_days,
                ],
              );
            }
          } else if (!v.paid) {
            throw new ConflictException();
          }
          await audit(c, null, "payment", p.id);
          await c.query(
            "UPDATE payment_events SET processed_at=now() WHERE provider=$1 AND event_id=$2",
            [event.provider, event.event_id],
          );
        });
        processed++;
      } catch {
        failed++;
      }
    }
    return { processed, failed };
  }
  async reconcile(actor: string, id: string) {
    const p = await transaction(this.db, async (c) => {
      const p = (await c.query("SELECT * FROM payments WHERE id=$1", [id]))
        .rows[0];
      if (!p) throw new NotFoundException();
      await audit(c, actor, "payment", id);
      return p;
    });
    const reference = p.provider === "paystack" ? p.id : p.provider_payment_id;
    if (!reference) throw new ConflictException();
    await transaction(this.db, async (c) => {
      await c.query(
        "INSERT INTO payment_events(provider,event_id,payment_reference,event_type) VALUES($1,gen_random_uuid()::text,$2,$3)",
        [
          p.provider,
          reference,
          p.provider === "paystack" ? "charge.success" : "payment.succeeded",
        ],
      );
    });
    return { queued: true };
  }
  refunds(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT * FROM refund_requests ORDER BY created_at,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows;
      for (const x of r) await audit(c, actor, "payment", x.payment_id, "read");
      return { items: r, offset, limit: 50 };
    });
  }
  partnerSettlements(actor: string, org: string, offset: number) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT id,gross_minor,commission_minor,net_minor,currency,available_at,status,paid_at FROM settlements WHERE organization_id=$1 ORDER BY available_at,id LIMIT 50 OFFSET $2",
          [org, offset],
        )
      ).rows;
      for (const x of r) await audit(c, actor, "settlement", x.id, "read");
      return { items: r, offset, limit: 50 };
    });
  }
  settlements(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "SELECT * FROM settlements ORDER BY available_at,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows;
      for (const x of r) await audit(c, actor, "settlement", x.id, "read");
      return { items: r, offset, limit: 50 };
    });
  }
  settlement(actor: string, id: string, d: SettlementDto) {
    return transaction(this.db, async (c) => {
      const seed = (
        await c.query("SELECT payment_id FROM settlements WHERE id=$1", [id])
      ).rows[0];
      if (!seed) throw new NotFoundException();
      const p = (
        await c.query("SELECT * FROM payments WHERE id=$1 FOR UPDATE", [
          seed.payment_id,
        ])
      ).rows[0];
      const s = (
        await c.query("SELECT * FROM settlements WHERE id=$1 FOR UPDATE", [id])
      ).rows[0];
      if (s.version !== d.version || s.status === "paid")
        throw new ConflictException();
      if (d.action !== "block") {
        if (
          p.status !== "paid" ||
          new Date(s.available_at).getTime() > Date.now() ||
          !(await this.bookings.settlementEligible(c, p.booking_id)) ||
          (
            await c.query(
              "SELECT 1 FROM refund_requests WHERE payment_id=$1 AND status<>'rejected'",
              [p.id],
            )
          ).rows.length
        )
          throw new ConflictException();
        if (d.action === "approve" && s.status !== "held")
          throw new ConflictException();
        if (
          d.action === "reconcile" &&
          (s.status !== "approved" || s.approved_by === actor)
        )
          throw new ConflictException();
      }
      const result = (
        await c.query(
          "UPDATE settlements SET status=$2,version=version+1,evidence_reference=$3,approved_by=CASE WHEN $2='approved' THEN $4 ELSE approved_by END,reconciled_by=CASE WHEN $2='paid' THEN $4 ELSE reconciled_by END,external_reference=CASE WHEN $2='paid' THEN $5 ELSE external_reference END,paid_at=CASE WHEN $2='paid' THEN now() ELSE paid_at END WHERE id=$1 RETURNING *",
          [
            id,
            d.action === "approve"
              ? "approved"
              : d.action === "block"
                ? "blocked"
                : "paid",
            d.evidenceReference,
            actor,
            d.externalReference,
          ],
        )
      ).rows[0];
      await audit(c, actor, "settlement", id);
      return result;
    });
  }
  refund(actor: string, id: string) {
    return transaction(this.db, async (c) => {
      const p = (
        await c.query(
          "SELECT * FROM payments WHERE id=$1 AND patient_user_id=$2 FOR UPDATE",
          [id, actor],
        )
      ).rows[0];
      if (!p) throw new NotFoundException();
      if (!p.paid_at) throw new ConflictException();
      const r = (
        await c.query(
          "INSERT INTO refund_requests(payment_id,requested_by) VALUES($1,$2) ON CONFLICT(payment_id) DO UPDATE SET payment_id=EXCLUDED.payment_id RETURNING *",
          [id, actor],
        )
      ).rows[0];
      await c.query(
        "UPDATE settlements SET status='blocked',version=version+1 WHERE payment_id=$1 AND status<>'paid'",
        [id],
      );
      await audit(c, actor, "payment", id);
      return r;
    });
  }
  reviewRefund(actor: string, id: string, d: RefundReviewDto) {
    return transaction(this.db, async (c) => {
      const seed = (
        await c.query("SELECT payment_id FROM refund_requests WHERE id=$1", [
          id,
        ])
      ).rows[0];
      if (!seed) throw new NotFoundException();
      await c.query("SELECT id FROM payments WHERE id=$1 FOR UPDATE", [
        seed.payment_id,
      ]);
      const r = (
        await c.query("SELECT * FROM refund_requests WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (
        (d.status === "completed" &&
          (r.status !== "approved" || r.reviewed_by === actor)) ||
        (d.status !== "completed" && r.status !== "requested")
      )
        throw new ConflictException();
      const out = (
        await c.query(
          "UPDATE refund_requests SET status=$2,evidence_reference=$3,reviewed_by=$4,external_reference=$5 WHERE id=$1 RETURNING *",
          [
            id,
            d.status,
            d.evidenceReference,
            actor,
            d.status === "completed" ? d.externalReference : null,
          ],
        )
      ).rows[0];
      await audit(c, actor, "payment", r.payment_id);
      return out;
    });
  }
}

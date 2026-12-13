import { notifyRefund } from "../notifications/notifications.service";
import { EquipmentService } from "../commerce/equipment.service";
import { PharmacyService } from "../pharmacy/pharmacy.service";
import {
  BadRequestException,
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
    private readonly pharmacy: PharmacyService,
    private readonly equipment: EquipmentService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}
  async walletPurchase(
    c: import("pg").PoolClient,
    actor: string,
    key: string,
    bookingId?: string,
    pharmacyOrderId?: string,
    equipmentOrderId?: string,
  ) {
    if (
      [bookingId, pharmacyOrderId, equipmentOrderId].filter(Boolean).length !==
      1
    )
      throw new BadRequestException();
    const prior = (
      await c.query(
        "SELECT * FROM payments WHERE patient_user_id=$1 AND idempotency_key=$2 FOR UPDATE",
        [actor, key],
      )
    ).rows[0];
    if (prior) {
      if (
        prior.provider !== "wallet" ||
        prior.booking_id !== (bookingId ?? null) ||
        prior.equipment_order_id !== (equipmentOrderId ?? null) ||
        prior.pharmacy_order_id !== (pharmacyOrderId ?? null)
      )
        throw new ConflictException();
      return { payment: prior, created: false };
    }
    const service = equipmentOrderId
      ? this.equipment
      : pharmacyOrderId
        ? this.pharmacy
        : this.bookings;
    const offer = await service.paymentOffer(
      c,
      actor,
      (equipmentOrderId ?? pharmacyOrderId ?? bookingId)!,
    );
    const policy = (
      await c.query(
        "SELECT * FROM financial_policies ORDER BY created_at DESC,id DESC LIMIT 1",
      )
    ).rows[0];
    if (!policy) throw new ConflictException();
    const p = (
      await c.query(
        "INSERT INTO payments(patient_user_id,booking_id,pharmacy_order_id,provider,idempotency_key,amount_minor,currency,policy_id,organization_id,status,paid_at,equipment_order_id) VALUES($1,$2,$3,'wallet',$4,$5,'NGN',$6,$7,'paid',now(),$8) RETURNING *",
        [
          actor,
          bookingId,
          pharmacyOrderId,
          key,
          offer.amount,
          policy.id,
          offer.organizationId,
          equipmentOrderId,
        ],
      )
    ).rows[0];
    if (
      !(await service.confirmPayment(
        c,
        actor,
        (equipmentOrderId ?? pharmacyOrderId ?? bookingId)!,
        offer.amount,
        "NGN",
      ))
    )
      throw new ConflictException();
    const fee = Math.floor((offer.amount * policy.commission_bps) / 10000);
    await c.query(
      "INSERT INTO settlements(payment_id,organization_id,gross_minor,commission_minor,net_minor,currency,available_at) VALUES($1,$2,$3,$4,$5,'NGN',now()+$6*interval '1 day')",
      [
        p.id,
        p.organization_id,
        offer.amount,
        fee,
        offer.amount - fee,
        policy.settlement_delay_days,
      ],
    );
    await audit(c, actor, "payment", p.id);
    return { payment: p, created: true };
  }
  async walletRefund(
    c: import("pg").PoolClient,
    actor: string,
    paymentId: string,
  ) {
    const p = (
      await c.query(
        "SELECT * FROM payments WHERE id=$1 AND patient_user_id=$2 FOR UPDATE",
        [paymentId, actor],
      )
    ).rows[0];
    if (!p) throw new NotFoundException();
    const r = (
      await c.query(
        "SELECT * FROM refund_requests WHERE payment_id=$1 FOR UPDATE",
        [paymentId],
      )
    ).rows[0];
    if (
      !r ||
      r.status !== "approved" ||
      !p.paid_at ||
      p.status === "review_required"
    )
      throw new ConflictException();
    if (
      (
        await c.query(
          "SELECT 1 FROM settlements WHERE payment_id=$1 AND status='paid'",
          [paymentId],
        )
      ).rows.length
    )
      throw new ConflictException();
    await c.query(
      "UPDATE refund_requests SET status='completed',external_reference=$2 WHERE id=$1",
      [r.id, "wallet:" + r.id],
    );
    await notifyRefund(c, r.id, "completed");
    await c.query(
      "UPDATE settlements SET status='blocked',version=version+1 WHERE payment_id=$1",
      [paymentId],
    );
    await audit(c, actor, "payment", paymentId);
    return { amount: p.amount_minor, reference: r.id };
  }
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
    if (
      [d.bookingId, d.pharmacyOrderId, d.equipmentOrderId].filter(Boolean)
        .length !== 1
    )
      throw new BadRequestException();
    const payment = await transaction(this.db, async (c) => {
      // Patient lock is acquired before booking/payment locks consistently with booking mutations.
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        identity.userId,
      ]);
      const prior = (
        await c.query(
          "SELECT * FROM payments WHERE patient_user_id=$1 AND (idempotency_key=$2 OR booking_id=$3 OR pharmacy_order_id=$4 OR equipment_order_id=$5) FOR UPDATE",
          [
            identity.userId,
            d.idempotencyKey,
            d.bookingId ?? null,
            d.pharmacyOrderId ?? null,
            d.equipmentOrderId ?? null,
          ],
        )
      ).rows[0];
      if (prior) {
        if (
          prior.equipment_order_id !== (d.equipmentOrderId ?? null) ||
          prior.provider !== d.provider ||
          prior.booking_id !== (d.bookingId ?? null) ||
          prior.pharmacy_order_id !== (d.pharmacyOrderId ?? null) ||
          prior.idempotency_key !== d.idempotencyKey
        )
          throw new ConflictException();
        return prior;
      }
      const source = d.equipmentOrderId
        ? this.equipment
        : d.pharmacyOrderId
          ? this.pharmacy
          : this.bookings;
      const offer = await source.paymentOffer(
        c,
        identity.userId,
        (d.equipmentOrderId ?? d.pharmacyOrderId ?? d.bookingId)!,
      );
      const policy = (
        await c.query(
          "SELECT * FROM financial_policies ORDER BY created_at DESC,id DESC LIMIT 1",
        )
      ).rows[0];
      if (!policy) throw new ConflictException();
      const r = (
        await c.query(
          "INSERT INTO payments(patient_user_id,booking_id,provider,idempotency_key,amount_minor,currency,policy_id,organization_id,pharmacy_order_id,equipment_order_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *",
          [
            identity.userId,
            d.bookingId ?? null,
            d.provider,
            d.idempotencyKey,
            offer.amount,
            offer.currency,
            policy.id,
            offer.organizationId,
            d.pharmacyOrderId ?? null,
            d.equipmentOrderId ?? null,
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
          "SELECT id,booking_id,pharmacy_order_id,equipment_order_id,provider,amount_minor,currency,status,checkout_url,paid_at,created_at FROM payments WHERE id=$1 AND patient_user_id=$2",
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
        "INSERT INTO payment_events(provider,event_id,payment_reference,event_type,detail) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
        [
          provider,
          event.id,
          event.reference,
          event.type,
          event.detail ? JSON.stringify(event.detail) : null,
        ],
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
            // Not a booking or order payment: it may be a wallet top-up. Whop's webhook is the only
            // place its payment id comes from, so keep it; the top-up is then checked and credited.
            await c.query(
              "UPDATE wallet_topups SET external_reference=CASE WHEN provider='whop' THEN COALESCE(external_reference,$3) ELSE external_reference END,next_check_at=now() WHERE id::text=$1 AND provider=$2 AND status='pending'",
              [v.reference, event.provider, v.externalId],
            );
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
          const refundEvent = ["refund.processed", "refund.created"].includes(
            event.event_type,
          );
          const disputeEvent = [
            "charge.dispute.create",
            "dispute.created",
          ].includes(event.event_type);
          // A refund Health Aid sent: the provider says it has gone through.
          const ours = refundEvent
            ? (
                await c.query(
                  "SELECT id,provider_refund_id FROM refund_requests WHERE payment_id=$1 AND status IN ('approved','processing') FOR UPDATE",
                  [p.id],
                )
              ).rows[0]
            : undefined;
          if (ours) {
            await c.query(
              "UPDATE refund_requests SET status='completed',external_reference=COALESCE(external_reference,$2),version=version+1,updated_at=now() WHERE id=$1",
              [
                ours.id,
                ours.provider_refund_id ??
                  `${event.provider}:${event.event_id}`,
              ],
            );
            await notifyRefund(c, ours.id, "completed");
            await c.query(
              "UPDATE settlements SET status='blocked',version=version+1 WHERE payment_id=$1 AND status<>'paid'",
              [p.id],
            );
          } else if (disputeEvent) {
            const detail = (event.detail ?? {}) as {
              disputeId?: string;
              category?: string;
              dueAt?: string;
            };
            await c.query(
              `INSERT INTO payment_disputes(payment_id,provider,provider_dispute_id,category,due_at) VALUES($1,$2,$3,$4,$5)
               ON CONFLICT(provider,provider_dispute_id) DO NOTHING`,
              [
                p.id,
                event.provider,
                detail.disputeId ?? event.event_id,
                detail.category ?? null,
                detail.dueAt ?? null,
              ],
            );
            await c.query(
              "UPDATE payments SET status='review_required' WHERE id=$1",
              [p.id],
            );
            await c.query(
              "UPDATE settlements SET status='blocked',version=version+1 WHERE payment_id=$1 AND status<>'paid'",
              [p.id],
            );
          } else if (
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
            const allocated = await (
              p.equipment_order_id
                ? this.equipment
                : p.pharmacy_order_id
                  ? this.pharmacy
                  : this.bookings
            ).confirmPayment(
              c,
              p.patient_user_id,
              p.equipment_order_id ?? p.pharmacy_order_id ?? p.booking_id,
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
    if (p.provider === "wallet") throw new ConflictException();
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
          !(await (
            p.equipment_order_id
              ? this.equipment
              : p.pharmacy_order_id
                ? this.pharmacy
                : this.bookings
          ).settlementEligible(
            c,
            p.equipment_order_id ?? p.pharmacy_order_id ?? p.booking_id,
          )) ||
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
          (!["approved", "processing"].includes(r.status) ||
            r.reviewed_by === actor)) ||
        (d.status !== "completed" && r.status !== "requested")
      )
        throw new ConflictException();
      const out = (
        await c.query(
          d.status === "completed"
            ? "UPDATE refund_requests SET status='completed',external_reference=$3,completed_by=$2,version=version+1,updated_at=now() WHERE id=$1 RETURNING *"
            : `UPDATE refund_requests SET status=$2,evidence_reference=$3,reviewed_by=$4,version=version+1,updated_at=now(),
                 amount_minor=CASE WHEN $2='approved' THEN (SELECT amount_minor FROM payments WHERE id=payment_id) ELSE amount_minor END
               WHERE id=$1 RETURNING *`,
          d.status === "completed"
            ? [id, actor, d.externalReference]
            : [id, d.status, d.evidenceReference, actor],
        )
      ).rows[0];
      await notifyRefund(c, id, out.status);
      // A rejected refund releases the partner's payout again, unless something else holds it.
      if (d.status === "rejected")
        await c.query(
          `UPDATE settlements s SET status='held',version=version+1 WHERE s.payment_id=$1 AND s.status='blocked'
             AND EXISTS(SELECT 1 FROM payments p WHERE p.id=s.payment_id AND p.status='paid')
             AND NOT EXISTS(SELECT 1 FROM payment_disputes d WHERE d.payment_id=s.payment_id AND d.status<>'won')`,
          [r.payment_id],
        );
      await audit(c, actor, "payment", r.payment_id);
      return out;
    });
  }
}

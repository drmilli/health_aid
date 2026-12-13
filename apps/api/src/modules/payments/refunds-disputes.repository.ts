import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { notifyRefund } from "../notifications/notifications.service";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import {
  PAYMENT_GATEWAY,
  PaymentGateway,
} from "../../integrations/payments/payment.gateway";

/** What a payment was for, without patient or clinical detail. */
const purpose = `CASE WHEN p.booking_id IS NOT NULL THEN 'booking' WHEN p.pharmacy_order_id IS NOT NULL THEN 'pharmacy' ELSE 'equipment' END`;
const paymentFields = `p.id AS "paymentId",p.provider,p.amount_minor AS "amountMinor",p.currency,p.status AS "paymentStatus",p.paid_at AS "paidAt",${purpose} AS purpose,
  o.name AS "organizationName",(SELECT s.status FROM settlements s WHERE s.payment_id=p.id) AS "settlementStatus"`;

/** Finance staff: sending refunds through the provider and recording dispute outcomes. */
@Injectable()
export class RefundsDisputesRepository {
  constructor(
    private readonly db: DatabaseService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  /** Refund requests, open ones first. */
  refunds(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT r.id,r.status,r.version,r.created_at AS "createdAt",r.updated_at AS "updatedAt",r.evidence_reference AS "evidenceReference",
             r.external_reference AS "externalReference",r.provider_refund_id AS "providerRefundId",
             r.reviewed_by AS "reviewedBy",r.completed_by AS "completedBy",${paymentFields}
           FROM refund_requests r JOIN payments p ON p.id=r.payment_id JOIN organizations o ON o.id=p.organization_id
           ORDER BY (r.status IN ('requested','approved','processing','failed')) DESC,r.created_at,r.id LIMIT 50 OFFSET $1`,
          [offset],
        )
      ).rows;
      for (const item of items)
        await audit(c, actor, "payment", item.paymentId, "read");
      return { items, offset, limit: 50 };
    });
  }

  /**
   * Sends an approved refund through Paystack. A second person must do this: not whoever approved it.
   * The request is marked 'processing' first, so a retry can't send it twice; the refund id is the idempotency key.
   */
  async send(actor: string, id: string, version: number) {
    const claim = await transaction(this.db, async (c) => {
      const seed = (
        await c.query("SELECT payment_id FROM refund_requests WHERE id=$1", [
          id,
        ])
      ).rows[0];
      if (!seed) throw new NotFoundException();
      const p = (
        await c.query("SELECT * FROM payments WHERE id=$1 FOR UPDATE", [
          seed.payment_id,
        ])
      ).rows[0];
      const r = (
        await c.query("SELECT * FROM refund_requests WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (
        r.version !== version ||
        !["approved", "failed"].includes(r.status) ||
        r.reviewed_by === actor ||
        !p.paid_at ||
        (p.provider === "whop" && !p.provider_payment_id) ||
        (
          await c.query(
            "SELECT 1 FROM settlements WHERE payment_id=$1 AND status='paid'",
            [p.id],
          )
        ).rows.length ||
        (
          await c.query(
            "SELECT 1 FROM payment_disputes WHERE payment_id=$1 AND status<>'won'",
            [p.id],
          )
        ).rows.length
      )
        throw new ConflictException();
      const amount = r.amount_minor ?? p.amount_minor;
      await c.query(
        "UPDATE refund_requests SET status='processing',completed_by=$2,amount_minor=$3,version=version+1,updated_at=now() WHERE id=$1",
        [id, actor, amount],
      );
      await audit(c, actor, "payment", p.id);
      return {
        paymentId: p.id as string,
        amount: amount as number,
        provider: p.provider as "paystack" | "whop",
        // Paystack knows the payment by our id; Whop by its own payment id.
        reference: (p.provider === "whop" ? p.provider_payment_id : p.id) as string,
      };
    });
    let result;
    try {
      result = await this.gateway.refund(claim.provider, {
        reference: claim.reference,
        amount: claim.amount,
        refundId: id,
      });
    } catch {
      // Not sent (or no clear answer): back to approved, so it can be checked in Paystack and retried.
      await transaction(this.db, (c) =>
        c.query(
          "UPDATE refund_requests SET status='approved',completed_by=NULL,version=version+1,updated_at=now() WHERE id=$1 AND status='processing' AND provider_refund_id IS NULL",
          [id],
        ),
      );
      throw new ServiceUnavailableException();
    }
    return this.record(actor, id, result);
  }

  /** Asks Paystack whether a refund that is processing has finished. */
  async check(actor: string, id: string) {
    const r = await transaction(this.db, async (c) => {
      const row = (
        await c.query(
          "SELECT r.id,r.payment_id,r.provider_refund_id,r.status,p.provider FROM refund_requests r JOIN payments p ON p.id=r.payment_id WHERE r.id=$1",
          [id],
        )
      ).rows[0];
      if (!row) throw new NotFoundException();
      await audit(c, actor, "payment", row.payment_id, "read");
      return row;
    });
    if (r.status !== "processing" || !r.provider_refund_id)
      throw new ConflictException();
    return this.record(
      actor,
      id,
      await this.gateway.refundStatus(r.provider, r.provider_refund_id),
    );
  }

  private record(
    actor: string,
    id: string,
    result: { id: string; status: "pending" | "processed" | "failed" },
  ) {
    return transaction(this.db, async (c) => {
      const status =
        result.status === "processed"
          ? "completed"
          : result.status === "failed"
            ? "failed"
            : "processing";
      const row = (
        await c.query(
          `UPDATE refund_requests SET provider_refund_id=$2,status=$3,
             external_reference=CASE WHEN $3='completed' THEN (SELECT provider FROM payments WHERE id=refund_requests.payment_id)||':'||$2 ELSE external_reference END,
             version=version+1,updated_at=now()
           WHERE id=$1 AND status IN ('processing','completed') RETURNING id,status,version,payment_id`,
          [id, result.id, status],
        )
      ).rows[0];
      if (!row) throw new ConflictException();
      await audit(c, actor, "payment", row.payment_id);
      await notifyRefund(c, row.id, row.status);
      return { id: row.id, status: row.status, version: row.version };
    });
  }

  /** Card disputes (chargebacks), open ones first with the nearest deadline. */
  disputes(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT d.id,d.status,d.version,d.category,d.due_at AS "dueAt",d.created_at AS "createdAt",d.resolved_at AS "resolvedAt",
             d.resolution_reference AS "resolutionReference",d.provider_dispute_id AS "providerDisputeId",${paymentFields}
           FROM payment_disputes d JOIN payments p ON p.id=d.payment_id JOIN organizations o ON o.id=p.organization_id
           ORDER BY (d.status='open') DESC,d.due_at NULLS LAST,d.created_at,d.id LIMIT 50 OFFSET $1`,
          [offset],
        )
      ).rows;
      for (const item of items)
        await audit(c, actor, "payment", item.paymentId, "read");
      return { items, offset, limit: 50 };
    });
  }

  /**
   * Records how the bank decided. Won: the payment counts as paid again and the partner's payout is
   * held for normal release. Lost: the money has gone back to the patient; the payout stays blocked.
   */
  resolve(
    actor: string,
    id: string,
    d: { version: number; outcome: "won" | "lost"; evidenceReference: string },
  ) {
    return transaction(this.db, async (c) => {
      const seed = (
        await c.query("SELECT payment_id FROM payment_disputes WHERE id=$1", [
          id,
        ])
      ).rows[0];
      if (!seed) throw new NotFoundException();
      const p = (
        await c.query("SELECT * FROM payments WHERE id=$1 FOR UPDATE", [
          seed.payment_id,
        ])
      ).rows[0];
      const dispute = (
        await c.query("SELECT * FROM payment_disputes WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (dispute.version !== d.version || dispute.status !== "open")
        throw new ConflictException();
      await c.query(
        "UPDATE payment_disputes SET status=$2,resolution_reference=$3,resolved_by=$4,resolved_at=now(),version=version+1 WHERE id=$1",
        [id, d.outcome, d.evidenceReference, actor],
      );
      const stillOpen = (
        await c.query(
          "SELECT 1 FROM payment_disputes WHERE payment_id=$1 AND status='open'",
          [p.id],
        )
      ).rows.length;
      if (d.outcome === "won" && !stillOpen && p.paid_at) {
        // Only a payment that was allocated (has a settlement) returns to 'paid'.
        const settled = (
          await c.query("SELECT status FROM settlements WHERE payment_id=$1", [
            p.id,
          ])
        ).rows[0];
        await c.query("UPDATE payments SET status=$2 WHERE id=$1", [
          p.id,
          settled ? "paid" : "paid_unallocated",
        ]);
        await c.query(
          `UPDATE settlements SET status='held',version=version+1 WHERE payment_id=$1 AND status='blocked'
             AND NOT EXISTS(SELECT 1 FROM refund_requests r WHERE r.payment_id=$1 AND r.status<>'rejected')`,
          [p.id],
        );
      }
      await audit(c, actor, "payment", p.id);
      return { id, status: d.outcome };
    });
  }

  /** Payments flagged for review that aren't explained by a dispute: amount mismatches, reversals, unexpected refunds. */
  flagged(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT ${paymentFields},p.created_at AS "createdAt",
             ARRAY(SELECT e.event_type FROM payment_events e WHERE e.payment_reference IN (p.id::text,'external:'||p.provider_payment_id) ORDER BY e.received_at) AS events
           FROM payments p JOIN organizations o ON o.id=p.organization_id
           WHERE p.status='review_required' AND NOT EXISTS(SELECT 1 FROM payment_disputes d WHERE d.payment_id=p.id)
           ORDER BY p.created_at,p.id LIMIT 50 OFFSET $1`,
          [offset],
        )
      ).rows;
      for (const item of items)
        await audit(c, actor, "payment", item.paymentId, "read");
      return { items, offset, limit: 50 };
    });
  }
}

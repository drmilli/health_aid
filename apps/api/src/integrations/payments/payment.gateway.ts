import {
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHmac, timingSafeEqual } from "node:crypto";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { z } from "zod";
export type PaymentProvider = "paystack" | "whop";
export const PAYMENT_GATEWAY = Symbol("PAYMENT_GATEWAY");
export interface VerifiedPayment {
  reference: string;
  externalId: string;
  amount: number;
  currency: string;
  paid: boolean;
  reversed: boolean;
}
export interface PaymentGateway {
  checkout(
    provider: PaymentProvider,
    input: { id: string; amount: number; email: string },
  ): Promise<string>;
  verify(
    provider: PaymentProvider,
    reference: string,
  ): Promise<VerifiedPayment>;
  webhook(
    provider: PaymentProvider,
    raw: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): WebhookEvent | null;
  /** Sends a full refund of a paid transaction. Paystack only; it finishes later. */
  refund(
    provider: PaymentProvider,
    input: { reference: string; amount: number; refundId: string },
  ): Promise<ProviderRefund>;
  refundStatus(provider: PaymentProvider, id: string): Promise<ProviderRefund>;
}
export interface WebhookEvent {
  id: string;
  type: string;
  reference: string;
  /** For disputes: the provider's dispute id, category and response deadline. */
  detail?: { disputeId?: string; category?: string; dueAt?: string };
}
export interface ProviderRefund {
  id: string;
  status: "pending" | "processed" | "failed";
}
function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export function minorUnits(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new ServiceUnavailableException();
  const [a, b = ""] = value.split(".");
  const n = Number(BigInt(a!) * 100n + BigInt(b.padEnd(2, "0")));
  if (!Number.isSafeInteger(n)) throw new ServiceUnavailableException();
  return n;
}
function refundState(status: string): ProviderRefund["status"] {
  if (status === "processed") return "processed";
  if (["failed", "reversed"].includes(status)) return "failed";
  return "pending";
}
const whopRefundSchema = z.object({
  id: z.string(),
  status: z.string(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});
function whopRefundState(status: string): ProviderRefund["status"] {
  if (status === "succeeded") return "processed";
  if (["failed", "canceled"].includes(status)) return "failed";
  return "pending";
}
@Injectable()
export class HttpPaymentGateway implements PaymentGateway {
  constructor(@Inject(ENVIRONMENT) private readonly env: Environment) {}
  private async call(
    provider: PaymentProvider,
    path: string,
    body?: unknown,
    key?: string,
  ): Promise<unknown> {
    const secret =
      provider === "paystack"
        ? this.env.PAYSTACK_SECRET_KEY
        : this.env.WHOP_API_KEY;
    if (!secret) throw new ServiceUnavailableException();
    const base =
      provider === "paystack"
        ? "https://api.paystack.co"
        : this.env.WHOP_MODE === "live"
          ? "https://api.whop.com/api/v1"
          : "https://sandbox-api.whop.com/api/v1";
    try {
      const r = await fetch(base + path, {
        method: body ? "POST" : "GET",
        redirect: "error",
        signal: AbortSignal.timeout(12000),
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json",
          ...(provider === "whop" ? { "Api-Version-Date": "2026-12-01" } : {}),
          ...(key ? { "Idempotency-Key": key } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) throw new Error();
      return await r.json();
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  async checkout(
    provider: PaymentProvider,
    input: { id: string; amount: number; email: string },
  ) {
    let url: string;
    if (provider === "paystack") {
      const r = z
        .object({
          status: z.literal(true),
          data: z.object({
            authorization_url: z.string(),
            reference: z.string(),
          }),
        })
        .parse(
          await this.call(provider, "/transaction/initialize", {
            reference: input.id,
            amount: input.amount,
            currency: "NGN",
            email: input.email,
            ...(this.env.PAYMENT_RETURN_URL
              ? { callback_url: this.env.PAYMENT_RETURN_URL }
              : {}),
          }),
        );
      if (r.data.reference !== input.id)
        throw new ServiceUnavailableException();
      url = r.data.authorization_url;
    } else {
      if (this.env.WHOP_NGN_ENABLED !== "true" || !this.env.WHOP_ACCOUNT_ID)
        throw new ServiceUnavailableException();
      const r = z
        .object({
          purchase_url: z.string(),
          variant: z.object({ currency: z.literal("ngn") }),
        })
        .parse(
          await this.call(
            provider,
            "/checkout_configurations",
            {
              account_id: this.env.WHOP_ACCOUNT_ID,
              mode: "payment",
              currency: "ngn",
              variant: {
                initial_price: input.amount / 100,
                currency: "ngn",
                billing_type: "one_time",
                adaptive_pricing_enabled: false,
              },
              metadata: { payment_reference: input.id },
              ...(this.env.PAYMENT_RETURN_URL
                ? {
                    redirect_url: `${this.env.PAYMENT_RETURN_URL}?reference=${encodeURIComponent(input.id)}`,
                  }
                : {}),
            },
            input.id,
          ),
        );
      url = r.purchase_url;
    }
    const u = new URL(url);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      !(
        provider === "paystack"
          ? ["checkout.paystack.com"]
          : ["whop.com", "sandbox.whop.com"]
      ).includes(u.hostname)
    )
      throw new ServiceUnavailableException();
    return url;
  }
  async verify(
    provider: PaymentProvider,
    reference: string,
  ): Promise<VerifiedPayment> {
    if (!/^[A-Za-z0-9_-]{1,150}$/.test(reference))
      throw new ServiceUnavailableException();
    if (provider === "paystack") {
      const r = z
        .object({
          status: z.literal(true),
          data: z.object({
            id: z.number().int().safe(),
            reference: z.string(),
            amount: z.number().int().safe(),
            currency: z.string(),
            status: z.string(),
          }),
        })
        .parse(
          await this.call(
            provider,
            "/transaction/verify/" + encodeURIComponent(reference),
          ),
        );
      return {
        reference: r.data.reference,
        externalId: String(r.data.id),
        amount: r.data.amount,
        currency: r.data.currency,
        paid: r.data.status === "success",
        reversed: r.data.status === "reversed",
      };
    }
    const money = z.object({ amount: z.string(), currency: z.string() });
    const r = z
      .object({
        id: z.string(),
        account_id: z.string(),
        metadata: z.object({ payment_reference: z.string().uuid() }),
        total: money,
        status: z.string(),
        substatus: z.string().optional(),
        refunded_amount: money.optional(),
      })
      .parse(
        await this.call(provider, "/payments/" + encodeURIComponent(reference)),
      );
    if (r.account_id !== this.env.WHOP_ACCOUNT_ID)
      throw new ServiceUnavailableException();
    return {
      reference: r.metadata.payment_reference,
      externalId: r.id,
      amount: minorUnits(r.total.amount),
      currency: r.total.currency.toUpperCase(),
      paid: r.status === "paid",
      reversed:
        ["refunded", "disputed"].includes(r.status) ||
        r.substatus === "open_dispute" ||
        (r.refunded_amount ? minorUnits(r.refunded_amount.amount) > 0 : false),
    };
  }
  async refund(
    provider: PaymentProvider,
    input: { reference: string; amount: number; refundId: string },
  ): Promise<ProviderRefund> {
    if (!/^[A-Za-z0-9_-]{1,150}$/.test(input.reference))
      throw new ServiceUnavailableException();
    if (provider === "whop") return this.whopRefund(input);
    const r = z
      .object({
        status: z.literal(true),
        data: z.object({
          id: z.union([z.number().int().safe(), z.string()]),
          status: z.string(),
          amount: z.number().int().safe(),
        }),
      })
      .parse(
        await this.call(
          provider,
          "/refund",
          { transaction: input.reference, amount: input.amount },
          input.refundId,
        ),
      );
    if (r.data.amount !== input.amount) throw new ServiceUnavailableException();
    return { id: String(r.data.id), status: refundState(r.data.status) };
  }
  async refundStatus(
    provider: PaymentProvider,
    id: string,
  ): Promise<ProviderRefund> {
    if (provider === "whop") return this.whopRefundStatus(id);
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(id))
      throw new ServiceUnavailableException();
    const r = z
      .object({
        status: z.literal(true),
        data: z.object({
          id: z.union([z.number().int().safe(), z.string()]),
          status: z.string(),
        }),
      })
      .parse(await this.call(provider, "/refund/" + encodeURIComponent(id)));
    return { id: String(r.data.id), status: refundState(r.data.status) };
  }
  /**
   * Whop refunds the payment (amount in naira, not kobo) and answers with the payment itself,
   * so the refund record is found by the metadata we attach. If it isn't listed yet,
   * the payment id stands in and later checks read the payment's refunded amount.
   */
  private async whopRefund(input: { reference: string; amount: number; refundId: string }): Promise<ProviderRefund> {
    if (!/^pay_[A-Za-z0-9]{1,100}$/.test(input.reference)) throw new ServiceUnavailableException();
    await this.call(
      "whop",
      `/payments/${encodeURIComponent(input.reference)}/refund`,
      { partial_amount: input.amount / 100, metadata: { refund_id: input.refundId } },
      input.refundId,
    );
    try {
      const list = z
        .object({ data: z.array(whopRefundSchema) })
        .parse(await this.call("whop", `/refunds?payment_id=${encodeURIComponent(input.reference)}`));
      const mine = list.data.find((item) => item.metadata?.refund_id === input.refundId);
      if (mine) return { id: mine.id, status: whopRefundState(mine.status) };
    } catch {
      // Fall through to the payment-level check below.
    }
    return { id: input.reference, status: "pending" };
  }

  private async whopRefundStatus(id: string): Promise<ProviderRefund> {
    if (/^rf_[A-Za-z0-9]{1,100}$/.test(id)) {
      const r = whopRefundSchema.parse(await this.call("whop", `/refunds/${encodeURIComponent(id)}`));
      return { id: r.id, status: whopRefundState(r.status) };
    }
    if (!/^pay_[A-Za-z0-9]{1,100}$/.test(id)) throw new ServiceUnavailableException();
    const r = z
      .object({ substatus: z.string().optional(), refunded_amount: z.object({ amount: z.string() }).nullable().optional() })
      .parse(await this.call("whop", `/payments/${encodeURIComponent(id)}`));
    const refunded = r.refunded_amount ? minorUnits(r.refunded_amount.amount) > 0 : false;
    return { id, status: refunded || ["refunded", "partially_refunded"].includes(r.substatus ?? "") ? "processed" : "pending" };
  }

  webhook(
    provider: PaymentProvider,
    raw: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): WebhookEvent | null {
    const h = (name: string) =>
      typeof headers[name] === "string" ? (headers[name] as string) : "";
    if (!Buffer.isBuffer(raw) || !raw.length) throw new UnauthorizedException();
    if (provider === "paystack") {
      if (this.env.PAYSTACK_WEBHOOK_SECRET) {
        const parts = h("paystack-signature").split(",");
        const t = parts.find((x) => x.startsWith("t="))?.slice(2) ?? "";
        if (!/^\d+$/.test(t) || Math.abs(Date.now() / 1000 - Number(t)) > 300)
          throw new UnauthorizedException();
        const signature = createHmac("sha512", this.env.PAYSTACK_WEBHOOK_SECRET)
          .update(t + ".")
          .update(raw)
          .digest("hex");
        if (
          !parts.some(
            (x) =>
              x.startsWith("v1=") &&
              equal(x.slice(x.indexOf(":") + 1), signature),
          )
        )
          throw new UnauthorizedException();
      } else {
        if (
          !this.env.PAYSTACK_SECRET_KEY ||
          !equal(
            h("x-paystack-signature"),
            createHmac("sha512", this.env.PAYSTACK_SECRET_KEY)
              .update(raw)
              .digest("hex"),
          )
        )
          throw new UnauthorizedException();
      }
    } else {
      const t = h("webhook-timestamp"),
        id = h("webhook-id");
      if (
        !this.env.WHOP_WEBHOOK_SECRET ||
        !id ||
        !/^\d+$/.test(t) ||
        Math.abs(Date.now() / 1000 - Number(t)) > 300
      )
        throw new UnauthorizedException();
      const signature = createHmac("sha256", this.env.WHOP_WEBHOOK_SECRET)
        .update(id + "." + t + ".")
        .update(raw)
        .digest("base64");
      if (
        !h("webhook-signature")
          .split(" ")
          .some((x) => equal(x, "v1," + signature))
      )
        throw new UnauthorizedException();
    }
    let event: {
      id?: string;
      type?: string;
      event?: string;
      data: {
        id: string | number;
        reference?: string;
        payment_id?: string;
        payment?: { id: string };
        transaction?: { id?: string | number; reference?: string };
        transaction_reference?: string;
        category?: string;
        due_at?: string;
      };
    };
    try {
      event = z
        .object({
          id: z.string().optional(),
          type: z.string().optional(),
          event: z.string().optional(),
          data: z.object({
            id: z.union([z.string(), z.number()]),
            reference: z.string().optional(),
            payment_id: z.string().optional(),
            payment: z.object({ id: z.string() }).optional(),
            transaction: z
              .object({
                id: z.union([z.string(), z.number()]).optional(),
                reference: z.string().optional(),
              })
              .optional(),
            transaction_reference: z.string().optional(),
            category: z.string().max(60).optional(),
            due_at: z.string().max(40).optional(),
          }),
        })
        .parse(JSON.parse(raw.toString("utf8")));
    } catch {
      throw new UnauthorizedException();
    }
    const type = event.event ?? event.type ?? "";
    if (provider === "paystack") {
      if (
        ![
          "charge.success",
          "charge.dispute.create",
          "refund.processed",
        ].includes(type)
      )
        return null;
      const reference =
        type === "charge.success"
          ? event.data.reference
          : (event.data.transaction?.reference ??
            event.data.transaction_reference ??
            (event.data.transaction?.id
              ? "external:" + event.data.transaction.id
              : undefined));
      if (!reference) throw new UnauthorizedException();
      const dueAt =
        event.data.due_at && !Number.isNaN(Date.parse(event.data.due_at))
          ? new Date(event.data.due_at).toISOString()
          : undefined;
      return {
        id: type + ":" + event.data.id,
        type,
        reference,
        ...(type === "charge.dispute.create"
          ? {
              detail: {
                disputeId: String(event.data.id),
                category: event.data.category,
                dueAt,
              },
            }
          : {}),
      };
    }
    if (
      !["payment.succeeded", "refund.created", "dispute.created"].includes(type)
    )
      return null;
    const reference =
      type === "payment.succeeded"
        ? String(event.data.id)
        : (event.data.payment_id ?? event.data.payment?.id);
    if (!reference) throw new UnauthorizedException();
    return {
      id: h("webhook-id"),
      type,
      reference,
      ...(type === "dispute.created"
        ? { detail: { disputeId: String(event.data.id) } }
        : {}),
    };
  }
}

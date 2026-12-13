import test from "node:test";
import assert from "node:assert/strict";
import { HttpPaymentGateway } from "../dist/integrations/payments/payment.gateway.js";

test("Whop refunds send naira, find the refund by metadata, and check its status", async () => {
  const gateway = new HttpPaymentGateway({ WHOP_API_KEY: "whop-test-key", WHOP_MODE: "sandbox" });
  const calls = [];
  const original = globalThis.fetch;
  let listed = true;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, method: options.method, body: options.body ? JSON.parse(options.body) : null, key: options.headers["Idempotency-Key"] });
    const path = new URL(url).pathname + new URL(url).search;
    const json = (value) => new Response(JSON.stringify(value), { status: 200 });
    if (path === "/api/v1/payments/pay_abc123/refund") return json({ id: "pay_abc123", status: "paid", substatus: "refunded" });
    if (path === "/api/v1/refunds?payment_id=pay_abc123")
      return json({ data: listed ? [{ id: "rf_other", status: "succeeded", metadata: { refund_id: "someone-else" } }, { id: "rf_mine", status: "pending", metadata: { refund_id: "11111111-1111-4111-8111-111111111111" } }] : [] });
    if (path === "/api/v1/refunds/rf_mine") return json({ id: "rf_mine", status: "succeeded", metadata: {} });
    if (path === "/api/v1/payments/pay_abc123") return json({ substatus: "refunded", refunded_amount: { amount: "125.50" } });
    return new Response("not found", { status: 404 });
  };
  try {
    const sent = await gateway.refund("whop", { reference: "pay_abc123", amount: 12550, refundId: "11111111-1111-4111-8111-111111111111" });
    assert.deepEqual(sent, { id: "rf_mine", status: "pending" });
    assert.equal(calls[0].url, "https://sandbox-api.whop.com/api/v1/payments/pay_abc123/refund");
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].body.partial_amount, 125.5, "Whop takes naira, not kobo");
    assert.equal(calls[0].key, "11111111-1111-4111-8111-111111111111");
    assert.deepEqual(await gateway.refundStatus("whop", "rf_mine"), { id: "rf_mine", status: "processed" });

    listed = false;
    const fallback = await gateway.refund("whop", { reference: "pay_abc123", amount: 12550, refundId: "11111111-1111-4111-8111-111111111111" });
    assert.deepEqual(fallback, { id: "pay_abc123", status: "pending" });
    assert.deepEqual(await gateway.refundStatus("whop", "pay_abc123"), { id: "pay_abc123", status: "processed" });

    await assert.rejects(gateway.refund("whop", { reference: "not-a-whop-id", amount: 100, refundId: "x" }));
  } finally {
    globalThis.fetch = original;
  }
});

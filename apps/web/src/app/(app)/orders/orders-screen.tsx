"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isApiError, paymentsApi, walletApi, type PharmacyOrder } from "@health-aid/types";
import { Alert, cn, EmptyState, Spinner } from "@health-aid/ui";
import { CheckIcon, ChevronRight, MapPinIcon, PackageIcon, TruckIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Screen, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { moneyLabel } from "@/features/providers/format";
import { allOrders, canCancel, canPay, displayState, orderState, pharmacy, pharmacyErrorMessage } from "@/features/pharmacy/pharmacy";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";
import { checkoutProvider } from "@/features/payments/provider";

type Detail = Awaited<ReturnType<typeof pharmacy.read>>;
type PayWith = "paystack" | "wallet";
const payments = paymentsApi(apiClient);
const wallet = walletApi(apiClient);
const stamp = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
// Stored with the cancellation for the pharmacy: shows the patient cancelled in the app.
const evidenceReference = "patient-app";

function OrderDetail({ order, onChanged }: { order: PharmacyOrder; onChanged: (order: PharmacyOrder) => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payWith, setPayWith] = useState<PayWith>("paystack");
  const [balance, setBalance] = useState<number | null>(null);
  // One key per payment attempt, kept across retries so a repeated tap never pays twice.
  const [payKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const payable = canPay(order);

  useEffect(() => {
    let live = true;
    pharmacy.read(order.id).then(
      (next) => { if (live) setDetail(next); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, [order.id, order.version]);

  useEffect(() => {
    if (!payable) return;
    let live = true;
    wallet.history(0).then(
      (history) => { if (live) setBalance(history.frozen ? 0 : history.balanceMinor); },
      () => { if (live) setBalance(0); },
    );
    return () => { live = false; };
  }, [payable]);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      if (payWith === "wallet") {
        await wallet.purchase({ requestKey: payKey, pharmacyOrderId: order.id });
        onChanged(await pharmacy.read(order.id));
        setBusy(false);
        return;
      }
      const payment = await payments.checkout({ pharmacyOrderId: order.id, provider: await checkoutProvider(), idempotencyKey: payKey });
      if (!payment.checkout_url) throw new Error("No payment page");
      window.location.assign(payment.checkout_url);
    } catch (caught) {
      setError(
        payWith === "wallet" && isApiError(caught) && caught.code === "CONFLICT"
          ? "Your wallet couldn't pay for this order. Check your balance, or pay by card or transfer."
          : pharmacyErrorMessage(caught),
      );
      setBusy(false);
    }
  }

  async function cancel() {
    if (!window.confirm("Cancel this order? The medicines go back on the shelf.")) return;
    setBusy(true);
    setError(null);
    try {
      onChanged(await pharmacy.cancel(order.id, { version: order.version, evidenceReference }));
    } catch (caught) {
      setError(pharmacyErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (!detail) return error ? <Alert tone="danger" className="mt-3">{error}</Alert> : <div className="py-4"><Spinner size="sm" label="Loading order" /></div>;

  const walletShort = balance !== null && balance < order.total_minor;
  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-text-muted">{displayState(order).detail}</p>
      <ul className="divide-y divide-border rounded-2xl bg-surface-muted px-3">
        {detail.items.map((item) => (
          <li key={item.product_id} className="flex justify-between gap-3 py-2.5 text-sm">
            <span>{item.name} <span className="text-text-muted">{item.strength} × {item.quantity}</span></span>
            <span className="shrink-0">{moneyLabel(item.price_minor * item.quantity)}</span>
          </li>
        ))}
        <li className="flex justify-between py-2.5 text-sm font-semibold text-brand-900"><span>Total</span><span>{moneyLabel(order.total_minor)}</span></li>
      </ul>

      <p className="flex items-center gap-2 text-sm text-text-muted">
        {order.mode === "delivery" ? <TruckIcon className="size-4" /> : <MapPinIcon className="size-4" />}
        {order.mode === "delivery" ? "Delivery" : "Pick up at the pharmacy"}
        {order.tracking_reference && order.state === "dispatched" ? ` · Tracking ${order.tracking_reference}` : ""}
      </p>

      {detail.events.length > 0 && (
        <ol className="space-y-1.5 border-l border-border pl-4">
          {detail.events.map((event, index) => (
            <li key={`${event.state}-${index}`} className="relative text-xs text-text-muted">
              <span className="absolute -left-[21px] top-1 size-2 rounded-full bg-brand-400" />
              <span className="font-medium text-text">{orderState[event.state as PharmacyOrder["state"]]?.label ?? event.state}</span> · {stamp.format(new Date(event.created_at))}
            </li>
          ))}
        </ol>
      )}

      {error && <Alert tone="danger">{error}</Alert>}

      {payable && (
        <div className="space-y-3 rounded-2xl bg-brand-50 p-4">
          <p className="text-sm font-medium text-brand-900">Pay {moneyLabel(order.total_minor)}</p>
          <ChoiceChips
            name={`pay-${order.id}`}
            value={payWith}
            onChange={setPayWith}
            options={[
              { value: "paystack", label: "Card, transfer or USSD" },
              { value: "wallet", label: balance === null ? "Wallet" : `Wallet (${moneyLabel(balance)})` },
            ]}
          />
          {payWith === "wallet" && walletShort && <p className="text-xs text-amber-800">Your wallet balance is too low for this order. <Link href="/wallet" className="underline">Top up</Link> or pay another way.</p>}
          <button type="button" disabled={busy || (payWith === "wallet" && walletShort)} onClick={() => void pay()} className={`${smallPrimary} w-full`}>
            {busy ? "Working…" : payWith === "wallet" ? "Pay from wallet" : "Continue to payment"}
          </button>
        </div>
      )}
      {order.state === "verified" && !order.paid_at && !payable && (
        <p className="text-sm text-amber-800">This order wasn&apos;t paid within 24 hours, so it can no longer be paid for. Please place a new order.</p>
      )}
      {canCancel(order) && (
        <button type="button" disabled={busy} onClick={() => void cancel()} className="text-sm font-medium text-red-700 hover:underline disabled:opacity-50">Cancel order</button>
      )}
    </div>
  );
}

export function OrdersScreen({ openId }: { openId?: string }) {
  const [orders, setOrders] = useState<PharmacyOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(openId ?? null);

  useEffect(() => {
    let live = true;
    allOrders().then(
      (next) => { if (live) setOrders(next); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, []);

  function changed(order: PharmacyOrder) {
    setOrders((current) => current?.map((item) => (item.id === order.id ? { ...item, ...order } : item)) ?? null);
  }

  return (
    <Screen>
      <ScreenHeader title="Orders" backHref="/settings" actions={<Link href="/pharmacy" className="text-sm font-medium text-brand-700 hover:underline">Pharmacy</Link>} />
      <Body>
        {openId && orders?.some((order) => order.id === openId && order.state === "submitted") && (
          <Alert tone="success" title="Order sent">A pharmacist will check your order. We&apos;ll notify you when it&apos;s ready to pay.</Alert>
        )}
        {error ? (
          <Alert tone="danger" title="Couldn't load your orders">{error}</Alert>
        ) : orders === null ? (
          <div className="grid place-items-center py-16"><Spinner label="Loading your orders" /></div>
        ) : orders.length === 0 ? (
          <EmptyState title="No orders yet" description="Medicines you order from partner pharmacies will appear here." action={<Link href="/pharmacy" className={secondaryButton}>Browse the pharmacy</Link>} />
        ) : (
          <ul className="space-y-3">
            {orders.map((order) => {
              const state = displayState(order);
              const expanded = open === order.id;
              return (
                <li key={order.id} className="rounded-3xl bg-surface p-4 ring-1 ring-border">
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : order.id)} className="flex w-full items-center gap-3 text-left">
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", order.state === "completed" ? "bg-success-50 text-success-700" : "bg-brand-50 text-brand-700")}>
                      {order.state === "completed" ? <CheckIcon className="size-5" /> : <PackageIcon className="size-5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-brand-900">Pharmacy order · {moneyLabel(order.total_minor)}</span>
                      <span className="block text-xs text-text-muted">{stamp.format(new Date(order.created_at))}</span>
                    </span>
                    <Badge tone={state.tone}>{state.label}</Badge>
                    <ChevronRight className={cn("size-4 shrink-0 text-text-muted transition", expanded && "rotate-90")} />
                  </button>
                  {expanded && <OrderDetail order={order} onChanged={changed} />}
                </li>
              );
            })}
          </ul>
        )}
      </Body>
    </Screen>
  );
}

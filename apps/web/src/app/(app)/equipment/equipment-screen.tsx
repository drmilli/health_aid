"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  equipmentApi,
  isApiError,
  paymentsApi,
  walletApi,
  type EquipmentCategory,
  type EquipmentOrderSummary,
  type EquipmentProduct,
} from "@health-aid/types";
import { Alert, cn, Spinner } from "@health-aid/ui";
import { MinusIcon, PlusIcon, SearchIcon, ShieldCheck, XIcon } from "@/components/app/icons";
import { Field, inputClass } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { moneyLabel } from "@/features/providers/format";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";
import { checkoutProvider } from "@/features/payments/provider";

const equipment = equipmentApi(apiClient);
const payments = paymentsApi(apiClient);
const wallet = walletApi(apiClient);

export const categories: { value: EquipmentCategory; label: string; emoji: string; tint: string; examples: string }[] = [
  { value: "mobility", label: "Mobility", emoji: "🦽", tint: "bg-accent-300/60", examples: "Wheelchairs, walkers, crutches" },
  { value: "monitoring", label: "Monitors", emoji: "🩺", tint: "bg-peach-200/70", examples: "Blood pressure, glucose, oximeters" },
  { value: "respiratory", label: "Breathing", emoji: "🫁", tint: "bg-sky-100", examples: "Oxygen concentrators, nebulisers" },
  { value: "beds_furniture", label: "Beds & home care", emoji: "🛏️", tint: "bg-olive-200/70", examples: "Hospital beds, mattresses, commodes" },
  { value: "consumables", label: "Consumables", emoji: "🩹", tint: "bg-coral-100", examples: "Gloves, syringes, dressings, test strips" },
  { value: "hygiene_supplies", label: "Hygiene supplies", emoji: "🧴", tint: "bg-brand-100", examples: "Disinfectants, sanitisers, masks" },
  { value: "mother_baby", label: "Mother & baby", emoji: "🍼", tint: "bg-sun-100", examples: "Breast pumps, baby scales" },
  { value: "other", label: "Other", emoji: "📦", tint: "bg-cream ring-1 ring-border", examples: "Everything else" },
];
const categoryOf = (value: EquipmentCategory) => categories.find((item) => item.value === value) ?? categories[categories.length - 1]!;

const stateLabel: Record<EquipmentOrderSummary["state"], { label: string; tone: string }> = {
  submitted: { label: "Awaiting payment", tone: "bg-peach-200 text-sun-800" },
  paid: { label: "Paid · preparing", tone: "bg-accent-300 text-brand-950" },
  dispatched: { label: "On the way", tone: "bg-sky-100 text-sky-800" },
  delivered: { label: "Delivered", tone: "bg-brand-100 text-brand-900" },
  installed: { label: "Installed", tone: "bg-brand-100 text-brand-900" },
  return_requested: { label: "Return requested", tone: "bg-olive-200 text-brand-950" },
  returned: { label: "Returned", tone: "bg-surface-muted text-text-muted" },
  cancelled: { label: "Cancelled", tone: "bg-surface-muted text-text-muted" },
};

function errorText(error: unknown) {
  if (isApiError(error) && error.code === "CONFLICT") return "That didn't go through. The item may be out of stock, or the order changed. Refresh and try again.";
  if (isApiError(error) && error.code === "FORBIDDEN") return "Finish setting up your profile before ordering.";
  return apiErrorMessage(error);
}

/* ------------------------------------------------------------ order sheet */

function OrderSheet({ product, onClose, onOrdered, onSaved }: { product: EquipmentProduct; onClose: () => void; onOrdered: () => void; onSaved: () => void }) {
  const canRent = product.rental_daily_minor > 0;
  const [mode, setMode] = useState<"purchase" | "rental">("purchase");
  const [quantity, setQuantity] = useState(1);
  const [days, setDays] = useState(7);
  const [address, setAddress] = useState("");
  const [install, setInstall] = useState(false);
  const [payWith, setPayWith] = useState<"wallet" | "card">("wallet");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestKey] = useState(() => crypto.randomUUID());
  const [payKey] = useState(() => crypto.randomUUID());
  const category = categoryOf(product.category);

  const deposit = mode === "rental" ? product.deposit_minor * quantity : 0;
  const subtotal = (mode === "rental" ? product.rental_daily_minor * days : product.price_minor) * quantity;
  const total = subtotal + deposit;
  const maxQty = Math.max(1, Math.min(product.stock, 20));
  const valid = address.trim().length >= 5 && quantity >= 1 && quantity <= product.stock && (mode === "purchase" || (days >= 1 && days <= 365));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const order = await equipment.order({
        productId: product.id,
        requestKey,
        quantity,
        mode,
        rentalDays: mode === "rental" ? days : undefined,
        address: address.trim(),
        installationRequested: install,
      });
      if (payWith === "wallet") {
        try {
          await wallet.purchase({ requestKey: payKey, equipmentOrderId: order.id });
          onOrdered();
          return;
        } catch (caught) {
          if (isApiError(caught) && caught.code === "CONFLICT") {
            setError("Your order is saved, but your wallet couldn't cover it. Choose “Card or transfer”, or top up your wallet and pay from “Your orders”.");
            onSaved();
            setBusy(false);
            return;
          }
          throw caught;
        }
      }
      const payment = await payments.checkout({ equipmentOrderId: order.id, provider: await checkoutProvider(), idempotencyKey: payKey });
      if (!payment.checkout_url) throw new Error("No payment page");
      window.location.assign(payment.checkout_url);
    } catch (caught) {
      setError(errorText(caught));
      setBusy(false);
    }
  }

  const specs = Object.entries(product.specifications ?? {}).slice(0, 8);

  return (
    <div role="dialog" aria-modal="true" aria-label={product.name} className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center sm:p-4" onClick={onClose}>
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-surface p-5 sm:rounded-[32px] sm:p-6" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start gap-3">
          <span aria-hidden className={cn("grid size-14 shrink-0 place-items-center rounded-2xl text-3xl", category.tint)}>{category.emoji}</span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-text-muted">{category.label}</p>
            <h2 className="text-lg font-semibold leading-snug text-text">{product.name}</h2>
            <p className="text-xs text-text-muted">Sold by {product.vendor_name}{product.vendor_city ? ` · ${product.vendor_city}` : ""}</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-muted"><XIcon className="size-4" /></button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 text-[11.5px] font-medium">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-1 text-brand-900"><ShieldCheck className="size-3.5" />Verified supplier</span>
          {product.warranty_months > 0 && <span className="rounded-full bg-accent-300/60 px-2.5 py-1 text-brand-950">{product.warranty_months}-month warranty</span>}
          {product.installation_available && <span className="rounded-full bg-peach-200 px-2.5 py-1 text-sun-800">Installation available</span>}
          <span className="rounded-full bg-surface-muted px-2.5 py-1 text-text-muted ring-1 ring-border">{product.stock} in stock</span>
        </div>

        {specs.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {specs.map(([key, value]) => (
              <div key={key} className="rounded-2xl bg-surface-muted p-2.5 ring-1 ring-border/60">
                <dt className="text-text-muted">{key}</dt>
                <dd className="mt-0.5 font-medium text-text">{String(value)}</dd>
              </div>
            ))}
          </dl>
        )}

        <details className="mt-3 rounded-2xl bg-surface-muted px-4 py-3 text-sm ring-1 ring-border/60">
          <summary className="cursor-pointer font-medium text-text">How to use, and returns</summary>
          <p className="mt-2 whitespace-pre-line text-text-muted">{product.usage_guide}</p>
          <p className="mt-2 whitespace-pre-line text-text-muted"><span className="font-medium text-text">Returns: </span>{product.returns_policy}</p>
        </details>

        {canRent && (
          <div role="radiogroup" aria-label="Buy or rent" className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-surface-muted p-1 ring-1 ring-border">
            {(["purchase", "rental"] as const).map((value) => (
              <button key={value} type="button" role="radio" aria-checked={mode === value} onClick={() => setMode(value)}
                className={cn("rounded-full py-2 text-sm font-semibold transition", mode === value ? "bg-brand-950 text-white" : "text-text-muted hover:text-text")}>
                {value === "purchase" ? `Buy · ${moneyLabel(product.price_minor)}` : `Rent · ${moneyLabel(product.rental_daily_minor)}/day`}
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-medium text-text-muted">Quantity</p>
            <div className="mt-1 flex h-11 items-center justify-between rounded-2xl bg-surface-muted px-1.5 ring-1 ring-border">
              <button type="button" aria-label="Fewer" disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)} className="grid size-8 place-items-center rounded-xl bg-white disabled:opacity-40"><MinusIcon className="size-4" /></button>
              <span className="font-semibold tabular-nums">{quantity}</span>
              <button type="button" aria-label="More" disabled={quantity >= maxQty} onClick={() => setQuantity((q) => q + 1)} className="grid size-8 place-items-center rounded-xl bg-white disabled:opacity-40"><PlusIcon className="size-4" /></button>
            </div>
          </div>
          {mode === "rental" && (
            <label className="text-xs font-medium text-text-muted">Days
              <input type="number" min={1} max={365} value={days} onChange={(event) => setDays(Math.max(1, Math.min(365, Number(event.target.value) || 1)))} className={`${inputClass} mt-1`} />
            </label>
          )}
        </div>

        <div className="mt-3">
          <Field label="Delivery address" hint="Street, area and city, so the supplier can find you.">
            <textarea value={address} onChange={(event) => setAddress(event.target.value)} rows={2} maxLength={1000} className={`${inputClass} h-auto py-2.5`} autoComplete="street-address" />
          </Field>
        </div>
        {product.installation_available && (
          <label className="mt-3 flex items-center gap-2.5 text-sm"><input type="checkbox" checked={install} onChange={(event) => setInstall(event.target.checked)} className="size-4 accent-brand-600" />Install it for me</label>
        )}

        <dl className="mt-4 space-y-1.5 rounded-2xl bg-brand-950 p-4 text-sm text-white">
          <div className="flex justify-between"><dt className="text-white/70">{mode === "rental" ? `${moneyLabel(product.rental_daily_minor)} × ${days} days × ${quantity}` : `${moneyLabel(product.price_minor)} × ${quantity}`}</dt><dd className="tabular-nums">{moneyLabel(subtotal)}</dd></div>
          {deposit > 0 && <div className="flex justify-between"><dt className="text-white/70">Refundable deposit</dt><dd className="tabular-nums">{moneyLabel(deposit)}</dd></div>}
          <div className="flex justify-between border-t border-white/15 pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums text-accent-300">{moneyLabel(total)}</dd></div>
        </dl>

        <div role="radiogroup" aria-label="Pay with" className="mt-4 grid grid-cols-2 gap-2">
          {(["wallet", "card"] as const).map((value) => (
            <button key={value} type="button" role="radio" aria-checked={payWith === value} onClick={() => setPayWith(value)}
              className={cn("rounded-2xl px-3 py-2.5 text-sm font-semibold ring-1 transition", payWith === value ? "bg-accent-400 text-brand-950 ring-accent-400" : "bg-surface text-text ring-border hover:ring-brand-300")}>
              {value === "wallet" ? "Pay from wallet" : "Card or transfer"}
            </button>
          ))}
        </div>

        {error && <div className="mt-3"><Alert tone="danger">{error}</Alert></div>}
        <button type="button" disabled={!valid || busy} onClick={() => void submit()} className="mt-4 w-full rounded-full bg-brand-950 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-900 disabled:opacity-50">
          {busy ? "Placing order…" : `${mode === "rental" ? "Rent" : "Buy"} for ${moneyLabel(total)}`}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ orders */

function MyOrders({ orders, onChanged }: { orders: EquipmentOrderSummary[]; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!orders.length) return null;

  async function act(order: EquipmentOrderSummary, action: "cancel" | "request_return" | "pay") {
    setBusy(order.id);
    setError(null);
    try {
      if (action === "pay") {
        const payment = await payments.checkout({ equipmentOrderId: order.id, provider: await checkoutProvider(), idempotencyKey: crypto.randomUUID() });
        if (payment.checkout_url) window.location.assign(payment.checkout_url);
        return;
      }
      await equipment.transition(order.id, { version: order.version, action, evidenceReference: action === "cancel" ? "patient-cancelled" : "patient-return-request" });
      onChanged();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="equipment-orders" className="space-y-3">
      <h2 id="equipment-orders" className="font-display text-2xl font-semibold text-text">Your orders</h2>
      {error && <Alert tone="danger">{error}</Alert>}
      <ul className="space-y-2">
        {orders.map((order) => {
          const state = stateLabel[order.state];
          return (
            <li key={order.id} className="rounded-3xl bg-surface p-4 ring-1 ring-border">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-text">{order.product_name ?? "Equipment order"}</p>
                  <p className="text-xs text-text-muted">
                    {order.quantity} × {order.mode === "rental" ? `rental, ${order.rental_days} days` : "bought"} · {moneyLabel(order.total_minor)}
                  </p>
                </div>
                <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold", state.tone)}>{state.label}</span>
              </div>
              {(order.state === "submitted" || (order.mode === "rental" && ["delivered", "installed"].includes(order.state))) && (
                <div className="mt-3 flex gap-2">
                  {order.state === "submitted" && (
                    <>
                      <button type="button" disabled={busy === order.id} onClick={() => void act(order, "pay")} className="rounded-full bg-accent-400 px-4 py-2 text-xs font-semibold text-brand-950 disabled:opacity-50">Pay now</button>
                      <button type="button" disabled={busy === order.id} onClick={() => void act(order, "cancel")} className="rounded-full px-4 py-2 text-xs font-semibold text-danger-600 ring-1 ring-border disabled:opacity-50">Cancel</button>
                    </>
                  )}
                  {order.mode === "rental" && ["delivered", "installed"].includes(order.state) && (
                    <button type="button" disabled={busy === order.id} onClick={() => void act(order, "request_return")} className="rounded-full bg-olive-200 px-4 py-2 text-xs font-semibold text-brand-950 disabled:opacity-50">Arrange return</button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------ screen */

type Load = { status: "loading" } | { status: "error" } | { status: "ready"; products: EquipmentProduct[] };

export function EquipmentScreen() {
  const { session } = useSession();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [orders, setOrders] = useState<EquipmentOrderSummary[]>([]);
  const [category, setCategory] = useState<EquipmentCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<EquipmentProduct | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshOrders = useCallback(() => {
    equipment.orders().then((page) => setOrders(page.items)).catch(() => setOrders([]));
  }, []);

  useEffect(() => {
    let active = true;
    equipment
      .catalogue()
      .then((page) => active && setLoad({ status: "ready", products: page.items }))
      .catch(() => active && setLoad({ status: "error" }));
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (session.status === "authenticated") refreshOrders();
  }, [session.status, refreshOrders]);

  const products = useMemo(() => (load.status === "ready" ? load.products : []), [load]);
  const counts = useMemo(() => {
    const map = new Map<EquipmentCategory, number>();
    for (const item of products) map.set(item.category, (map.get(item.category) ?? 0) + 1);
    return map;
  }, [products]);
  const visible = products.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    const q = query.trim().toLowerCase();
    return !q || [item.name, item.vendor_name, categoryOf(item.category).label].some((text) => text.toLowerCase().includes(q));
  });

  return (
    <div className="mx-auto w-full max-w-6xl pb-10 lg:px-10 lg:pt-10">
      <ScreenHeader title="Medical equipment" backHref="/dashboard" />
      <div className="space-y-6 px-4 lg:px-0">
        <section className="relative overflow-hidden rounded-[32px] bg-brand-950 p-5 text-white sm:p-7">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-peach-200/25 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 left-10 size-56 rounded-full bg-accent-400/20 blur-3xl" />
          <p className="relative font-mono text-[11px] uppercase tracking-[0.14em] text-accent-300">Equipment & consumables hub</p>
          <h2 className="relative mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">Buy or rent what you need for care at home</h2>
          <p className="relative mt-2 max-w-xl text-sm text-white/75">From verified suppliers, with warranties, delivery and installation. Rent bigger items like beds and oxygen machines by the day.</p>
          <label className="relative mt-5 flex h-12 items-center gap-3 rounded-full bg-white px-5 text-text">
            <SearchIcon className="size-5 text-text-muted" />
            <span className="sr-only">Search equipment</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Wheelchair, BP monitor, gloves…" className="h-full w-full bg-transparent text-[15px] outline-none placeholder:text-text-muted" />
          </label>
        </section>

        {notice && <Alert tone="success" title="Order placed">{notice}</Alert>}

        <section aria-label="Categories">
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {categories.map((item) => {
              const selected = category === item.value;
              return (
                <li key={item.value}>
                  <button type="button" aria-pressed={selected} onClick={() => setCategory(selected ? "all" : item.value)}
                    className={cn("flex h-full w-full flex-col items-start gap-2 rounded-3xl p-3 text-left transition hover:-translate-y-0.5", item.tint, selected && "ring-2 ring-brand-950")}>
                    <span className="flex w-full items-center justify-between">
                      <span aria-hidden className="grid size-10 place-items-center rounded-2xl bg-white text-xl shadow-sm">{item.emoji}</span>
                      {(counts.get(item.value) ?? 0) > 0 && <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-text">{counts.get(item.value)}</span>}
                    </span>
                    <span className="text-[14px] font-semibold text-text">{item.label}</span>
                    <span className="text-[12px] leading-snug text-text-muted">{item.examples}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="equipment-products" className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <h2 id="equipment-products" className="font-display text-2xl font-semibold text-text">
              {category === "all" ? "All products" : categoryOf(category).label}
            </h2>
            {category !== "all" && <button type="button" onClick={() => setCategory("all")} className="text-sm font-medium text-brand-700 hover:underline">Show all</button>}
          </div>
          {load.status === "loading" ? (
            <div className="grid place-items-center py-12"><Spinner /></div>
          ) : load.status === "error" ? (
            <Alert tone="danger">We couldn&apos;t load the catalogue. Check your connection and try again.</Alert>
          ) : visible.length === 0 ? (
            <div className="rounded-[28px] bg-surface p-6 text-center ring-1 ring-border">
              <p aria-hidden className="text-4xl">🛒</p>
              <p className="mt-2 font-semibold text-text">{products.length ? "Nothing matches that yet" : "Verified suppliers are joining soon"}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-text-muted">
                {products.length ? "Try another word or category." : "We list equipment only after we've checked the supplier and the product. Tell us what you need and we'll help you find it."}
              </p>
              <Link href="/support" className="mt-4 inline-flex rounded-full bg-brand-950 px-5 py-2.5 text-sm font-semibold text-white">Tell us what you need</Link>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {visible.map((product) => {
                const cat = categoryOf(product.category);
                return (
                  <li key={product.id}>
                    <button type="button" onClick={() => setOpen(product)} className="flex h-full w-full flex-col overflow-hidden rounded-3xl bg-surface text-left ring-1 ring-border transition hover:-translate-y-0.5 hover:ring-brand-300">
                      <span aria-hidden className={cn("grid aspect-[4/3] w-full place-items-center text-5xl", cat.tint)}>{cat.emoji}</span>
                      <span className="flex flex-1 flex-col p-3">
                        <span className="line-clamp-2 text-[14px] font-semibold leading-snug text-text">{product.name}</span>
                        <span className="mt-0.5 truncate text-xs text-text-muted">{product.vendor_name}</span>
                        <span className="mt-auto pt-2">
                          <span className="block font-semibold tabular-nums text-text">{moneyLabel(product.price_minor)}</span>
                          {product.rental_daily_minor > 0 && <span className="block text-xs text-brand-700">or rent {moneyLabel(product.rental_daily_minor)}/day</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <MyOrders orders={orders} onChanged={refreshOrders} />
      </div>
      {open && (
        <OrderSheet
          product={open}
          onClose={() => setOpen(null)}
          onOrdered={() => {
            setOpen(null);
            setNotice("We've sent your order to the supplier. You'll see updates under “Your orders”.");
            refreshOrders();
          }}
          onSaved={refreshOrders}
        />
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, EmptyState } from "@health-aid/ui";
import { AlertIcon, LockIcon, MinusIcon, PlusIcon, TrashIcon } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, PriceRows, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { productById } from "@/features/commerce/catalog";
import { cartTotals, linePrice } from "@/features/commerce/pricing";
import { allergyMatches } from "@/features/commerce/safety";
import { useStore } from "@/features/commerce/store-provider";
import { ProductArt } from "@/features/commerce/visuals";
import { feeLabel } from "@/features/providers/format";
import { prescriptions } from "@/features/records/sample";

type Pay = "card" | "transfer" | "mobile_money" | "wallet";

export function CartScreen() {
  const router = useRouter();
  const { cart, setQty, clearCart, placeOrder } = useStore();
  const { session } = useSession();
  const profile = session.status === "authenticated" ? session.user.profile : null;
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">("delivery");
  const [address, setAddress] = useState(profile?.city ? `${profile.city}` : "");
  const [rxSource, setRxSource] = useState<string>("");
  const [installation, setInstallation] = useState(false);
  const [pay, setPay] = useState<Pay>("card");

  const items = cart.map((line) => ({ line, product: productById(line.productId)! })).filter((item) => item.product);
  const needsRx = items.some((item) => item.product.prescriptionOnly);
  const needsInstall = items.some((item) => item.product.installation);
  const coldChain = items.some((item) => item.product.coldChain);
  const warnings = items.flatMap((item) => allergyMatches(item.product.name, profile?.allergies ?? []).map((allergy) => `${item.product.name} (${allergy})`));
  const totals = cartTotals(cart, fulfilment);
  const ready = items.length > 0 && (!needsRx || rxSource) && (fulfilment === "pickup" || address.trim().length > 3);

  function checkout() {
    const order = placeOrder({ lines: cart, fulfilment, status: needsRx ? "pharmacist_review" : "processing", totalKobo: totals.total });
    clearCart();
    router.push(`/orders/${order.id}?placed=1`);
  }

  const action = (
    <button type="button" onClick={checkout} disabled={!ready} className={primaryButton}>
      {needsRx && !rxSource ? "Add a prescription to continue" : `Place order · ${feeLabel(totals.total)}`}
    </button>
  );

  if (!items.length) {
    return (
      <Screen>
        <ScreenHeader title="Cart" backHref="/pharmacy" />
        <Body>
          <EmptyState title="Your cart is empty" description="Browse medicines, equipment and supplies from verified sellers." action={<div className="flex gap-4 text-sm font-medium text-brand-600"><Link href="/pharmacy">Pharmacy</Link><Link href="/shop">Equipment shop</Link></div>} />
        </Body>
      </Screen>
    );
  }

  return (
    <Screen wide className="pb-36">
      <ScreenHeader title="Cart & checkout" backHref="/pharmacy" />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-4">
          <Panel title={`Items (${items.length})`}>
            <ul className="divide-y divide-border">
              {items.map(({ line, product }) => (
                <li key={product.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <ProductArt category={product.category} className="size-16 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brand-900">{product.name}</p>
                    <p className="text-xs text-text-muted">{line.rental ? "Monthly rental" : product.pack}{product.prescriptionOnly ? " · Rx only" : ""}</p>
                    <p className="mt-1 text-sm font-medium text-brand-700">{feeLabel(linePrice(line))}</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-full bg-surface-muted p-1">
                    <button type="button" aria-label={line.qty === 1 ? `Remove ${product.name}` : `Decrease ${product.name}`} onClick={() => setQty(product.id, line.qty - 1)} className="grid size-8 place-items-center rounded-full bg-surface shadow-sm">
                      {line.qty === 1 ? <TrashIcon className="size-4" /> : <MinusIcon className="size-4" />}
                    </button>
                    <span className="w-6 text-center text-sm font-semibold" aria-live="polite">{line.qty}</span>
                    <button type="button" aria-label={`Increase ${product.name}`} onClick={() => setQty(product.id, line.qty + 1)} className="grid size-8 place-items-center rounded-full bg-surface shadow-sm"><PlusIcon className="size-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          {warnings.length > 0 && (
            <div role="alert" className="flex gap-3 rounded-3xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">
              <AlertIcon className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">Check with the pharmacist</p>
                <p>These items may relate to allergies in your profile: {warnings.join("; ")}. The pharmacist reviews this before dispatch.</p>
              </div>
            </div>
          )}

          {needsRx && (
            <Panel title="Prescription required">
              <p className="mb-3 text-sm text-text-muted">A licensed pharmacist verifies it before your order is dispatched. They may suggest a substitute, which you approve first.</p>
              <div className="space-y-2">
                {prescriptions.filter((rx) => rx.status === "active").map((rx) => (
                  <label key={rx.id} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                    <input type="radio" name="rx" value={rx.id} checked={rxSource === rx.id} onChange={() => setRxSource(rx.id)} className="accent-brand-600" />
                    <span className="text-sm"><span className="font-medium">E-prescription from {rx.prescriber}</span><span className="block text-xs text-text-muted">Linked from your records · {rx.date}</span></span>
                  </label>
                ))}
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                  <input type="radio" name="rx" value="upload" checked={rxSource === "upload"} onChange={() => setRxSource("upload")} className="accent-brand-600" />
                  <span className="text-sm"><span className="font-medium">Upload a paper prescription</span><span className="block text-xs text-text-muted">Photo or PDF, checked by the pharmacist</span></span>
                </label>
                {rxSource === "upload" && <input type="file" accept="image/*,application/pdf" aria-label="Prescription file" className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-medium file:text-brand-700" />}
              </div>
            </Panel>
          )}

          <Panel title="Delivery">
            <ChoiceChips name="fulfilment" value={fulfilment} onChange={setFulfilment} options={[{ value: "delivery", label: "Home delivery" }, { value: "pickup", label: "Pickup at pharmacy" }]} />
            <div className="mt-4">
              {fulfilment === "delivery" ? (
                <Field label="Delivery address">
                  <input value={address} onChange={(event) => setAddress(event.target.value)} className={inputClass} placeholder="House number, street, area" />
                </Field>
              ) : (
                <p className="text-sm text-text-muted">Pick up from Demo Care Pharmacy, Surulere. We&apos;ll notify you when it&apos;s ready.</p>
              )}
            </div>
            {coldChain && <p className="mt-3 text-xs text-brand-700">Includes cold-chain items, delivered in temperature-controlled packaging.</p>}
            {needsInstall && (
              <label className="mt-4 flex items-center gap-3 text-sm">
                <input type="checkbox" checked={installation} onChange={(event) => setInstallation(event.target.checked)} className="size-4 accent-brand-600" />
                Request setup or installation on delivery
              </label>
            )}
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Payment">
            <ChoiceChips
              name="pay"
              value={pay}
              onChange={setPay}
              options={[{ value: "card", label: "Card" }, { value: "transfer", label: "Bank transfer" }, { value: "mobile_money", label: "Mobile money" }, { value: "wallet", label: "Wallet" }]}
            />
            <div className="mt-5">
              <PriceRows
                rows={[
                  { label: "Subtotal", value: feeLabel(totals.subtotal) },
                  { label: "Delivery", value: totals.delivery ? feeLabel(totals.delivery) : "Free (pickup)" },
                  { label: "Service fee", value: feeLabel(totals.service) },
                  { label: "Taxes", value: "Included where applicable" },
                ]}
                total={feeLabel(totals.total)}
              />
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-text-muted"><LockIcon className="size-3.5" />Payments are processed by a certified payment gateway.</p>
          </Panel>
          <div className="hidden lg:block">{action}</div>
          <Alert tone="warning" title="Preview">Payments and real orders aren&apos;t connected yet. Placing an order creates a sample order in this session only.</Alert>
        </aside>
      </Body>
      <StickyAction mobileOnly>{action}</StickyAction>
    </Screen>
  );
}

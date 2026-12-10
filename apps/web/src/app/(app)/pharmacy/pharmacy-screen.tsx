"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { PharmacyProduct } from "@health-aid/types";
import { Alert, cn, EmptyState, Spinner } from "@health-aid/ui";
import { AlertIcon, MinusIcon, PillIcon, PlusIcon, SearchIcon, TrashIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Field, Panel, PriceRows, Screen, inputClass, primaryButton, secondaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { moneyLabel } from "@/features/providers/format";
import { allProducts, covers, myPrescriptions, pharmacy, pharmacyErrorMessage, type PrescriptionChoice } from "@/features/pharmacy/pharmacy";
import { apiErrorMessage } from "@/lib/api-errors";

type Basket = Map<string, number>;
const rxDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

function ProductCard({ product, inBasket, onAdd, otherPharmacy }: { product: PharmacyProduct; inBasket: number; onAdd: () => void; otherPharmacy: boolean }) {
  const outOfStock = product.stock < 1;
  return (
    <li className="flex flex-col rounded-3xl bg-surface p-4 ring-1 ring-border">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><PillIcon className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-brand-900">{product.name}</p>
          <p className="text-sm text-text-muted">{product.strength}</p>
          <p className="mt-1 text-xs text-text-muted">{[product.pharmacy_name, product.pharmacy_city].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {product.prescription_required && <Badge tone="violet">Prescription needed</Badge>}
        {outOfStock ? <Badge tone="muted">Out of stock</Badge> : product.stock <= 5 && <Badge tone="warning">Only {product.stock} left</Badge>}
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <p className="font-semibold text-brand-900">{moneyLabel(product.price_minor)}</p>
        <button
          type="button"
          disabled={outOfStock || inBasket >= Math.min(product.stock, 100)}
          onClick={onAdd}
          className={cn(secondaryButton, "py-2 disabled:opacity-50")}
          title={otherPharmacy ? "Starts a new basket from this pharmacy" : undefined}
        >
          <PlusIcon className="size-4" />{inBasket ? `In basket (${inBasket})` : "Add"}
        </button>
      </div>
    </li>
  );
}

function PrescriptionPicker({ lines, value, onChange }: { lines: { sku: string; quantity: number }[]; value: PrescriptionChoice | null; onChange: (choice: PrescriptionChoice | null) => void }) {
  const [choices, setChoices] = useState<PrescriptionChoice[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    myPrescriptions().then(
      (next) => { if (live) setChoices(next); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, []);

  const usable = (choices ?? []).filter((choice) => covers(choice, lines));

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!choices) return <Spinner size="sm" label="Finding your prescriptions" />;
  if (usable.length === 0)
    return (
      <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
        None of your prescriptions covers the prescription medicines in your basket. A Health Aid clinician can prescribe after an online consultation; it then appears in your records.
      </p>
    );
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Use a prescription from your records</legend>
      {usable.map((choice) => (
        <label key={choice.artifactId} className={cn("flex cursor-pointer gap-3 rounded-2xl p-3 ring-1", value?.artifactId === choice.artifactId ? "bg-brand-50 ring-brand-300" : "ring-border")}>
          <input type="radio" name="prescription" checked={value?.artifactId === choice.artifactId} onChange={() => onChange(choice)} className="mt-1" />
          <span className="text-sm">
            <span className="block font-medium">{choice.items.map((item) => item.name).join(", ")}</span>
            <span className="block text-xs text-text-muted">{[choice.prescriber && `From ${choice.prescriber}`, choice.reviewedAt && rxDate.format(new Date(choice.reviewedAt))].filter(Boolean).join(" · ")}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function PharmacyScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<PharmacyProduct[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [basket, setBasket] = useState<Basket>(new Map());
  const [mode, setMode] = useState<"pickup" | "delivery">("pickup");
  const [address, setAddress] = useState("");
  const [prescription, setPrescription] = useState<PrescriptionChoice | null>(null);
  // One key per order attempt, kept across retries so a repeated tap never places two orders.
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    allProducts().then(
      (next) => { if (live) setProducts(next); },
      (caught) => { if (live) setLoadError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, []);

  const byId = useMemo(() => new Map((products ?? []).map((product) => [product.id, product])), [products]);
  const lines = [...basket].map(([id, quantity]) => ({ product: byId.get(id)!, quantity })).filter((line) => line.product);
  const basketPharmacy = lines[0]?.product.organization_id ?? null;
  const rxLines = lines.filter((line) => line.product.prescription_required).map((line) => ({ sku: line.product.sku, quantity: line.quantity }));
  // A prescription chosen earlier counts only while it still covers the basket.
  const rx = prescription && covers(prescription, rxLines) ? prescription : null;
  const total = lines.reduce((sum, line) => sum + line.product.price_minor * line.quantity, 0);
  const needle = query.trim().toLowerCase();
  const visible = (products ?? []).filter((product) => !needle || `${product.name} ${product.strength} ${product.pharmacy_name ?? ""}`.toLowerCase().includes(needle));
  const ready = lines.length > 0 && (mode === "pickup" || address.trim().length > 0) && (rxLines.length === 0 || rx !== null);

  function change(product: PharmacyProduct, delta: number) {
    setError(null);
    setRequestKey(crypto.randomUUID());
    setBasket((current) => {
      // A basket holds one pharmacy's products: each order goes to a single pharmacy.
      const next = new Map(basketPharmacy && basketPharmacy !== product.organization_id ? [] : current);
      const quantity = Math.max(0, Math.min((next.get(product.id) ?? 0) + delta, product.stock, 100));
      if (quantity) next.set(product.id, quantity);
      else next.delete(product.id);
      return next;
    });
  }

  function add(product: PharmacyProduct) {
    if (basketPharmacy && basketPharmacy !== product.organization_id && !window.confirm(`Your basket has items from ${lines[0]?.product.pharmacy_name ?? "another pharmacy"}. Each order comes from one pharmacy. Empty your basket and start a new one?`)) return;
    change(product, 1);
  }

  async function placeOrder() {
    if (!basketPharmacy) return;
    setBusy(true);
    setError(null);
    try {
      const order = await pharmacy.create({
        organizationId: basketPharmacy,
        requestKey,
        mode,
        address: mode === "delivery" ? address.trim() : undefined,
        items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
        prescriptionConsultationId: rxLines.length ? rx?.consultationId : undefined,
        prescriptionArtifactId: rxLines.length ? rx?.artifactId : undefined,
      });
      router.push(`/orders/${order.id}`);
    } catch (caught) {
      setError(pharmacyErrorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <Screen wide>
      <ScreenHeader title="Pharmacy" backHref="/dashboard" actions={<Link href="/orders" className="text-sm font-medium text-brand-700 hover:underline">Your orders</Link>} />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-5">
          <label className="flex h-12 items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-border focus-within:ring-2 focus-within:ring-brand-500">
            <SearchIcon className="size-5 shrink-0 text-text-muted" />
            <span className="sr-only">Search medicines</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search medicines or pharmacies" className="h-full w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-text-muted" />
          </label>
          <p className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-900">
            <AlertIcon className="mt-0.5 size-5 shrink-0" />
            A licensed pharmacist checks every order before you pay. Medicines that need a prescription can only be ordered with a prescription from your records.
          </p>

          {loadError ? (
            <Alert tone="danger" title="Couldn't load medicines">{loadError}</Alert>
          ) : products === null ? (
            <div className="grid place-items-center py-16"><Spinner label="Loading medicines" /></div>
          ) : products.length === 0 ? (
            <EmptyState title="No medicines listed yet" description="Verified partner pharmacies will list their medicines here." />
          ) : visible.length === 0 ? (
            <EmptyState title="No matches" description="Try another name, or check the spelling." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} inBasket={basket.get(product.id) ?? 0} onAdd={() => add(product)} otherPharmacy={Boolean(basketPharmacy && basketPharmacy !== product.organization_id)} />
              ))}
            </ul>
          )}
        </div>

        <aside className={cn("space-y-4 lg:sticky lg:top-6 lg:self-start", lines.length > 0 && "pb-24 lg:pb-0")}>
          <Panel title="Your basket" id="basket">
            {lines.length === 0 ? (
              <p className="text-sm text-text-muted">Add medicines to start an order.</p>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-text-muted">From {lines[0]!.product.pharmacy_name ?? "one pharmacy"}</p>
                <ul className="space-y-3">
                  {lines.map(({ product, quantity }) => (
                    <li key={product.id} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{product.name}</span>
                        <span className="block text-xs text-text-muted">{product.strength} · {moneyLabel(product.price_minor)} each</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <button type="button" aria-label={`Remove one ${product.name}`} onClick={() => change(product, -1)} className="grid size-8 place-items-center rounded-full ring-1 ring-border hover:bg-surface-muted">
                          {quantity === 1 ? <TrashIcon className="size-3.5" /> : <MinusIcon className="size-3.5" />}
                        </button>
                        <span className="w-6 text-center text-sm" aria-label={`Quantity ${quantity}`}>{quantity}</span>
                        <button type="button" aria-label={`Add one ${product.name}`} disabled={quantity >= Math.min(product.stock, 100)} onClick={() => change(product, 1)} className="grid size-8 place-items-center rounded-full ring-1 ring-border hover:bg-surface-muted disabled:opacity-40">
                          <PlusIcon className="size-3.5" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>

                <ChoiceChips name="mode" value={mode} onChange={(value) => { setMode(value); setRequestKey(crypto.randomUUID()); }} options={[{ value: "pickup", label: "Pick up" }, { value: "delivery", label: "Delivery" }]} />
                {mode === "delivery" && (
                  <Field label="Delivery address" hint="Include landmarks to help the rider find you.">
                    <textarea value={address} maxLength={1000} onChange={(event) => { setAddress(event.target.value); setRequestKey(crypto.randomUUID()); }} rows={3} className={`${inputClass} h-auto py-3`} />
                  </Field>
                )}
                {rxLines.length > 0 && <PrescriptionPicker lines={rxLines} value={rx} onChange={(choice) => { setPrescription(choice); setRequestKey(crypto.randomUUID()); }} />}

                <PriceRows rows={lines.map(({ product, quantity }) => ({ label: `${product.name} × ${quantity}`, value: moneyLabel(product.price_minor * quantity) }))} total={moneyLabel(total)} />
                {mode === "delivery" && <p className="text-xs text-text-muted">Delivery is arranged by the pharmacy once your order is paid.</p>}
                {error && <Alert tone="danger">{error}</Alert>}
                <button type="button" disabled={!ready || busy} onClick={() => void placeOrder()} className={primaryButton}>
                  {busy ? "Sending…" : "Send to pharmacist"}
                </button>
                <p className="text-center text-xs text-text-muted">You won&apos;t pay yet. You&apos;ll pay after the pharmacist approves your order.</p>
              </div>
            )}
          </Panel>
        </aside>
      </Body>
      {/* Phones: the basket sits below the list, so keep a shortcut to it above the tab bar. */}
      {lines.length > 0 && (
        <a href="#basket" className="fixed inset-x-4 bottom-24 z-30 flex items-center justify-between rounded-full bg-brand-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 lg:hidden">
          <span>View basket · {lines.reduce((sum, line) => sum + line.quantity, 0)} item{lines.reduce((sum, line) => sum + line.quantity, 0) === 1 ? "" : "s"}</span>
          <span>{moneyLabel(total)}</span>
        </a>
      )}
    </Screen>
  );
}

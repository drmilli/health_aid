"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, InfoIcon, ShieldCheck, TruckIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Panel, Screen, StickyAction, primaryButton, secondaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { categoryLabel, type Product } from "@/features/commerce/catalog";
import { LiveCartButton } from "@/features/commerce/cart-button";
import { allergyMatches } from "@/features/commerce/safety";
import { useStore } from "@/features/commerce/store-provider";
import { ProductArt, Rating } from "@/features/commerce/visuals";
import { feeLabel } from "@/features/providers/format";

export function ProductScreen({ product }: { product: Product }) {
  const router = useRouter();
  const { addToCart } = useStore();
  const { session } = useSession();
  const allergies = session.status === "authenticated" ? (session.user.profile?.allergies ?? []) : [];
  const warnings = allergyMatches(product.name, allergies);
  const [purchase, setPurchase] = useState<"buy" | "rent">("buy");
  const [added, setAdded] = useState(false);
  const rental = purchase === "rent";
  const price = rental && product.rentalPerMonthKobo ? product.rentalPerMonthKobo : product.priceKobo;
  const back = product.category === "medicine" ? "/pharmacy" : "/shop";

  function add(goToCart: boolean) {
    addToCart(product.id, rental);
    if (goToCart) router.push("/cart");
    else setAdded(true);
  }

  return (
    <Screen wide className="pb-36">
      <ScreenHeader title={categoryLabel[product.category]} backHref={back} actions={<LiveCartButton />} />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-5">
          <ProductArt category={product.category} className="aspect-[16/10] rounded-3xl lg:aspect-[16/8]" />
          <Panel>
            <div className="flex flex-wrap gap-1.5">
              {product.prescriptionOnly && <Badge tone="danger">Prescription only</Badge>}
              {product.coldChain && <Badge tone="brand">Cold chain delivery</Badge>}
              {product.rentalPerMonthKobo && <Badge tone="violet">Rent or buy</Badge>}
              <Badge tone="success"><ShieldCheck className="size-3" /> Verified seller</Badge>
            </div>
            <h2 className="mt-3 text-xl font-semibold text-brand-900">{product.name}</h2>
            <p className="text-sm text-text-muted">{product.pack} · Sold by {product.seller}</p>
            <div className="mt-2"><Rating rating={product.rating} count={product.reviewCount} /></div>
            <p className="mt-4 text-sm leading-relaxed text-text">{product.description}</p>
          </Panel>

          {warnings.length > 0 && (
            <div role="alert" className="flex gap-3 rounded-3xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">
              <AlertIcon className="mt-0.5 size-5 shrink-0" />
              <p>This may relate to an allergy in your profile ({warnings.join(", ")}). Check with the pharmacist before ordering.</p>
            </div>
          )}

          {product.specs && (
            <Panel title="Specifications">
              <dl className="divide-y divide-border text-sm">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-4 py-2.5"><dt className="text-text-muted">{key}</dt><dd className="text-right font-medium">{value}</dd></div>
                ))}
                {product.warranty && <div className="flex justify-between gap-4 py-2.5"><dt className="text-text-muted">Warranty</dt><dd className="font-medium">{product.warranty}</dd></div>}
              </dl>
            </Panel>
          )}

          <Panel title="Delivery & returns">
            <ul className="space-y-3 text-sm text-text">
              <li className="flex gap-3"><TruckIcon className="size-5 shrink-0 text-brand-500" />Delivery or pickup from the seller. Fees are shown before you pay.</li>
              {product.prescriptionOnly && <li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-brand-500" />A licensed pharmacist verifies your prescription before dispatch.</li>}
              {product.installation && <li className="flex gap-3"><InfoIcon className="size-5 shrink-0 text-brand-500" />Setup or installation can be requested at checkout.</li>}
              <li className="flex gap-3"><InfoIcon className="size-5 shrink-0 text-brand-500" />Returns follow the seller&apos;s policy, shown before you pay. Opened medicines can&apos;t be returned.</li>
            </ul>
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Panel>
            {product.rentalPerMonthKobo && (
              <div className="mb-4">
                <ChoiceChips name="purchase" value={purchase} onChange={setPurchase} options={[{ value: "buy", label: "Buy" }, { value: "rent", label: "Rent monthly" }]} />
              </div>
            )}
            <p className="text-3xl font-semibold text-brand-900">{feeLabel(price)}<span className="text-sm font-normal text-text-muted">{rental ? " / month" : ""}</span></p>
            <p className="mt-1 text-xs text-text-muted">Sample price. Taxes and delivery are shown at checkout.</p>
            <div className="mt-4 hidden gap-2 lg:flex">
              <button type="button" onClick={() => add(false)} className={`${secondaryButton} flex-1`}>{added ? "Added ✓" : "Add to cart"}</button>
              <button type="button" onClick={() => add(true)} className="flex-1 rounded-full bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Buy now</button>
            </div>
          </Panel>
        </aside>
      </Body>
      <div className="px-4 lg:hidden">
        {added && <p className="mt-4 text-center text-sm text-success-700">Added to cart</p>}
      </div>
      <StickyAction mobileOnly>
        <div className="flex gap-3">
          <button type="button" onClick={() => add(false)} className={`${secondaryButton} flex-1 py-4`}>Add to cart</button>
          <button type="button" onClick={() => add(true)} className={`${primaryButton} flex-[2]`}>Buy now · {feeLabel(price)}</button>
        </div>
      </StickyAction>
    </Screen>
  );
}

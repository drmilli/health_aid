"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, EmptyState, cn } from "@health-aid/ui";
import { CheckIcon, DownloadIcon, RefreshIcon } from "@/components/app/icons";
import { Badge, Body, Panel, PriceRows, Screen, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { productById } from "@/features/commerce/catalog";
import { orderStatus, orderSteps } from "@/features/commerce/order-status";
import { linePrice } from "@/features/commerce/pricing";
import { useStore } from "@/features/commerce/store-provider";
import { ProductArt } from "@/features/commerce/visuals";
import { dayParts, feeLabel } from "@/features/providers/format";

export function OrderScreen({ id, placed }: { id: string; placed: boolean }) {
  const router = useRouter();
  const { orders, decideSubstitution, addToCart } = useStore();
  const order = orders.find((item) => item.id === id);

  if (!order) {
    return (
      <Screen>
        <ScreenHeader title="Order" backHref="/orders" />
        <Body><EmptyState title="Order not found" description="Sample orders reset when you reload the page." /></Body>
      </Screen>
    );
  }

  const status = orderStatus[order.status];
  const currentIndex = orderSteps.findIndex((step) => step.status === order.status);
  const steps = orderSteps.filter((step) => step.status !== "pharmacist_review" || order.lines.some((line) => productById(line.productId)?.prescriptionOnly));
  const reachedIndex = (stepStatus: string) => orderSteps.findIndex((step) => step.status === stepStatus);
  const substitute = order.substitution && productById(order.substitution.from);

  function reorder() {
    order!.lines.forEach((line) => addToCart(line.productId, line.rental));
    router.push("/cart");
  }

  return (
    <Screen wide>
      <ScreenHeader title={`Order ${order.id}`} backHref="/orders" />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-4">
          {placed && <Alert tone="success" title="Order placed">This is a sample order. You&apos;ll get updates here as it moves.</Alert>}

          <Panel title="Tracking" action={<Badge tone={status.tone}>{status.label}</Badge>}>
            <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-0.5 before:bg-border">
              {steps.map((step) => {
                const done = currentIndex >= reachedIndex(step.status) && order.status !== "cancelled";
                const current = step.status === order.status;
                return (
                  <li key={step.status} className="relative flex gap-4">
                    <span className={cn("z-10 grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-surface", done ? "bg-brand-600 text-white" : "bg-surface-muted text-text-muted")}>
                      {done && !current ? <CheckIcon className="size-4" /> : <span className={cn("size-2 rounded-full", current ? "bg-white" : "bg-text-muted/50")} />}
                    </span>
                    <div>
                      <p className={cn("text-sm font-semibold", done ? "text-brand-900" : "text-text-muted")}>{step.label}</p>
                      <p className="text-xs text-text-muted">{step.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>

          {order.substitution && substitute && (
            <Panel title="Substitution suggested">
              <p className="text-sm text-text">
                The pharmacist suggests <span className="font-medium">{order.substitution.to}</span> instead of <span className="font-medium">{substitute.name}</span>. Nothing changes unless you approve.
              </p>
              {order.substitution.decided ? (
                <p className="mt-3 text-sm font-medium text-success-700">You {order.substitution.decided} this substitution.</p>
              ) : (
                <div className="mt-4 flex gap-2">
                  <button type="button" onClick={() => decideSubstitution(order.id, "approved")} className={smallPrimary}>Approve</button>
                  <button type="button" onClick={() => decideSubstitution(order.id, "declined")} className={secondaryButton}>Decline</button>
                </div>
              )}
            </Panel>
          )}

          <Panel title="Items">
            <ul className="divide-y divide-border">
              {order.lines.map((line) => {
                const product = productById(line.productId);
                if (!product) return null;
                return (
                  <li key={line.productId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <ProductArt category={product.category} className="size-12 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/products/${product.id}`} className="truncate text-sm font-medium text-brand-900 hover:underline">{product.name}</Link>
                      <p className="text-xs text-text-muted">Qty {line.qty}{line.rental ? " · rental" : ""}</p>
                    </div>
                    <p className="text-sm font-medium">{feeLabel(linePrice(line))}</p>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Summary">
            <PriceRows
              rows={[
                { label: "Placed", value: dayParts(order.createdAt).medium },
                { label: order.fulfilment === "delivery" ? "Home delivery" : "Pickup", value: order.fulfilment === "delivery" ? "Included below" : "Free" },
              ]}
              total={feeLabel(order.totalKobo)}
            />
            <div className="mt-4 grid gap-2">
              <button type="button" onClick={reorder} className={smallPrimary}><RefreshIcon className="size-4" />Order again</button>
              <Link href={`/wallet?receipt=${order.id}`} className={secondaryButton}><DownloadIcon className="size-4" />Receipt</Link>
              <Link href="/support?topic=order" className="text-center text-sm font-medium text-brand-600">Problem with this order?</Link>
            </div>
          </Panel>
        </aside>
      </Body>
    </Screen>
  );
}

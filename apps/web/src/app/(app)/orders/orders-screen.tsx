"use client";

import Link from "next/link";
import { EmptyState } from "@health-aid/ui";
import { ChevronRight } from "@/components/app/icons";
import { Badge, Body, Screen } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { productById } from "@/features/commerce/catalog";
import { orderStatus } from "@/features/commerce/order-status";
import { useStore } from "@/features/commerce/store-provider";
import { ProductArt } from "@/features/commerce/visuals";
import { dayParts, feeLabel } from "@/features/providers/format";

export function OrdersScreen() {
  const { orders } = useStore();
  return (
    <Screen>
      <ScreenHeader title="Orders" backHref="/dashboard" />
      <Body>
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" description="Medicines and equipment you order will appear here." action={<Link href="/pharmacy" className="text-sm font-medium text-brand-600">Visit the pharmacy</Link>} />
        ) : (
          <ul className="space-y-3">
            {orders.map((order) => {
              const first = productById(order.lines[0]!.productId);
              const status = orderStatus[order.status];
              return (
                <li key={order.id}>
                  <Link href={`/orders/${order.id}`} className="flex items-center gap-4 rounded-3xl bg-surface p-4 ring-1 ring-border hover:ring-brand-200">
                    {first && <ProductArt category={first.category} className="size-14 shrink-0 rounded-2xl" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-brand-900">{order.id}</p>
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </div>
                      <p className="truncate text-sm text-text-muted">
                        {first?.name}{order.lines.length > 1 ? ` + ${order.lines.length - 1} more` : ""}
                      </p>
                      <p className="text-xs text-text-muted">{dayParts(order.createdAt).medium} · {feeLabel(order.totalKobo)}</p>
                    </div>
                    <ChevronRight className="size-5 text-text-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Body>
    </Screen>
  );
}

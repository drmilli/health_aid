"use client";

import Link from "next/link";
import { PageHeader } from "@health-aid/ui";
import { Loaded, Stat, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

const labels: Record<string, string> = { bookings: "Bookings", equipmentOrders: "Equipment orders", publishedReviews: "Published reviews" };

/** Last month's totals. Small numbers are hidden so no one can be picked out. */
export function AnalyticsScreen() {
  const state = useLoad(() => api.workspace.admin.analytics());
  const orders = useLoad(() => api.workspace.admin.orders());
  return (
    <div>
      <PageHeader title="Analytics" description="Activity across Health Aid. Monthly totals under the privacy threshold show as “Fewer than 10”." />
      <div className="space-y-6">
        <Loaded state={state}>
          {(a) => (
            <section className="space-y-2">
              <h2 className="font-semibold">Last calendar month</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {Object.entries(a.totals).map(([k, v], n) => (
                  <Stat key={k} label={labels[k] ?? k} value={v ?? `Fewer than ${a.suppressionThreshold}`} tone={n} />
                ))}
              </div>
            </section>
          )}
        </Loaded>
        <Loaded state={orders}>
          {({ counts }) => (
            <section className="space-y-2">
              <h2 className="font-semibold">Orders, all time</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <Stat label="Pharmacy" value={counts.pharmacy} tone={3} />
                <Stat label="Equipment" value={counts.equipment} tone={4} />
                <Stat label="Lab tests and scans" value={counts.tests} tone={1} />
              </div>
              <Link href="/admin/orders" className="inline-block text-sm font-semibold text-brand-700 hover:underline">See all orders →</Link>
            </section>
          )}
        </Loaded>
      </div>
    </div>
  );
}

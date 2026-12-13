"use client";

import Link from "next/link";
import { PageHeader, formatNaira } from "@health-aid/ui";
import { Loaded, PartnerScope, Stat, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

function Summary({ org }: { org: string }) {
  const state = useLoad(() => api.workspace.partner.summary(org), [org]);
  return (
    <Loaded state={state}>
      {({ counts, payouts }) => {
        const tiles = [
          { label: "Upcoming bookings", value: counts.upcomingBookings, href: "/partner/bookings", show: counts.services > 0 },
          { label: "Pharmacy orders to handle", value: counts.pharmacyOrdersOpen, href: "/partner/orders", show: counts.pharmacyProducts > 0 },
          { label: "Equipment orders to handle", value: counts.equipmentOrdersOpen, href: "/partner/orders", show: counts.equipmentProducts > 0 },
          { label: "Tests in progress", value: counts.testsOpen, href: "/partner/results", show: counts.testsOpen > 0 },
          { label: "Medicines listed", value: counts.pharmacyProducts, href: "/partner/inventory", show: counts.pharmacyProducts > 0 },
          { label: "Equipment listed", value: counts.equipmentProducts, href: "/partner/inventory", show: counts.equipmentProducts > 0 },
          { label: "Services", value: counts.services, href: "/partner/services", show: counts.services > 0 },
        ].filter((t) => t.show);
        return (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <Stat label="Waiting to be paid out" value={formatNaira(payouts.pendingMinor)} hint="After commission" tone={1} />
              <Stat label="Paid out so far" value={formatNaira(payouts.paidMinor)} tone={0} />
            </div>
            {tiles.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tiles.map((t, n) => (
                  <Link key={t.label} href={t.href} className="block transition hover:-translate-y-0.5">
                    <Stat label={t.label} value={t.value} tone={n + 2} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl bg-surface p-5 text-sm text-text-muted ring-1 ring-border">
                Nothing listed yet. Add your medicines or equipment under <Link className="font-semibold text-brand-700" href="/partner/inventory">Inventory</Link>, or check your details under <Link className="font-semibold text-brand-700" href="/partner/onboarding">Onboarding</Link>.
              </p>
            )}
          </div>
        );
      }}
    </Loaded>
  );
}

/** The partner's home: money waiting, and the work that needs them. */
export function PartnerHomeScreen() {
  return (
    <div>
      <PageHeader title="Overview" description="Your bookings, orders and payouts at a glance." />
      <PartnerScope>{(org) => <Summary org={org.id} />}</PartnerScope>
    </div>
  );
}

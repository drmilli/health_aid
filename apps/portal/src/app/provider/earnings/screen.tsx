"use client";

import { PageHeader, formatNaira } from "@health-aid/ui";
import { Empty, Loaded, Pill, Stat, day, stateTone, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

const payoutText: Record<string, string> = { held: "Waiting", approved: "Approved", paid: "Paid out", blocked: "On hold" };

/** Money from the clinician's paid bookings, and where each payout stands. */
export function EarningsScreen() {
  const state = useLoad(() => api.workspace.provider.earnings());
  return (
    <div>
      <PageHeader title="Earnings" description="Paid bookings for your services. Payouts go to your clinic or practice after the waiting period, minus Health Aid's commission." />
      <Loaded state={state}>
        {({ items, totals }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Patients paid" value={formatNaira(totals.grossMinor)} tone={0} />
              <Stat label="Waiting to be paid out" value={formatNaira(totals.pendingMinor)} hint="After commission" tone={1} />
              <Stat label="Paid out" value={formatNaira(totals.paidOutMinor)} tone={2} />
            </div>
            {items.length === 0 ? (
              <Empty title="No paid bookings yet" description="When patients pay for your services, each payment shows here." />
            ) : (
              <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-border">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-text-muted">
                    <tr><th className="p-3">Visit</th><th className="p-3">Service</th><th className="p-3 text-right">Paid</th><th className="p-3 text-right">Your share</th><th className="p-3">Payout</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((i) => (
                      <tr key={i.id}>
                        <td className="p-3 whitespace-nowrap">{day(i.visitAt)}</td>
                        <td className="p-3">{i.service}</td>
                        <td className="p-3 text-right tabular-nums">{formatNaira(i.amountMinor)}</td>
                        <td className="p-3 text-right tabular-nums">{i.netMinor != null ? formatNaira(i.netMinor) : "—"}</td>
                        <td className="p-3">
                          {i.payoutStatus ? <Pill tone={stateTone(i.payoutStatus)}>{payoutText[i.payoutStatus]}</Pill> : <Pill>Not set up</Pill>}
                          {i.payoutStatus === "held" && i.availableAt && <span className="ml-2 text-xs text-text-muted">from {day(i.availableAt)}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Loaded>
    </div>
  );
}

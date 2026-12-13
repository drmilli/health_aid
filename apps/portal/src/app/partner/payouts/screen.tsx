"use client";

import { PageHeader, formatNaira } from "@health-aid/ui";
import { Empty, Loaded, PartnerScope, Pill, Stat, day, stateTone, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

const label: Record<string, string> = { held: "Waiting", approved: "Approved", paid: "Paid out", blocked: "On hold" };

function List({ org }: { org: string }) {
  const state = useLoad(() => api.workspace.partner.settlements(org), [org]);
  return (
    <Loaded state={state}>
      {({ items }) => {
        const sum = (f: (s: (typeof items)[number]) => boolean) => items.filter(f).reduce((t, s) => t + s.net_minor, 0);
        return (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Waiting" value={formatNaira(sum((s) => s.status === "held" || s.status === "approved"))} tone={1} />
              <Stat label="Paid out" value={formatNaira(sum((s) => s.status === "paid"))} tone={0} />
              <Stat label="Commission paid to Health Aid" value={formatNaira(items.reduce((t, s) => t + s.commission_minor, 0))} tone={2} />
            </div>
            {items.length === 0 ? (
              <Empty title="No payouts yet" description="Each paid booking or order creates a payout here once the payment clears." />
            ) : (
              <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-border">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-text-muted"><tr><th className="p-3">Available from</th><th className="p-3 text-right">Patient paid</th><th className="p-3 text-right">Commission</th><th className="p-3 text-right">You get</th><th className="p-3">Status</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {items.map((s) => (
                      <tr key={s.id}>
                        <td className="p-3">{day(s.available_at)}</td>
                        <td className="p-3 text-right tabular-nums">{formatNaira(s.gross_minor)}</td>
                        <td className="p-3 text-right tabular-nums">{formatNaira(s.commission_minor)}</td>
                        <td className="p-3 text-right font-semibold tabular-nums">{formatNaira(s.net_minor)}</td>
                        <td className="p-3"><Pill tone={stateTone(s.status)}>{label[s.status] ?? s.status}</Pill>{s.paid_at && <span className="ml-2 text-xs text-text-muted">{day(s.paid_at)}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      }}
    </Loaded>
  );
}

export function PayoutsScreen() {
  return (
    <div>
      <PageHeader title="Payouts & reports" description="Money from patients' payments, after Health Aid's commission. Needs a partner manager account." />
      <PartnerScope>{(org) => <List org={org.id} />}</PartnerScope>
    </div>
  );
}

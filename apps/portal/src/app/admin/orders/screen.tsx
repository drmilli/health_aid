"use client";

import { useState } from "react";
import { PageHeader, cn, formatNaira } from "@health-aid/ui";
import { Empty, Loaded, Pill, Stat, stateText, stateTone, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

type Kind = "pharmacy" | "equipment" | "tests";
const kindLabel: Record<Kind, string> = { pharmacy: "Pharmacy", equipment: "Equipment", tests: "Lab & scans" };
const kindTone: Record<Kind, string> = { pharmacy: "bg-accent-300/40 text-brand-900", equipment: "bg-peach-200/70 text-text", tests: "bg-sky-100 text-sky-800" };

/** Every partner's orders in one list, newest first. Patients aren't named. */
export function AdminOrdersScreen() {
  const [kind, setKind] = useState<Kind | undefined>(undefined);
  const state = useLoad(() => api.workspace.admin.orders(kind), [kind]);
  return (
    <div>
      <PageHeader title="Orders" description="Medicine, equipment and test orders across all partners. Partners move their own orders along." />
      <Loaded state={state}>
        {({ items, counts }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Pharmacy orders" value={counts.pharmacy} tone={0} />
              <Stat label="Equipment orders" value={counts.equipment} tone={1} />
              <Stat label="Lab tests and scans" value={counts.tests} tone={3} />
            </div>
            <div className="flex flex-wrap gap-2">
              {([undefined, "pharmacy", "equipment", "tests"] as const).map((k) => (
                <button key={k ?? "all"} type="button" onClick={() => setKind(k)} className={cn("rounded-full px-4 py-2 text-sm font-semibold", kind === k ? "bg-brand-900 text-white" : "bg-surface ring-1 ring-border")}>
                  {k ? kindLabel[k] : "All"}
                </button>
              ))}
            </div>
            {items.length === 0 ? <Empty title="No orders yet" /> : (
              <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-border">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-text-muted"><tr><th className="p-3">When</th><th className="p-3">Type</th><th className="p-3">Partner</th><th className="p-3">Status</th><th className="p-3 text-right">Total</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {items.map((o) => (
                      <tr key={`${o.kind}-${o.id}`}>
                        <td className="whitespace-nowrap p-3">{when(o.createdAt)}</td>
                        <td className="p-3"><Pill tone={kindTone[o.kind]}>{kindLabel[o.kind]}</Pill></td>
                        <td className="p-3">{o.partner}</td>
                        <td className="p-3"><Pill tone={stateTone(o.state)}>{stateText(o.state)}</Pill></td>
                        <td className="p-3 text-right tabular-nums">{o.totalMinor != null ? formatNaira(o.totalMinor) : "—"}</td>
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

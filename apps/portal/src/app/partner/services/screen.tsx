"use client";

import { PageHeader, formatNaira } from "@health-aid/ui";
import { Empty, Loaded, PartnerScope, Pill, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

function List({ org }: { org: string }) {
  const state = useLoad(() => api.workspace.partner.bookings(org), [org]);
  return (
    <Loaded state={state}>
      {({ services }) =>
        services.length === 0 ? (
          <Empty title="No services yet" description="Services are added for each clinician who works with you. Ask a Health Aid administrator to set them up." />
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-border">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-text-muted"><tr><th className="p-3">Service</th><th className="p-3">Clinician</th><th className="p-3">Where</th><th className="p-3 text-right">Price</th><th className="p-3">Status</th></tr></thead>
              <tbody className="divide-y divide-border">
                {services.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-medium">{s.name} {s.category === "wellness" && <Pill tone="bg-peach-200/70 text-text">Wellness</Pill>}</td>
                    <td className="p-3">{s.clinician}</td>
                    <td className="p-3">{s.mode === "telehealth" ? "Online" : "In person"}</td>
                    <td className="p-3 text-right tabular-nums">{formatNaira(s.priceMinor)}</td>
                    <td className="p-3">{s.active ? <Pill tone="bg-success-50 text-success-700">Bookable</Pill> : <Pill>Hidden</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    </Loaded>
  );
}

export function ServicesScreen() {
  return (
    <div>
      <PageHeader title="Services & prices" description="What patients can book at your organisation, and for how much." />
      <PartnerScope>{(org) => <List org={org.id} />}</PartnerScope>
    </div>
  );
}

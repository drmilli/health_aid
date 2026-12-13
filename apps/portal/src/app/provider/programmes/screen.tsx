"use client";

import Link from "next/link";
import { PageHeader, formatNaira } from "@health-aid/ui";
import { Empty, Loaded, Pill, Stat, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

/** The clinician's services: clinical visits and wellness programmes, with open times. */
export function ProgrammesScreen() {
  const state = useLoad(() => api.workspace.provider.services());
  return (
    <div>
      <PageHeader title="Services & programmes" description="What patients can book with you. Open times come from your schedule." />
      <Loaded state={state}>
        {({ items }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Clinical services" value={items.filter((s) => s.category === "clinical").length} tone={0} />
              <Stat label="Wellness programmes" value={items.filter((s) => s.category === "wellness").length} tone={1} />
              <Stat label="Open times" value={items.reduce((t, s) => t + s.openSlots, 0)} tone={3} />
            </div>
            {items.length === 0 ? (
              <Empty title="No services yet" description="Ask your clinic's manager or a Health Aid administrator to add your services." />
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {items.map((s) => (
                  <li key={s.id} className="rounded-2xl bg-surface p-4 ring-1 ring-border">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text">{s.name}</span>
                      <Pill tone={s.category === "wellness" ? "bg-peach-200/70 text-text" : "bg-accent-300/40 text-brand-900"}>{s.category === "wellness" ? "Wellness" : "Clinical"}</Pill>
                      <Pill>{s.mode === "telehealth" ? "Online" : "In person"}</Pill>
                      {!s.active && <Pill tone="bg-danger-50 text-danger-600">Hidden</Pill>}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-text-muted">{s.description}</p>
                    <p className="mt-2 text-sm"><span className="font-semibold tabular-nums">{formatNaira(s.priceMinor)}</span> · {s.openSlots} open {s.openSlots === 1 ? "time" : "times"}</p>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/provider/schedule" className="inline-block text-sm font-semibold text-brand-700 hover:underline">Manage your schedule →</Link>
          </div>
        )}
      </Loaded>
    </div>
  );
}

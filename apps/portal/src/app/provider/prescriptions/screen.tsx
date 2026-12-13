"use client";

import { PageHeader } from "@health-aid/ui";
import { Empty, Loaded, Pill, Stat, stateTone, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

/** Prescriptions the clinician has written, newest first. They're written inside a visit. */
export function PrescriptionsScreen() {
  const state = useLoad(() => api.workspace.provider.artifacts("prescription"));
  return (
    <div>
      <PageHeader title="Prescriptions" description="Prescriptions you've written. To write a new one, open the visit from Online visits." />
      <Loaded state={state}>
        {({ items }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Written" value={items.length} tone={0} />
              <Stat label="Signed off" value={items.filter((i) => i.status === "reviewed").length} tone={2} />
              <Stat label="Drafts" value={items.filter((i) => i.status === "draft").length} tone={1} />
            </div>
            {items.length === 0 ? (
              <Empty title="No prescriptions yet" description="Prescriptions you write during a visit will be listed here." />
            ) : (
              <ul className="space-y-3">
                {items.map((i) => (
                  <li key={i.id} className="rounded-2xl bg-surface p-4 ring-1 ring-border">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text">{i.patientName ?? "Patient"}</span>
                      <Pill tone={stateTone(i.status)}>{i.status === "reviewed" ? "Signed off" : "Draft"}</Pill>
                      <span className="ml-auto text-xs text-text-muted">{when(i.createdAt)}</span>
                    </div>
                    <ul className="mt-2 space-y-1 text-sm">
                      {(i.content.items ?? []).map((m, n) => (
                        <li key={n} className="rounded-lg bg-surface-muted px-3 py-2">
                          <span className="font-medium">{m.code}</span> · {m.dose}, {m.route}, {m.frequency} for {m.duration} <span className="text-text-muted">(qty {m.quantity})</span>
                        </li>
                      ))}
                    </ul>
                    {i.content.instructions && <p className="mt-2 text-sm text-text-muted">{i.content.instructions}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Loaded>
    </div>
  );
}

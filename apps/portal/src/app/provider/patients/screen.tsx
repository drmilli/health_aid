"use client";

import { PageHeader } from "@health-aid/ui";
import { Empty, Loaded, Stat, day, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

/** Patients the clinician has booked or seen. Names only; history opens inside each visit, with the patient's consent. */
export function PatientsScreen() {
  const state = useLoad(() => api.workspace.provider.patients());
  return (
    <div>
      <PageHeader title="Patients" description="People you've seen or have a booking with. Open a visit to see their history; access follows the patient's consent." />
      <Loaded state={state}>
        {({ items }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Patients" value={items.length} tone={0} />
              <Stat label="With an upcoming visit" value={items.filter((p) => p.nextVisit).length} tone={1} />
              <Stat label="Visits in total" value={items.reduce((t, p) => t + p.visits, 0)} tone={2} />
            </div>
            {items.length === 0 ? (
              <Empty title="No patients yet" description="When someone books one of your services or you accept an online visit, they'll appear here." />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {items.map((p) => (
                  <li key={p.patientId} className="flex flex-wrap items-center gap-3 p-4">
                    <span className="grid size-10 place-items-center rounded-full bg-accent-300/40 text-sm font-semibold text-brand-900">{(p.name ?? "?").slice(0, 1)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-text">{p.name ?? "Patient"}</span>
                      <span className="block text-xs text-text-muted">{p.visits} {p.visits === 1 ? "visit" : "visits"}{p.lastVisit ? ` · last ${day(p.lastVisit)}` : ""}</span>
                    </span>
                    {p.nextVisit && <span className="rounded-full bg-peach-200/70 px-3 py-1 text-xs font-semibold text-text">Next: {when(p.nextVisit)}</span>}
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

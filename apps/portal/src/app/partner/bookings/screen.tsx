"use client";

import { PageHeader } from "@health-aid/ui";
import { Empty, Loaded, PartnerScope, Pill, Stat, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

function List({ org }: { org: string }) {
  const state = useLoad(() => api.workspace.partner.bookings(org), [org]);
  return (
    <Loaded state={state}>
      {({ bookings }) => {
        const today = new Date().toDateString();
        return (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Upcoming" value={bookings.length} tone={0} />
              <Stat label="Today" value={bookings.filter((b) => new Date(b.startsAt).toDateString() === today).length} tone={1} />
              <Stat label="Online" value={bookings.filter((b) => b.mode === "telehealth").length} tone={3} />
            </div>
            {bookings.length === 0 ? (
              <Empty title="No upcoming bookings" description="Confirmed bookings appear here as patients pay." />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {bookings.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                    <span className="w-44 shrink-0 font-semibold">{when(b.startsAt)}</span>
                    <span className="min-w-0 flex-1"><span className="block font-medium">{b.service}</span><span className="block text-xs text-text-muted">with {b.clinician}</span></span>
                    <span>{b.patientFirstName ?? "Patient"}</span>
                    <Pill tone={b.mode === "telehealth" ? "bg-sky-100 text-sky-800" : "bg-accent-300/40 text-brand-900"}>{b.mode === "telehealth" ? "Online" : "In person"}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      }}
    </Loaded>
  );
}

export function BookingsScreen() {
  return (
    <div>
      <PageHeader title="Bookings" description="Confirmed visits at your organisation. Patients show by first name only." />
      <PartnerScope>{(org) => <List org={org.id} />}</PartnerScope>
    </div>
  );
}

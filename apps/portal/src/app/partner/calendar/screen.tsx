"use client";

import { PageHeader } from "@health-aid/ui";
import { Empty, Loaded, PartnerScope, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(iso));
const dayTitle = (key: string) => new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${key}T12:00:00Z`));
const time = (iso: string) => new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date(iso));

function Week({ org }: { org: string }) {
  const state = useLoad(() => api.workspace.partner.bookings(org), [org]);
  return (
    <Loaded state={state}>
      {({ bookings }) => {
        if (bookings.length === 0) return <Empty title="Nothing booked yet" description="Confirmed bookings for your clinicians will show here, day by day." />;
        const days = new Map<string, typeof bookings>();
        for (const b of bookings) days.set(dayKey(b.startsAt), [...(days.get(dayKey(b.startsAt)) ?? []), b]);
        return (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[...days].map(([key, items], n) => (
              <section key={key} className="rounded-2xl bg-surface p-4 ring-1 ring-border">
                <h2 className={`-mx-4 -mt-4 mb-3 rounded-t-2xl px-4 py-2 text-sm font-semibold ${["bg-accent-300/40", "bg-peach-200/70", "bg-olive-200/80", "bg-sky-100"][n % 4]}`}>{dayTitle(key)}</h2>
                <ul className="space-y-2">
                  {items.map((b) => (
                    <li key={b.id} className="flex gap-3 text-sm">
                      <span className="w-16 shrink-0 font-semibold tabular-nums">{time(b.startsAt)}</span>
                      <span className="min-w-0"><span className="block font-medium">{b.service}</span><span className="block text-xs text-text-muted">{b.clinician} · {b.patientFirstName ?? "Patient"} · {b.mode === "telehealth" ? "Online" : "In person"}</span></span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        );
      }}
    </Loaded>
  );
}

export function CalendarScreen() {
  return (
    <div>
      <PageHeader title="Availability" description="Your clinicians' booked times by day. Each clinician opens and closes their own times from their Schedule." />
      <PartnerScope>{(org) => <Week org={org.id} />}</PartnerScope>
    </div>
  );
}

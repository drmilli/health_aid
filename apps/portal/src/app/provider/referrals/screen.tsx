"use client";

import { PageHeader } from "@health-aid/ui";
import { Empty, Loaded, Pill, Stat, stateTone, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

/** Referrals the clinician has made to other clinics, labs and hospitals. */
export function ReferralsScreen() {
  const state = useLoad(() => api.workspace.provider.artifacts("referral"));
  return (
    <div>
      <PageHeader title="Referrals" description="Patients you've referred to another clinic, lab or hospital. Referrals are written inside a visit." />
      <Loaded state={state}>
        {({ items }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Stat label="Referrals" value={items.length} tone={3} />
              <Stat label="Signed off" value={items.filter((i) => i.status === "reviewed").length} tone={2} />
            </div>
            {items.length === 0 ? (
              <Empty title="No referrals yet" description="When you refer a patient from a visit, it will be listed here." />
            ) : (
              <ul className="space-y-3">
                {items.map((i) => (
                  <li key={i.id} className="rounded-2xl bg-surface p-4 ring-1 ring-border">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text">{i.patientName ?? "Patient"}</span>
                      <span className="text-sm text-text-muted">→ {i.targetName ?? "Partner"}</span>
                      <Pill tone={stateTone(i.status)}>{i.status === "reviewed" ? "Signed off" : "Draft"}</Pill>
                      <span className="ml-auto text-xs text-text-muted">{when(i.createdAt)}</span>
                    </div>
                    {i.content.reason && <p className="mt-2 text-sm text-text">{i.content.reason}</p>}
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

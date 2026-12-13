"use client";

import { PageHeader } from "@health-aid/ui";
import { categoryLabel, statusLabel } from "@/features/admin/admin";
import { Loaded, PartnerScope, Pill, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

const steps = [
  { key: "draft", title: "Details added", body: "Your name, address, contact details and registration number." },
  { key: "pending", title: "Sent for review", body: "Health Aid checks your registration and licences." },
  { key: "verified", title: "Verified", body: "Patients can find you and book or order." },
];

function Details({ org }: { org: string }) {
  const state = useLoad(() => api.workspace.partner.summary(org), [org]);
  return (
    <Loaded state={state}>
      {({ profile }) => {
        const at = Math.max(0, steps.findIndex((s) => s.key === profile.status));
        const blocked = profile.status === "rejected" || profile.status === "suspended";
        const rows: [string, string | null][] = [
          ["Type", profile.category ? (categoryLabel[profile.category] ?? profile.category) : null],
          ["Address", [profile.address, profile.city, profile.state].filter(Boolean).join(", ") || null],
          ["Email", profile.contactEmail],
          ["Phone", profile.contactPhone],
          ["Registration number", profile.registrationNumber],
        ];
        return (
          <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
            <ol className="space-y-3">
              {steps.map((s, n) => (
                <li key={s.key} className={`rounded-2xl p-4 ring-1 ${n <= at && !blocked ? "bg-accent-300/30 ring-accent-400/40" : "bg-surface ring-border"}`}>
                  <p className="font-semibold text-text">{n + 1}. {s.title} {n <= at && !blocked && "✓"}</p>
                  <p className="text-sm text-text-muted">{s.body}</p>
                </li>
              ))}
              {blocked && (
                <li className="rounded-2xl bg-danger-50 p-4 text-sm text-danger-600">
                  Your organisation is {statusLabel[profile.status as keyof typeof statusLabel]?.toLowerCase()}. Contact Health Aid support to sort it out.
                </li>
              )}
            </ol>
            <div className="rounded-2xl bg-surface p-5 ring-1 ring-border">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">{profile.name}</h2>
                {profile.status && <Pill>{statusLabel[profile.status as keyof typeof statusLabel] ?? profile.status}</Pill>}
              </div>
              {profile.description && <p className="mt-1 text-sm text-text-muted">{profile.description}</p>}
              <dl className="mt-4 divide-y divide-border text-sm">
                {rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-text-muted">{k}</dt><dd className="text-right font-medium">{v ?? "Not added"}</dd></div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-text-muted">To change these details, contact Health Aid support. Changes are checked again before they go live.</p>
            </div>
          </div>
        );
      }}
    </Loaded>
  );
}

export function OnboardingScreen() {
  return (
    <div>
      <PageHeader title="Onboarding" description="Where your organisation is in Health Aid's checks, and the details patients see." />
      <PartnerScope>{(org) => <Details org={org.id} />}</PartnerScope>
    </div>
  );
}

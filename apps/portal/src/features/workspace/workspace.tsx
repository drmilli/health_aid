"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PartnerOrganization } from "@health-aid/types";
import { Alert, Button, EmptyState, Spinner, cn } from "@health-aid/ui";
import { categoryLabel, chip, statusLabel, statusTone } from "@/features/admin/admin";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

/** Loads data once (and on `reload`), keeping the last result while it refreshes. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  const key = JSON.stringify(deps);
  useEffect(() => {
    let live = true;
    loader.current().then(
      (value) => {
        if (!live) return;
        setData(value);
        setError(null);
      },
      (caught) => live && setError(apiErrorMessage(caught, { NOT_FOUND: "There's nothing here yet for your account." })),
    );
    return () => {
      live = false;
    };
  }, [key, tick]);
  return { data, error, reload: () => setTick((n) => n + 1), setData };
}

/** Spinner, error or the content, in one place. */
export function Loaded<T>({ state, children }: { state: { data: T | null; error: string | null; reload: () => void }; children: (data: T) => ReactNode }) {
  if (state.error && !state.data)
    return (
      <div className="space-y-3">
        <Alert tone="danger" title="Couldn't load this">{state.error}</Alert>
        <Button variant="secondary" size="sm" onClick={state.reload}>Try again</Button>
      </div>
    );
  if (!state.data) return <div className="grid place-items-center py-16"><Spinner /></div>;
  return <>{children(state.data)}</>;
}

const tones = ["bg-accent-300/40", "bg-peach-200/70", "bg-olive-200/80", "bg-sky-100", "bg-sun-100"];

/** A coloured number tile. */
export function Stat({ label, value, hint, tone = 0 }: { label: string; value: ReactNode; hint?: string; tone?: number }) {
  return (
    <div className={cn("rounded-2xl p-4", tones[tone % tones.length])}>
      <p className="text-xs font-medium text-text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-text">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-text-muted">{hint}</p>}
    </div>
  );
}

export function Empty({ title, description }: { title: string; description?: string }) {
  return <EmptyState title={title} description={description} />;
}

export function Pill({ children, tone = "bg-surface-muted text-text-muted" }: { children: ReactNode; tone?: string }) {
  return <span className={cn(chip, tone)}>{children}</span>;
}

export const stateTone = (state: string) =>
  ({
    submitted: "bg-warning-50 text-warning-700",
    booked: "bg-warning-50 text-warning-700",
    verified: "bg-brand-50 text-brand-800",
    received: "bg-brand-50 text-brand-800",
    paid: "bg-brand-50 text-brand-800",
    ready: "bg-brand-50 text-brand-800",
    dispatched: "bg-brand-50 text-brand-800",
    held: "bg-warning-50 text-warning-700",
    approved: "bg-brand-50 text-brand-800",
    delivered: "bg-success-50 text-success-700",
    installed: "bg-success-50 text-success-700",
    completed: "bg-success-50 text-success-700",
    released: "bg-success-50 text-success-700",
    returned: "bg-success-50 text-success-700",
    reviewed: "bg-success-50 text-success-700",
    draft: "bg-surface-muted text-text-muted",
    rejected: "bg-danger-50 text-danger-600",
    cancelled: "bg-danger-50 text-danger-600",
    blocked: "bg-danger-50 text-danger-600",
    return_requested: "bg-peach-200 text-text",
  })[state] ?? "bg-surface-muted text-text-muted";

export const stateText = (state: string) => state.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const KEY = "health-aid-partner-org";

/**
 * The organisation the partner is working in. Staff who belong to several pick one; the choice is kept on this device.
 * Returns null while loading, and an empty list if the account isn't linked to any organisation yet.
 */
export function usePartnerOrg() {
  const state = useLoad(() => api.workspace.partner.organizations().then((r) => r.items));
  const [chosen, setChosen] = useState<string | null>(() => (typeof window === "undefined" ? null : window.localStorage.getItem(KEY)));
  const orgs = state.data;
  const org: PartnerOrganization | null = orgs ? (orgs.find((o) => o.id === chosen) ?? orgs[0] ?? null) : null;
  const choose = (id: string) => {
    window.localStorage.setItem(KEY, id);
    setChosen(id);
  };
  return { orgs, org, choose, error: state.error, reload: state.reload };
}

/** Wraps a partner page: loads the organisation, shows a picker if there are several, and explains if there are none. */
export function PartnerScope({ children }: { children: (org: PartnerOrganization) => ReactNode }) {
  const { orgs, org, choose, error, reload } = usePartnerOrg();
  if (error && !orgs) return <Loaded state={{ data: null, error, reload }}>{() => null}</Loaded>;
  if (!orgs) return <div className="grid place-items-center py-16"><Spinner /></div>;
  if (!org)
    return (
      <Empty
        title="Your account isn't linked to a partner yet"
        description="Ask a Health Aid administrator to add you to your clinic, pharmacy, lab or shop. Then sign out and back in."
      />
    );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {orgs.length > 1 ? (
          <select value={org.id} onChange={(e) => choose(e.target.value)} className="h-9 rounded-lg border border-border bg-surface px-3 text-sm" aria-label="Organisation">
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        ) : (
          <span className="text-sm font-semibold text-text">{org.name}</span>
        )}
        {org.category && <Pill>{categoryLabel[org.category] ?? org.category}</Pill>}
        {org.status && <Pill tone={statusTone[org.status]}>{statusLabel[org.status as keyof typeof statusLabel] ?? org.status}</Pill>}
      </div>
      {children(org)}
    </div>
  );
}

export const when = (iso: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso));
export const day = (iso: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" }).format(new Date(iso));

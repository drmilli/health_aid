"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Consultation } from "@health-aid/types";
import { Alert, Button, cn, EmptyState, PageHeader, Spinner } from "@health-aid/ui";
import { ClockIcon, VideoIcon } from "@health-aid/ui/icons";
import { ago, stateLabel } from "@/features/visits/visits";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

type QueueItem = { id: string; state: Consultation["state"]; version: number; created_at: string; expires_at: string };

const tone: Record<string, string> = {
  queued: "bg-warning-50 text-warning-700",
  waiting: "bg-brand-50 text-brand-800",
  active: "bg-success-50 text-success-700",
};

/** The clinician's live visits: new requests to accept, and the visit in progress. */
export function VisitsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let live = true;
    const load = () =>
      api.telehealth.queue(0).then(
        (page) => { if (live) { setItems(page.items); setNow(Date.now()); } },
        (caught) => { if (live) setError(apiErrorMessage(caught)); },
      );
    void load();
    const timer = window.setInterval(load, 5000);
    return () => { live = false; window.clearInterval(timer); };
  }, []);

  const waiting = items?.filter((item) => item.state === "queued").length ?? 0;
  useEffect(() => {
    document.title = waiting ? `(${waiting}) Online visits | Health Aid Portal` : "Online visits | Health Aid Portal";
  }, [waiting]);

  async function accept(item: QueueItem) {
    setBusy(item.id);
    setError(null);
    try {
      await api.telehealth.transition(item.id, item.version, "claim");
      router.push(`/provider/visits/${item.id}`);
    } catch (caught) {
      setError(apiErrorMessage(caught));
      setBusy(null);
    }
  }

  const current = items?.find((item) => item.state === "waiting" || item.state === "active");
  return (
    <div className="space-y-6">
      <PageHeader title="Online visits" description="Patients waiting for you, and your visit in progress. This page updates by itself." />
      {error && <Alert tone="danger">{error}</Alert>}
      {current && waiting > 0 && <Alert tone="info">Finish your current visit before accepting another.</Alert>}
      {!items ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading visits" /></div>
      ) : items.length === 0 ? (
        <EmptyState title="No one is waiting" description="New visit requests appear here. Keep this page open while you're available." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-4 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><VideoIcon className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-text">Online visit</p>
                <p className="flex items-center gap-1.5 text-sm text-text-muted"><ClockIcon className="size-3.5" />Requested {ago(item.created_at, now)}</p>
              </div>
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", tone[item.state])}>{stateLabel[item.state]}</span>
              {item.state === "queued" ? (
                <Button size="sm" disabled={Boolean(current) || busy !== null} loading={busy === item.id} onClick={() => void accept(item)}>Accept</Button>
              ) : (
                <Link href={`/provider/visits/${item.id}`} className="inline-flex h-9 items-center rounded-[var(--radius-control)] bg-brand-600 px-3 text-sm font-medium text-white hover:bg-brand-700">Open</Link>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-text-muted">Patient details and health answers open once you accept a visit. Health Aid isn&apos;t an emergency service: if a patient may be in danger, follow your emergency procedure.</p>
    </div>
  );
}

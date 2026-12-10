"use client";

import { useEffect, useState } from "react";
import { Alert, EmptyState, PageHeader, Spinner, formatDateTime } from "@health-aid/ui";
import { adminError } from "@/features/admin/admin";
import { api } from "@/lib/api";

type Event = Awaited<ReturnType<typeof api.admin.audit>>["items"][number];

const resource: Record<string, string> = {
  user: "Account",
  provider: "Clinician profile",
  partner: "Partner profile",
  record: "Health record",
  attachment: "File",
  consultation: "Online visit",
  clinical_artifact: "Visit note or prescription",
  booking: "Booking",
  payment: "Payment",
  pharmacy: "Pharmacy order",
  admin: "Admin screen",
  support: "Support ticket",
};
const action: Record<string, string> = { read: "Viewed", write: "Changed" };
const short = (id: string | null) => (id ? id.slice(0, 8) : "System");

/** Who viewed or changed what, newest first. */
export function AuditScreen() {
  const [items, setItems] = useState<Event[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api.admin.audit(offset).then(
      (page) => { if (live) setItems(page.items); },
      (caught) => { if (live) setError(adminError(caught)); },
    );
    return () => { live = false; };
  }, [offset]);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit log" description="Every view and change of patient and account data, newest first. People are shown by the start of their account ID." />
      {error && <Alert tone="danger">{error}</Alert>}
      {!items && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading the audit log" /></div>
      ) : items && items.length === 0 ? (
        <EmptyState title="Nothing recorded yet" description="Views and changes appear here." />
      ) : items ? (
        <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-text-muted">
              <tr><th className="px-4 py-3 font-medium">When</th><th className="px-4 py-3 font-medium">Who</th><th className="px-4 py-3 font-medium">Did</th><th className="px-4 py-3 font-medium">What</th><th className="px-4 py-3 font-medium">ID</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-text-muted">{formatDateTime(item.occurred_at)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-text" title={item.actor_user_id ?? undefined}>{short(item.actor_user_id)}</td>
                  <td className="px-4 py-2.5 text-text">{action[item.action] ?? item.action}</td>
                  <td className="px-4 py-2.5 text-text">{resource[item.resource_type] ?? item.resource_type}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-text-muted" title={item.resource_id}>{short(item.resource_id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="flex gap-2">
        <button disabled={offset === 0} onClick={() => { setItems(null); setOffset(Math.max(0, offset - 50)); }} className="text-sm font-medium text-brand-700 disabled:text-text-muted">Newer</button>
        <button disabled={!items || items.length < 50} onClick={() => { setItems(null); setOffset(offset + 50); }} className="text-sm font-medium text-brand-700 disabled:text-text-muted">Older</button>
      </div>
    </div>
  );
}

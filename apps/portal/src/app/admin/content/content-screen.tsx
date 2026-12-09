"use client";

import { useEffect, useState } from "react";
import type { PendingReview } from "@health-aid/types";
import { Alert, Button, EmptyState, PageHeader, Spinner, TextField, formatDateTime } from "@health-aid/ui";
import { adminError, caseHint } from "@/features/admin/admin";
import { api } from "@/lib/api";

const guidelines = [
  "It's about this visit or product, from someone who used it.",
  "No names, phone numbers, addresses or other personal details, the patient's or anyone else's.",
  "No health details that could identify the patient.",
  "No abuse, threats, hate speech, adverts or links.",
];

function Stars({ value }: { value: number }) {
  return (
    <span className="text-amber-500" aria-label={`${value} out of 5`}>
      {"★".repeat(value)}
      <span className="text-border">{"★".repeat(5 - value)}</span>
    </span>
  );
}

/** Reviews from patients with a finished visit or delivered order, checked before anyone else sees them. */
export function ContentScreen() {
  const [items, setItems] = useState<PendingReview[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = () =>
    api.reviews.queue().then(
      (page) => setItems(page.items),
      (caught) => setError(adminError(caught)),
    );
  useEffect(() => {
    let live = true;
    api.reviews.queue().then(
      (page) => live && setItems(page.items),
      (caught) => live && setError(adminError(caught)),
    );
    return () => {
      live = false;
    };
  }, []);

  async function decide(item: PendingReview, state: "published" | "rejected") {
    if (state === "rejected" && !window.confirm("Reject this review? The patient's review won't be shown.")) return;
    setBusy(`${state}-${item.id}`);
    setError(null);
    setNotice(null);
    try {
      await api.reviews.moderate(item.id, item.version, state, reference.trim());
      setNotice(state === "published" ? "Published. It now shows on the clinician's page and counts towards their rating." : "Rejected. It won't be shown.");
      setOpen(null);
      setReference("");
    } catch (caught) {
      setError(
        adminError(caught) === "This record changed in the meantime. It has been reloaded; please check and try again."
          ? "This review was already handled, withdrawn by the patient, or is your own. The list has been reloaded."
          : adminError(caught),
      );
    } finally {
      setBusy(null);
      await reload();
    }
  }

  const subject = (item: PendingReview) =>
    item.product_name ?? ([item.provider_name, item.service_name].filter(Boolean).join(" · ") || "Service no longer listed");

  return (
    <div className="space-y-6">
      <PageHeader title="Content moderation" description="Patient reviews wait here until an administrator publishes or rejects them. Reviews never show the patient's name, and you can't moderate your own." />
      <details className="rounded-2xl bg-surface p-4 text-sm ring-1 ring-border">
        <summary className="cursor-pointer font-medium text-text">What can be published</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-text-muted">
          {guidelines.map((line) => <li key={line}>{line}</li>)}
        </ul>
        <p className="mt-3 text-text-muted">A low rating isn&apos;t a reason to reject. If a review raises a safety concern about care, publish or reject it as usual and raise the concern with the clinical team.</p>
      </details>
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {!items && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading" /></div>
      ) : items && items.length === 0 ? (
        <EmptyState title="Nothing to check" description="New patient reviews appear here." />
      ) : items ? (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
          {items.map((item) => (
            <li key={item.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-start gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-text">{subject(item)}</p>
                  <p className="text-sm text-text-muted"><Stars value={item.rating} /> · sent {formatDateTime(item.created_at)}</p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => { setOpen(open === item.id ? null : item.id); setReference(""); setNotice(null); }}>
                  {open === item.id ? "Close" : "Check"}
                </Button>
              </div>
              <p className="whitespace-pre-line rounded-xl bg-surface-muted p-3 text-sm text-text">{item.body}</p>
              {open === item.id && (
                <div className="space-y-3">
                  <TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} />
                  <div className="flex flex-wrap gap-2">
                    <Button loading={busy === `published-${item.id}`} disabled={reference.trim().length < 3 || busy !== null} onClick={() => void decide(item, "published")}>Publish</Button>
                    <Button variant="secondary" loading={busy === `rejected-${item.id}`} disabled={reference.trim().length < 3 || busy !== null} onClick={() => void decide(item, "rejected")}>Reject</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

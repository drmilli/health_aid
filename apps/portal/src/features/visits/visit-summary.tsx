"use client";

import { useEffect, useState } from "react";
import type { ClinicalArtifact } from "@health-aid/types";
import { Alert, Button } from "@health-aid/ui";
import { CheckIcon } from "@health-aid/ui/icons";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

/**
 * The visit summary the patient will see in their records. Drafts stay private to the clinician;
 * "Share with patient" reviews it, after which it can't be changed. Only possible while the visit is in progress.
 */
export function VisitSummary({ consultationId, active, onShared }: { consultationId: string; active: boolean; onShared: (shared: boolean) => void }) {
  const [summary, setSummary] = useState<ClinicalArtifact | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const shared = summary?.status === "reviewed";

  useEffect(() => {
    let live = true;
    api.clinical.list(consultationId).then((page) => {
      if (!live) return;
      const latest = [...page.items].reverse().find((item) => item.kind === "summary") ?? null;
      setSummary(latest);
      setText(typeof latest?.content.text === "string" ? latest.content.text : "");
      onShared(latest?.status === "reviewed");
    }, () => { /* Shown empty; saving reports errors. */ });
    return () => { live = false; };
  }, [consultationId, onShared]);

  async function save(): Promise<ClinicalArtifact | null> {
    const body = { kind: "summary" as const, content: { text: text.trim() } };
    const next = summary && summary.status === "draft"
      ? await api.clinical.update(consultationId, summary.id, { ...body, version: summary.version })
      : await api.clinical.draft(consultationId, body);
    setSummary(next);
    return next;
  }

  async function run(share: boolean) {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const draft = await save();
      if (share && draft) {
        const reviewed = await api.clinical.review(consultationId, draft.id, draft.version);
        setSummary(reviewed);
        onShared(true);
      } else setSaved(true);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl bg-surface p-4 ring-1 ring-border">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-text">Summary for the patient</p>
        {shared && <span className="inline-flex items-center gap-1 text-xs font-medium text-success-700"><CheckIcon className="size-3.5" />Shared</span>}
      </div>
      <p className="mt-1 text-xs text-text-muted">Plain language: what you found, what to do next, and when to get help. It goes into the patient&apos;s health records once shared, and can&apos;t be edited after.</p>
      <label htmlFor={`summary-${consultationId}`} className="sr-only">Summary</label>
      <textarea id={`summary-${consultationId}`} value={text} onChange={(event) => { setText(event.target.value); setSaved(false); }} disabled={!active || shared || busy} maxLength={10000} rows={7}
        className="mt-3 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-surface-muted" />
      {error && <Alert tone="danger" className="mt-2">{error}</Alert>}
      {!shared && active && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" disabled={busy || !text.trim()} onClick={() => void run(false)}>Save draft</Button>
          <Button size="sm" disabled={busy || !text.trim()} onClick={() => { if (window.confirm("Share this summary with the patient? It can't be changed afterwards.")) void run(true); }}>Share with patient</Button>
          {saved && <span className="text-xs text-text-muted">Draft saved</span>}
        </div>
      )}
      {!active && !shared && <p className="mt-2 text-xs text-text-muted">You can write the summary once the visit has started.</p>}
    </section>
  );
}

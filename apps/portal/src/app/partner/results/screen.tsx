"use client";

import { useState } from "react";
import type { DiagnosticOrder } from "@health-aid/types";
import { Alert, Button, PageHeader, cn } from "@health-aid/ui";
import { field } from "@/features/admin/admin";
import { Empty, Loaded, Pill, Stat, stateText, stateTone, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

function Order({ order, onDone }: { order: DiagnosticOrder; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState("");
  const [critical, setCritical] = useState(false);
  const [escalation, setEscalation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const d = api.diagnostics;

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await work();
      setNotice(done);
      onDone();
    } catch (caught) {
      setError(apiErrorMessage(caught, { CONFLICT: "This test changed in the meantime. It has been reloaded." }));
    } finally {
      setBusy(false);
    }
  }

  async function release() {
    const detail = await d.order(order.id);
    const draft = detail.results.find((r) => r.status === "draft");
    if (!draft) throw new Error("Write the result first.");
    await d.release(order.id, draft.id, detail.version);
  }

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">Test order</span>
        <span className="text-text-muted">booked {when(order.created_at)}</span>
        <Pill tone={stateTone(order.state)}>{stateText(order.state)}</Pill>
        <span className="ml-auto flex gap-2">
          {order.state === "booked" && <Button size="sm" disabled={busy} onClick={() => void run(() => d.receive(order.id, order.version), "Marked as received.")}>Sample received</Button>}
          {order.state === "received" && <Button size="sm" variant="secondary" onClick={() => setOpen((v) => !v)}>{open ? "Close" : "Write result"}</Button>}
          {order.state === "received" && <Button size="sm" disabled={busy} onClick={() => void run(release, "Result released to the patient.")}>Release result</Button>}
        </span>
      </div>
      {open && (
        <div className="space-y-2 rounded-xl bg-surface-muted p-3">
          <textarea className={cn(field, "h-28 py-2")} value={report} onChange={(e) => setReport(e.target.value)} placeholder="Report, in words the patient's clinician can act on" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={critical} onChange={(e) => setCritical(e.target.checked)} /> Critical result: the clinician has been called</label>
          {critical && <input className={field} value={escalation} onChange={(e) => setEscalation(e.target.value)} placeholder="Call reference, e.g. who you spoke to and when" />}
          <Button
            size="sm"
            disabled={busy || !report.trim() || (critical && escalation.trim().length < 3)}
            onClick={() =>
              void run(
                () => d.draft(order.id, { version: order.version, report: report.trim(), values: [], critical, ...(critical ? { escalationReference: escalation.trim() } : {}) }),
                "Result saved as a draft. Check it, then release it.",
              )
            }
          >
            Save result
          </Button>
        </div>
      )}
      {notice && <Alert tone="success" title="Done">{notice}</Alert>}
      {error && <Alert tone="danger" title="Couldn't update the test">{error}</Alert>}
    </li>
  );
}

/** Tests assigned to the signed-in lab clinician: receive the sample, write the result, release it. */
export function ResultsScreen() {
  const state = useLoad(() => api.diagnostics.assigned());
  return (
    <div>
      <PageHeader title="Results upload" description="Tests booked with you. Mark the sample received, write the result, then release it to the patient." />
      <Loaded state={state}>
        {({ items }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Waiting for sample" value={items.filter((o) => o.state === "booked").length} tone={1} />
              <Stat label="Result to write" value={items.filter((o) => o.state === "received").length} tone={3} />
              <Stat label="Released" value={items.filter((o) => o.state === "released").length} tone={0} />
            </div>
            {items.length === 0 ? (
              <Empty title="No tests assigned to you" description="Lab and scan bookings made with your account will appear here." />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {items.map((o) => <Order key={o.id} order={o} onDone={state.reload} />)}
              </ul>
            )}
          </div>
        )}
      </Loaded>
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, PageHeader, TextField, formatNaira } from "@health-aid/ui";
import { caseHint, panel } from "@/features/admin/admin";
import { Empty, Loaded, Stat, useLoad, when } from "@/features/workspace/workspace";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

/** Health Aid's commission and how long partners wait before payout. Each change is a new, recorded rule. */
export function CommissionsScreen() {
  const state = useLoad(() => api.workspace.admin.policies());
  const [percent, setPercent] = useState("10");
  const [days, setDays] = useState("7");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pct = Number(percent);
  const delay = Number(days);
  const valid = Number.isFinite(pct) && pct >= 0 && pct <= 100 && Number.isInteger(delay) && delay >= 0 && delay <= 365 && reference.trim().length >= 3;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.workspace.admin.savePolicy({ commissionBps: Math.round(pct * 100), settlementDelayDays: delay, evidenceReference: reference.trim() });
      setReference("");
      setNotice("Saved. New payments use this rule; earlier payouts keep the rule they were made under.");
      state.reload();
    } catch (caught) {
      setError(apiErrorMessage(caught, { FORBIDDEN: "Changing commission needs finance access." }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Commissions" description="Health Aid's share of each payment, and how many days partners wait before their payout can be approved." />
      <Loaded state={state}>
        {({ items, totals }) => {
          const current = items[0];
          return (
            <div className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-4">
                <Stat label="Current commission" value={current ? `${current.commissionBps / 100}%` : "Not set"} hint={current ? `Payout after ${current.settlementDelayDays} days` : "Payments can't be taken until this is set"} tone={0} />
                <Stat label="Payments handled" value={formatNaira(totals.grossMinor)} tone={3} />
                <Stat label="Commission earned" value={formatNaira(totals.commissionMinor)} tone={2} />
                <Stat label="Owed to partners" value={formatNaira(totals.owedMinor)} tone={1} />
              </div>
              <form onSubmit={submit} className={`${panel} space-y-4`}>
                <h2 className="font-semibold">Set a new rule</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  <TextField label="Commission (%)" value={percent} onChange={(e) => setPercent(e.target.value)} inputMode="decimal" />
                  <TextField label="Days before payout" value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" />
                  <TextField label="Case reference" hint={caseHint} value={reference} onChange={(e) => setReference(e.target.value)} />
                </div>
                {error && <Alert tone="danger" title="Couldn't save">{error}</Alert>}
                {notice && <Alert tone="success" title="Saved">{notice}</Alert>}
                <Button type="submit" disabled={busy || !valid}>Save rule</Button>
              </form>
              <section className="space-y-2">
                <h2 className="font-semibold">History</h2>
                {items.length === 0 ? <Empty title="No rules yet" /> : (
                  <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                    {items.map((p, n) => (
                      <li key={p.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                        <span className="font-semibold">{p.commissionBps / 100}%</span>
                        <span>payout after {p.settlementDelayDays} days</span>
                        {n === 0 && <span className="rounded-full bg-accent-300/40 px-2 py-0.5 text-xs font-semibold">In use</span>}
                        <span className="ml-auto text-xs text-text-muted">{when(p.createdAt)} · {p.createdBy ?? "—"} · {p.evidenceReference}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          );
        }}
      </Loaded>
    </div>
  );
}

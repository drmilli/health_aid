"use client";

import { useState } from "react";
import { Badge, Panel, btn, btnDanger, btnSecondary } from "@/components/kit";
import { disputes, naira } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export function DisputesScreen() {
  const [rows, setRows] = useState(disputes.map((row) => ({ ...row, status: row.status as string, outcome: "" })));
  const set = (id: string, status: string, outcome: string) => setRows((current) => current.map((row) => (row.id === id ? { ...row, status, outcome } : row)));
  return (
    <div className="space-y-4">
      {rows.map((row) => (
        <Panel key={row.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-brand-900">{row.reason}</p>
              <p className="text-sm text-text-muted">{row.id} · {row.ref} · {row.patient} vs {row.partner} · opened {row.age} ago</p>
            </div>
            <Badge tone={statusOf(row.status).tone}>{statusOf(row.status).label}</Badge>
          </div>
          <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
            <div className="rounded-xl bg-surface-muted p-3"><p className="text-xs text-text-muted">Disputed amount</p><p className="font-semibold">{naira(row.amountKobo)}</p></div>
            <div className="rounded-xl bg-surface-muted p-3"><p className="text-xs text-text-muted">Partner policy</p><p>Full refund for missing items or no-shows</p></div>
            <div className="rounded-xl bg-surface-muted p-3"><p className="text-xs text-text-muted">Evidence</p><p>Patient message · partner response</p></div>
          </div>
          {row.outcome ? (
            <p className="mt-4 text-sm font-medium text-success-700">{row.outcome}</p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => set(row.id, "resolved", `Full refund of ${naira(row.amountKobo)} issued (sample).`)} className={btn}>Full refund</button>
              <button type="button" onClick={() => set(row.id, "resolved", "Partial refund issued (sample).")} className={btnSecondary}>Partial refund</button>
              <button type="button" onClick={() => set(row.id, "escalated", "")} className={btnSecondary}>Escalate</button>
              <button type="button" onClick={() => set(row.id, "resolved", "Closed without refund (sample).")} className={btnDanger}>Decline</button>
            </div>
          )}
        </Panel>
      ))}
    </div>
  );
}

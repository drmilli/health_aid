"use client";

import { useState } from "react";
import { CheckIcon, FileIcon } from "@health-aid/ui/icons";
import { Badge, Field, Panel, btn, btnDanger, btnSecondary, input } from "@/components/kit";
import { verificationQueue } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

const riskTone = { low: "success", medium: "warning", high: "danger" } as const;

export function VerificationScreen() {
  const [rows, setRows] = useState(verificationQueue.map((row) => ({ ...row, status: row.status as string })));
  const [selected, setSelected] = useState(rows[0]!.id);
  const [checked, setChecked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const item = rows.find((row) => row.id === selected)!;
  const allChecked = item.docs.every((doc) => checked.includes(`${item.id}:${doc}`));
  const decide = (status: string) => setRows((current) => current.map((row) => (row.id === selected ? { ...row, status } : row)));

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
      <Panel padded={false}>
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id}>
              <button type="button" onClick={() => setSelected(row.id)} aria-current={row.id === selected} className={`flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left text-sm hover:bg-surface-muted ${row.id === selected ? "bg-brand-50/60" : ""}`}>
                <span className="min-w-0 flex-1"><span className="block font-medium">{row.name}</span><span className="text-xs text-text-muted">{row.type} · {row.submitted}</span></span>
                <Badge tone={riskTone[row.risk as keyof typeof riskTone]}>{row.risk} risk</Badge>
                <Badge tone={statusOf(row.status).tone}>{statusOf(row.status).label}</Badge>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title={item.name} action={<span className="font-mono text-xs text-text-muted">{item.id}</span>}>
        <p className="text-sm text-text-muted">{item.type}</p>
        <h3 className="mb-2 mt-4 text-sm font-semibold">Document checklist</h3>
        <ul className="space-y-2">
          {item.docs.map((doc) => {
            const key = `${item.id}:${doc}`;
            return (
              <li key={doc} className="flex items-center gap-3 rounded-xl p-3 text-sm ring-1 ring-border">
                <FileIcon className="size-4 text-brand-500" />
                <span className="flex-1">{doc}</span>
                <button type="button" className="text-xs font-semibold text-brand-700">View</button>
                <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={checked.includes(key)} onChange={(event) => setChecked((current) => (event.target.checked ? [...current, key] : current.filter((value) => value !== key)))} className="size-4 accent-brand-600" />Checked</label>
              </li>
            );
          })}
        </ul>
        {item.type.startsWith("Provider") && <p className="mt-3 rounded-xl bg-surface-muted p-3 text-xs text-text-muted">Confirm the licence with the issuing council register for this specialty, and set a re-validation date.</p>}
        <div className="mt-4"><Field label="Decision note"><textarea rows={3} className={`${input} h-auto py-2`} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Visible to the applicant if you request info or reject" /></Field></div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={!allChecked} onClick={() => decide("approved")} className={btn}><CheckIcon className="size-4" />Approve</button>
          <button type="button" disabled={!note} onClick={() => decide("info_requested")} className={btnSecondary}>Request info</button>
          <button type="button" disabled={!note} onClick={() => decide("rejected")} className={btnDanger}>Reject</button>
        </div>
        <p className="mt-3 text-xs text-text-muted">Approval needs every document checked. Rejections and info requests need a note.</p>
      </Panel>
    </div>
  );
}

"use client";

import { useState } from "react";
import { PlusIcon, TrashIcon, UploadIcon } from "@health-aid/ui/icons";
import { Badge, Field, Panel, btn, btnDanger, btnSecondary, input } from "@/components/kit";

const pending = [
  { id: "BK-3198", patient: "O. Demo", test: "Fasting blood glucose", due: "Due in 2 h" },
  { id: "BK-3202", patient: "T. Sample", test: "Malaria parasite test", due: "Due in 5 h" },
  { id: "BK-3185", patient: "R. Example", test: "Chest X-ray", due: "Due tomorrow" },
];

export function ResultsScreen() {
  const [selected, setSelected] = useState(pending[0]!.id);
  const [file, setFile] = useState<string | null>(null);
  const [values, setValues] = useState([{ name: "Fasting blood glucose", value: "", unit: "mg/dL", low: "70", high: "99" }]);
  const [released, setReleased] = useState<string[]>([]);
  const booking = pending.find((item) => item.id === selected)!;

  return (
    <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
      <Panel title="Awaiting results" padded>
        <ul className="space-y-2">
          {pending.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => { setSelected(item.id); setFile(null); }} aria-current={item.id === selected} className={`w-full rounded-xl p-3 text-left text-sm ring-1 ${item.id === selected ? "bg-brand-50 ring-brand-300" : "ring-border hover:bg-surface-muted"}`}>
                <span className="flex items-center justify-between"><span className="font-medium">{item.test}</span>{released.includes(item.id) ? <Badge tone="success">Released</Badge> : <Badge tone="warning">{item.due}</Badge>}</span>
                <span className="text-xs text-text-muted">{item.id} · {item.patient}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title={`${booking.test} · ${booking.id}`}>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-brand-200 p-5 hover:bg-brand-50/50">
          <UploadIcon className="size-[22px] shrink-0 text-brand-700" />
          <span className="text-sm"><span className="block font-medium text-brand-900">{file ?? "Upload signed report (PDF)"}</span><span className="text-xs text-text-muted">For imaging, add the report and the image viewer link below.</span></span>
          <input type="file" accept="application/pdf" className="sr-only" onChange={(event) => setFile(event.target.files?.[0]?.name ?? null)} />
        </label>
        <h3 className="mb-2 mt-6 text-sm font-semibold">Structured values</h3>
        <div className="space-y-2">
          {values.map((row, index) => (
            <div key={index} className="grid grid-cols-2 gap-2 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
              <Field label="Analyte"><input className={input} value={row.name} onChange={(event) => setValues((current) => current.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)))} /></Field>
              <Field label="Value"><input className={input} inputMode="decimal" value={row.value} onChange={(event) => setValues((current) => current.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)))} /></Field>
              <Field label="Unit"><input className={input} value={row.unit} onChange={(event) => setValues((current) => current.map((item, i) => (i === index ? { ...item, unit: event.target.value } : item)))} /></Field>
              <Field label="Range low"><input className={input} value={row.low} onChange={(event) => setValues((current) => current.map((item, i) => (i === index ? { ...item, low: event.target.value } : item)))} /></Field>
              <Field label="Range high"><input className={input} value={row.high} onChange={(event) => setValues((current) => current.map((item, i) => (i === index ? { ...item, high: event.target.value } : item)))} /></Field>
              <button type="button" aria-label="Remove row" onClick={() => setValues((current) => current.filter((_, i) => i !== index))} className={`${btnDanger} self-end`}><TrashIcon className="size-4" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setValues((current) => [...current, { name: "", value: "", unit: "", low: "", high: "" }])} className={`${btnSecondary} mt-3`}><PlusIcon className="size-4" />Add value</button>
        <Field label="Image viewer link (imaging only)"><input className={`${input} mt-1`} placeholder="https://" /></Field>
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <button type="button" disabled={!file} onClick={() => setReleased((current) => [...current, booking.id])} className={btn}>Release to patient</button>
          <p className="text-xs text-text-muted">Released results go to the patient&apos;s records with a discreet notification. Reports are stored encrypted.</p>
        </div>
      </Panel>
    </div>
  );
}

"use client";

import { useState } from "react";
import { FileIcon, ShieldCheck } from "@health-aid/ui/icons";
import { Badge, Field, Panel, btn, btnDanger, btnSecondary, input } from "@/components/kit";
import { naira, partnerOrders } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

type Row = { id: string; patient: string; items: string; rx: string; fulfilment: string; status: string; totalKobo: number };

export function OrdersScreen() {
  const [rows, setRows] = useState<Row[]>(partnerOrders.map((row) => ({ ...row })));
  const [selected, setSelected] = useState<string>(rows[0]!.id);
  const [substitute, setSubstitute] = useState("");
  const order = rows.find((row) => row.id === selected)!;
  const update = (status: string) => setRows((current) => current.map((row) => (row.id === selected ? { ...row, status } : row)));

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <Panel padded={false}>
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id}>
              <button type="button" onClick={() => setSelected(row.id)} aria-current={row.id === selected} className={`flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left text-sm hover:bg-surface-muted ${row.id === selected ? "bg-brand-50/60" : ""}`}>
                <span className="w-full font-mono text-xs text-text-muted sm:w-20 sm:text-text">{row.id}</span>
                <span className="min-w-0 flex-1 basis-48"><span className="block truncate font-medium">{row.items}</span><span className="text-xs text-text-muted">{row.patient} · {row.fulfilment} · {row.rx}</span></span>
                <span className="font-medium">{naira(row.totalKobo)}</span>
                <Badge tone={statusOf(row.status).tone}>{statusOf(row.status).label}</Badge>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title={`Order ${order.id}`} action={<Badge tone={statusOf(order.status).tone}>{statusOf(order.status).label}</Badge>}>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-text-muted">Items</dt><dd className="text-right">{order.items}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Fulfilment</dt><dd>{order.fulfilment}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Total</dt><dd className="font-semibold">{naira(order.totalKobo)}</dd></div>
        </dl>
        {order.rx !== "Not required" && (
          <div className="mt-4 rounded-xl bg-surface-muted p-3 text-sm">
            <p className="flex items-center gap-2 font-medium"><FileIcon className="size-4 text-brand-500" />Prescription: {order.rx}</p>
            <p className="mt-1 text-xs text-text-muted">Patient allergies shared with consent: Penicillin (sample). Check before approving.</p>
          </div>
        )}
        {order.status === "pharmacist_review" ? (
          <div className="mt-4 space-y-3">
            <Field label="Suggest a substitute (optional)" hint="The patient must approve before you dispatch."><input className={input} value={substitute} onChange={(event) => setSubstitute(event.target.value)} placeholder="Product and reason" /></Field>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => update("packing")} className={btn}><ShieldCheck className="size-4" />Approve prescription</button>
              {substitute && <button type="button" onClick={() => setSubstitute("")} className={btnSecondary}>Send substitution</button>}
              <button type="button" onClick={() => update("rejected")} className={btnDanger}>Reject</button>
            </div>
            <p className="text-xs text-text-muted">Approval is recorded with your pharmacist licence number in the audit log.</p>
          </div>
        ) : order.status === "packing" ? (
          <button type="button" onClick={() => update("out_for_delivery")} className={`${btn} mt-4`}>Mark dispatched</button>
        ) : order.status === "out_for_delivery" ? (
          <button type="button" onClick={() => update("delivered")} className={`${btn} mt-4`}>Mark delivered</button>
        ) : null}
      </Panel>
    </div>
  );
}

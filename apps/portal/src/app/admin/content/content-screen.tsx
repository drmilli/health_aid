"use client";

import { useState } from "react";
import { AlertIcon } from "@health-aid/ui/icons";
import { Badge, Panel, btn, btnDanger, btnSecondary } from "@/components/kit";
import { moderationQueue } from "@/features/sample/data";

export function ContentScreen() {
  const [rows, setRows] = useState(moderationQueue.map((row) => ({ ...row, status: row.status as string })));
  const decide = (id: string, status: string) => setRows((current) => current.map((row) => (row.id === id ? { ...row, status } : row)));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {rows.map((row) => (
        <Panel key={row.id}>
          <div className="flex items-center justify-between gap-2"><Badge tone="violet">{row.kind}</Badge><span className="font-mono text-xs text-text-muted">{row.id}</span></div>
          <p className="mt-3 font-semibold text-brand-900">{row.subject}</p>
          <p className="mt-1 rounded-xl bg-surface-muted p-3 text-sm italic text-text">&ldquo;{row.excerpt}&rdquo;</p>
          <p className="mt-3 flex items-center gap-2 text-sm text-amber-800"><AlertIcon className="size-4" />{row.flag}</p>
          {row.status === "pending" ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => decide(row.id, "approved")} className={btn}>Approve</button>
              <button type="button" onClick={() => decide(row.id, "edit_requested")} className={btnSecondary}>Request edit</button>
              <button type="button" onClick={() => decide(row.id, "removed")} className={btnDanger}>Remove</button>
            </div>
          ) : (
            <p className="mt-4 text-sm font-medium capitalize text-success-700">{row.status.replace("_", " ")}</p>
          )}
        </Panel>
      ))}
    </div>
  );
}

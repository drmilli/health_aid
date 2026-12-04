"use client";

import { useState } from "react";
import { cn } from "@health-aid/ui";
import { Badge, Panel, Table, Td, btnGhost } from "@/components/kit";
import { partnerBookings } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

const next: Record<string, { label: string; to: string } | undefined> = {
  confirmed: { label: "Check in", to: "checked_in" },
  checked_in: { label: "Sample taken", to: "result_pending" },
  collector_en_route: { label: "Mark collected", to: "result_pending" },
  result_pending: { label: "Upload result", to: "completed" },
};

export function BookingsScreen() {
  const [rows, setRows] = useState(partnerBookings.map((row) => ({ ...row, status: row.status as string })));
  const [filter, setFilter] = useState<"all" | "today" | "pending">("all");
  const visible = rows.filter((row) => filter === "all" || (filter === "today" ? row.when.startsWith("Today") : row.status === "result_pending"));
  return (
    <Panel padded={false} className="pb-2">
      <div className="flex gap-1 px-5 pt-5">
        {(["all", "today", "pending"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", filter === value ? "bg-brand-900 text-white" : "text-text-muted hover:bg-surface-muted")}>
            {value === "all" ? "All" : value === "today" ? "Today" : "Results pending"}
          </button>
        ))}
      </div>
      <div className="mt-4 px-5">
        <Table head={["Reference", "Patient", "Service", "When", "Where", "Status", ""]} caption="Bookings">
          {visible.map((row) => {
            const action = next[row.status];
            return (
              <tr key={row.id}>
                <Td className="font-mono text-xs">{row.id}</Td>
                <Td>{row.patient}</Td>
                <Td className="font-medium">{row.service}</Td>
                <Td>{row.when}</Td>
                <Td>{row.mode}</Td>
                <Td><Badge tone={statusOf(row.status).tone}>{statusOf(row.status).label}</Badge></Td>
                <Td className="text-right">{action && <button type="button" onClick={() => setRows((current) => current.map((item) => (item.id === row.id ? { ...item, status: action.to } : item)))} className={btnGhost}>{action.label}</button>}</Td>
              </tr>
            );
          })}
        </Table>
      </div>
      <p className="px-5 py-3 text-xs text-text-muted">Patients are shown by initials. Full details appear only for bookings assigned to your organisation.</p>
    </Panel>
  );
}

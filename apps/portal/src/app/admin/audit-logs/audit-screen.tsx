"use client";

import { useState } from "react";
import { DownloadIcon, SearchIcon } from "@health-aid/ui/icons";
import { Panel, Table, Td, btnSecondary } from "@/components/kit";
import { auditLogs } from "@/features/sample/data";

export function AuditScreen() {
  const [query, setQuery] = useState("");
  const visible = auditLogs.filter((row) => `${row.actor} ${row.action} ${row.target}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-border px-3 text-sm"><SearchIcon className="size-4 text-text-muted" /><span className="sr-only">Filter logs</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Actor, action or target" className="w-full bg-transparent outline-none" /></label>
        <button type="button" className={btnSecondary}><DownloadIcon className="size-4" />Export</button>
      </div>
      <Table head={["Time", "Actor", "Action", "Target", "Source"]} caption="Audit log">
        {visible.map((row, index) => (
          <tr key={index}>
            <Td className="text-text-muted">{row.at}</Td>
            <Td className="font-medium">{row.actor}</Td>
            <Td>{row.action}</Td>
            <Td className="font-mono text-xs">{row.target}</Td>
            <Td className="text-text-muted">{row.ip}</Td>
          </tr>
        ))}
      </Table>
    </Panel>
  );
}

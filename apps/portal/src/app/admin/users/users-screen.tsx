"use client";

import { useState } from "react";
import { SearchIcon } from "@health-aid/ui/icons";
import { Badge, Panel, Table, Td, btnDanger, btnGhost } from "@/components/kit";
import { users } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export function UsersScreen() {
  const [rows, setRows] = useState(users.map((row) => ({ ...row })));
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("All");
  const visible = rows.filter((row) => (role === "All" || row.role === role) && `${row.name} ${row.id}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-border px-3 text-sm"><SearchIcon className="size-4 text-text-muted" /><span className="sr-only">Search users</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or ID" className="w-full bg-transparent outline-none" /></label>
        <select aria-label="Role" value={role} onChange={(event) => setRole(event.target.value)} className="h-10 rounded-xl border border-border bg-surface px-3 text-sm">{["All", "Patient", "Provider", "Partner admin", "Support"].map((value) => <option key={value}>{value}</option>)}</select>
      </div>
      <Table head={["ID", "Name", "Role", "Joined", "MFA", "Status", ""]} caption="Users">
        {visible.map((row) => (
          <tr key={row.id}>
            <Td className="font-mono text-xs">{row.id}</Td>
            <Td className="font-medium">{row.name}</Td>
            <Td>{row.role}</Td>
            <Td>{row.joined}</Td>
            <Td>{row.mfa}</Td>
            <Td><Badge tone={statusOf(row.status).tone}>{statusOf(row.status).label}</Badge></Td>
            <Td className="text-right">
              <button type="button" className={btnGhost}>View</button>
              {row.status === "active" ? (
                <button type="button" onClick={() => setRows((current) => current.map((item) => (item.id === row.id ? { ...item, status: "suspended" } : item)))} className={btnDanger}>Suspend</button>
              ) : (
                <button type="button" onClick={() => setRows((current) => current.map((item) => (item.id === row.id ? { ...item, status: "active" } : item)))} className={btnGhost}>Reinstate</button>
              )}
            </Td>
          </tr>
        ))}
      </Table>
    </Panel>
  );
}

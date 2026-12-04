"use client";

import { useState } from "react";
import { Badge, Panel, Table, Td, btn, btnGhost, input } from "@/components/kit";
import { commissionRules, naira } from "@/features/sample/data";

export function CommissionsScreen() {
  const [rules, setRules] = useState(commissionRules.map((rule) => ({ ...rule, pending: null as number | null })));
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const example = 1000000;
  return (
    <Panel>
      <Table head={["Category", "Rate", `On a ${naira(example)} sale`, "Notes", ""]} caption="Commission rules">
        {rules.map((rule) => (
          <tr key={rule.category}>
            <Td className="font-medium">{rule.category}</Td>
            <Td>
              {editing === rule.category ? (
                <form className="flex items-center gap-1" onSubmit={(event) => { event.preventDefault(); const rate = Number(value); if (rate >= 0 && rate <= 50) setRules((current) => current.map((item) => (item.category === rule.category ? { ...item, pending: rate } : item))); setEditing(null); }}>
                  <input autoFocus aria-label="Rate percent" className={`${input} h-8 w-16`} value={value} onChange={(event) => setValue(event.target.value.replace(/[^\d.]/g, ""))} />%
                  <button type="submit" className={btnGhost}>Propose</button>
                </form>
              ) : (
                <span>{rule.rate}%{rule.pending !== null && <Badge tone="warning" className="ml-2">{rule.pending}% awaiting approval</Badge>}</span>
              )}
            </Td>
            <Td>{naira(Math.round((example * rule.rate) / 100))} fee · partner gets {naira(Math.round(example * (1 - rule.rate / 100)))}</Td>
            <Td className="text-text-muted">{rule.note}</Td>
            <Td className="text-right"><button type="button" onClick={() => { setEditing(rule.category); setValue(String(rule.rate)); }} className={btnGhost}>Change</button></Td>
          </tr>
        ))}
      </Table>
      {rules.some((rule) => rule.pending !== null) && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <span className="flex-1">Proposed changes need approval by another Finance admin.</span>
          <button type="button" onClick={() => setRules((current) => current.map((rule) => (rule.pending !== null ? { ...rule, rate: rule.pending, pending: null } : rule)))} className={btn}>Approve as second admin (demo)</button>
        </div>
      )}
    </Panel>
  );
}

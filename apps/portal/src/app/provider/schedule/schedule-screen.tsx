"use client";

import { useState } from "react";
import { cn } from "@health-aid/ui";
import { Badge, Field, Panel, btn, input } from "@/components/kit";
import { todayAppointments } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function ScheduleScreen() {
  const [hours, setHours] = useState(days.map((day, index) => ({ day, on: index < 5, start: "09:00", end: "17:00" })));
  const [onDemand, setOnDemand] = useState(true);
  const [formats, setFormats] = useState({ Video: true, Audio: true, Chat: true });
  const [length, setLength] = useState("30");

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <Panel title="Weekly hours">
          <ul className="divide-y divide-border">
            {hours.map((row, index) => (
              <li key={row.day} className="flex flex-wrap items-center gap-3 py-2.5">
                <label className="flex w-36 items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={row.on} onChange={(event) => setHours((current) => current.map((item, i) => (i === index ? { ...item, on: event.target.checked } : item)))} className="size-4 accent-brand-600" />{row.day}
                </label>
                {row.on ? (
                  <div className="flex items-center gap-2 text-sm">
                    <input type="time" aria-label={`${row.day} start`} value={row.start} onChange={(event) => setHours((current) => current.map((item, i) => (i === index ? { ...item, start: event.target.value } : item)))} className={`${input} h-9 w-32`} />
                    <span className="text-text-muted">to</span>
                    <input type="time" aria-label={`${row.day} end`} value={row.end} onChange={(event) => setHours((current) => current.map((item, i) => (i === index ? { ...item, end: event.target.value } : item)))} className={`${input} h-9 w-32`} />
                  </div>
                ) : <span className="text-sm text-text-muted">Unavailable</span>}
              </li>
            ))}
          </ul>
          <button type="button" className={`${btn} mt-4`}>Save hours (preview)</button>
        </Panel>
        <Panel title="Today">
          <ul className="divide-y divide-border">
            {todayAppointments.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="w-12 font-semibold">{item.time}</span>
                <span className="flex-1">{item.patient} · {item.format}</span>
                <Badge tone={statusOf(item.status).tone}>{statusOf(item.status).label}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="space-y-6">
        <Panel title="On-demand">
          <button type="button" role="switch" aria-checked={onDemand} onClick={() => setOnDemand((value) => !value)} className={cn("flex w-full items-center justify-between rounded-xl p-3 text-sm font-medium", onDemand ? "bg-success-50 text-success-700" : "bg-surface-muted text-text-muted")}>
            {onDemand ? "Accepting on-demand patients" : "On-demand paused"}
            <span className={cn("h-6 w-11 rounded-full p-0.5 transition", onDemand ? "bg-success-700" : "bg-border")}><span className={cn("block size-5 rounded-full bg-white transition", onDemand && "translate-x-5")} /></span>
          </button>
        </Panel>
        <Panel title="Consultation settings">
          <p className="mb-2 text-sm font-medium">Formats you offer</p>
          <div className="flex gap-2">
            {(Object.keys(formats) as (keyof typeof formats)[]).map((key) => (
              <label key={key} className={cn("cursor-pointer rounded-xl border px-3 py-1.5 text-sm", formats[key] ? "border-brand-900 bg-brand-900 text-white" : "border-border")}>
                <input type="checkbox" className="sr-only" checked={formats[key]} onChange={(event) => setFormats({ ...formats, [key]: event.target.checked })} />{key}
              </label>
            ))}
          </div>
          <div className="mt-4"><Field label="Slot length (minutes)"><select className={input} value={length} onChange={(event) => setLength(event.target.value)}><option>15</option><option>20</option><option>30</option><option>45</option></select></Field></div>
          <p className="mt-3 text-xs text-text-muted">Your fee is set during verification and changed through Health Aid support.</p>
        </Panel>
      </div>
    </div>
  );
}

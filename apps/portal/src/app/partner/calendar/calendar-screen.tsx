"use client";

import { useState } from "react";
import { cn } from "@health-aid/ui";
import { Badge, Panel, btnSecondary } from "@/components/kit";

const days = ["Mon 7", "Tue 8", "Wed 9", "Thu 10", "Fri 11", "Sat 12"];
const times = ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
type Cell = "open" | "booked" | "closed";

function initial(): Record<string, Cell> {
  const grid: Record<string, Cell> = {};
  days.forEach((day, d) => times.forEach((time, t) => {
    grid[`${day}-${time}`] = (d * 7 + t * 3) % 9 === 0 ? "booked" : d === 5 && t > 5 ? "closed" : t === 5 ? "closed" : "open";
  }));
  return grid;
}

export function CalendarScreen() {
  const [grid, setGrid] = useState(initial);
  const [mode, setMode] = useState<"center" | "home">("center");
  const toggle = (key: string) => setGrid((current) => (current[key] === "booked" ? current : { ...current, [key]: current[key] === "open" ? "closed" : "open" }));
  const open = Object.values(grid).filter((cell) => cell === "open").length;

  return (
    <Panel
      title="Week of 7 December"
      action={
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-surface-muted p-1 text-xs font-medium">
            {(["center", "home"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={cn("rounded-lg px-3 py-1.5", mode === value ? "bg-surface text-text ring-1 ring-border" : "text-text-muted")}>{value === "center" ? "At centre" : "Home collection"}</button>
            ))}
          </div>
          <button type="button" className={btnSecondary}>Copy last week</button>
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-brand-100 ring-1 ring-brand-300" />Open</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-brand-600" />Booked</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-surface-muted ring-1 ring-border" />Closed</span>
        <Badge tone="brand" className="ml-auto">{open} open slots</Badge>
      </div>
      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[640px] border-separate border-spacing-1 text-xs">
          <thead><tr><th scope="col" className="w-14" />{days.map((day) => <th key={day} scope="col" className="pb-1 font-medium text-text-muted">{day}</th>)}</tr></thead>
          <tbody>
            {times.map((time) => (
              <tr key={time}>
                <th scope="row" className="pr-2 text-right font-normal text-text-muted">{time}</th>
                {days.map((day) => {
                  const key = `${day}-${time}`;
                  const cell = grid[key];
                  return (
                    <td key={key}>
                      <button type="button" onClick={() => toggle(key)} disabled={cell === "booked"} aria-label={`${day} ${time}: ${cell}`}
                        className={cn("h-8 w-full rounded-lg transition", cell === "open" && "bg-brand-100 ring-1 ring-brand-300 hover:bg-brand-200", cell === "booked" && "cursor-not-allowed bg-brand-600 text-[10px] font-medium text-white", cell === "closed" && "bg-surface-muted ring-1 ring-border hover:bg-border")}>
                        {cell === "booked" ? "Booked" : ""}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-text-muted">Click a slot to open or close it. Booked slots can only be moved by rescheduling the booking.</p>
    </Panel>
  );
}

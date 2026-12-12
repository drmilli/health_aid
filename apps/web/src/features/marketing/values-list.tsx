"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@health-aid/ui";
import { PillLink } from "./pill-link";

export interface ValueItem {
  name: string;
  body: string;
}

/** Interactive values list: hover, focus or click a value to read about it. */
export function ValuesList({ items, thumbnail }: { items: ValueItem[]; thumbnail: ReactNode }) {
  const [active, setActive] = useState(1);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-brand-700">Our values</span>
        <span className="tabular-nums text-text-muted" aria-hidden="true">
          {String(active + 1).padStart(2, "0")}/{String(items.length).padStart(2, "0")}
        </span>
      </div>
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {items.map((item, index) => {
          const selected = index === active;
          return (
            <li key={item.name} className="flex items-start justify-between gap-4">
              <button
                type="button"
                aria-expanded={selected}
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                className="flex-1 py-3.5 text-left"
              >
                <span
                  className={cn(
                    "block transition-all",
                    selected ? "text-xl font-medium text-brand-600" : "text-lg text-text-muted/80 hover:text-text",
                  )}
                >
                  {item.name}
                </span>
                {selected && <span className="mt-1.5 block max-w-xs text-sm leading-relaxed text-text-muted">{item.body}</span>}
              </button>
              {selected && <div className="hidden shrink-0 py-3 sm:block">{thumbnail}</div>}
            </li>
          );
        })}
      </ul>
      <PillLink href="/sign-in" tone="dark" className="mt-8 self-start">Book appointment</PillLink>
    </div>
  );
}

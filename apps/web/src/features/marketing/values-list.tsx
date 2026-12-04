"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "@health-aid/ui";
import { ArrowRight } from "./icons";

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
      <Link
        href="/sign-in"
        className="group mt-8 inline-flex items-center gap-3 self-start rounded-full bg-brand-600 py-1.5 pl-5 pr-1.5 text-sm font-medium text-white transition hover:bg-brand-700"
      >
        Book appointment
        <span className="grid size-8 place-items-center rounded-full bg-white text-brand-700 transition-transform group-hover:translate-x-0.5">
          <ArrowRight className="size-4" />
        </span>
      </Link>
    </div>
  );
}

import Link from "next/link";
import { cn } from "@health-aid/ui";
import { specialties } from "./specialties";

/** Horizontally scrolling specialty filter chips, linking to search. */
export function SpecialtyChips({ active, limit }: { active?: string; limit?: number }) {
  const items = limit ? specialties.slice(0, limit) : specialties;
  const chip = (href: string, label: string, selected: boolean) => (
    <li key={href} className="shrink-0">
      <Link
        href={href}
        aria-current={selected ? "page" : undefined}
        className={cn(
          "block rounded-full border px-4 py-2 text-sm transition",
          selected
            ? "border-brand-900 bg-brand-900 font-medium text-white"
            : "border-border bg-surface text-text hover:border-brand-300",
        )}
      >
        {label}
      </Link>
    </li>
  );
  return (
    <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
      {chip("/search", "All", !active)}
      {items.map((item) => chip(`/search?specialty=${item.slug}`, item.short, active === item.slug))}
    </ul>
  );
}

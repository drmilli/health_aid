import Link from "next/link";
import { cn } from "@health-aid/ui";
import { ChevronDown } from "@/components/app/icons";
import {
  popularSpecialtySlugs,
  specialties,
  specialtyBySlug,
  specialtyGroups,
  specialtyMatches,
  type SpecialtyGroup,
  type SpecialtyOption,
} from "./specialties";

/** One palette tint per group, so the long list is easy to scan. */
const groupTint: Record<SpecialtyGroup, string> = {
  everyday: "bg-accent-300/45 hover:bg-accent-300/70",
  "women-children": "bg-peach-200/60 hover:bg-peach-200",
  "brain-mind": "bg-olive-200/60 hover:bg-olive-200",
  "heart-blood": "bg-coral-100 hover:bg-coral-100/70",
  organs: "bg-sun-100 hover:bg-peach-200/60",
  senses: "bg-sky-100 hover:bg-sky-100/70",
  bones: "bg-olive-100 hover:bg-olive-200/60",
  surgery: "bg-brand-100 hover:bg-brand-200/70",
  tests: "bg-cream ring-1 ring-border hover:bg-brand-50",
};

function href(item: SpecialtyOption) {
  return `/search?specialty=${item.slug}`;
}

/** "Dermatology" on one line, "(skin)" under it. */
export function SpecialtyTile({ item, className }: { item: SpecialtyOption; className?: string }) {
  return (
    <Link
      href={href(item)}
      className={cn("group flex h-full flex-col items-start gap-2.5 rounded-3xl p-3 transition sm:min-h-[72px] sm:flex-row sm:items-center sm:gap-3", groupTint[item.group], className)}
    >
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white text-[20px] shadow-sm sm:size-11 sm:text-[22px]">
        {item.emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[14px] font-semibold leading-snug text-text">{item.medical}</span>
        <span className="block text-[12.5px] leading-snug text-text-muted">({item.common})</span>
      </span>
    </Link>
  );
}

function TileGrid({ items }: { items: SpecialtyOption[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.slug}>
          <SpecialtyTile item={item} />
        </li>
      ))}
    </ul>
  );
}

/** The chosen specialty, with a way back to the full list. */
export function ActiveSpecialty({ slug }: { slug: string }) {
  const item = specialtyBySlug(slug);
  if (!item) return null;
  return (
    <div className={cn("flex items-center gap-3 rounded-3xl p-3.5", groupTint[item.group])}>
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-2xl shadow-sm">{item.emoji}</span>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-text-muted">Specialty</p>
        <p className="font-semibold leading-snug text-text">
          {item.medical} <span className="font-normal text-text-muted">({item.common})</span>
        </p>
      </div>
      <Link href="/search" className="shrink-0 rounded-full bg-brand-950 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-900">
        Change
      </Link>
    </div>
  );
}

/** Specialties whose names or keywords match the search, shown above the doctors. */
export function MatchingSpecialties({ query }: { query: string }) {
  const found = specialties.filter((item) => specialtyMatches(item, query)).slice(0, 8);
  if (!found.length) return null;
  return (
    <section aria-labelledby="matching-specialties">
      <h2 id="matching-specialties" className="mb-2.5 text-sm font-semibold text-text">
        Specialties matching “{query.trim()}”
      </h2>
      <TileGrid items={found} />
    </section>
  );
}

/** Popular specialties, then every specialty in groups that open on tap. */
export function SpecialtyBrowser() {
  const popular = popularSpecialtySlugs.map((slug) => specialtyBySlug(slug)).filter((item): item is SpecialtyOption => Boolean(item));
  return (
    <section aria-labelledby="browse-specialties" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-muted">Browse by specialty</p>
          <h2 id="browse-specialties" className="font-display text-2xl font-semibold text-text">Popular specialties</h2>
        </div>
        <p className="hidden text-xs text-text-muted sm:block">Not sure? Start with Family Medicine.</p>
      </div>
      <TileGrid items={popular} />

      <div className="overflow-hidden rounded-[28px] bg-surface ring-1 ring-border">
        <p className="px-5 pb-1 pt-4 text-sm font-semibold text-text">All {specialties.length} specialties</p>
        <div className="divide-y divide-border">
          {specialtyGroups.map((group) => {
            const items = specialties.filter((item) => item.group === group.id);
            if (!items.length) return null;
            return (
              <details key={group.id} className="group/section">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
                  <span aria-hidden className="flex -space-x-1.5">
                    {items.slice(0, 3).map((item) => (
                      <span key={item.slug} className="grid size-7 place-items-center rounded-full bg-white text-sm ring-2 ring-surface shadow-sm">{item.emoji}</span>
                    ))}
                  </span>
                  <span className="flex-1 text-[15px] font-medium text-text">{group.title}</span>
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-text-muted ring-1 ring-border">{items.length}</span>
                  <ChevronDown className="size-4 text-text-muted transition-transform group-open/section:rotate-180" />
                </summary>
                <div className="px-4 pb-4">
                  <TileGrid items={items} />
                </div>
              </details>
            );
          })}
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { directoryApi, type PublicPartner } from "@health-aid/types";
import { Alert, EmptyState, Spinner, cn } from "@health-aid/ui";
import { ChevronRight, MapPinIcon, SearchIcon } from "@/components/app/icons";
import { inputClass } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { apiClient } from "@/lib/api";

const directory = directoryApi(apiClient);
const kinds: Record<string, { label: string; emoji: string; tint: string; href?: string }> = {
  hospital: { label: "Hospital", emoji: "🏥", tint: "bg-accent-300/40" },
  clinic: { label: "Clinic", emoji: "🩺", tint: "bg-olive-200/80" },
  laboratory: { label: "Laboratory", emoji: "🧪", tint: "bg-sky-100", href: "/labs" },
  imaging: { label: "Imaging centre", emoji: "🩻", tint: "bg-sun-100", href: "/labs" },
  pharmacy: { label: "Pharmacy", emoji: "💊", tint: "bg-peach-200/70", href: "/pharmacy" },
  equipment_vendor: { label: "Medical equipment", emoji: "🦽", tint: "bg-peach-200/70", href: "/equipment" },
  logistics: { label: "Delivery", emoji: "🚚", tint: "bg-surface-muted" },
};
const filters = ["all", "hospital", "clinic", "laboratory", "imaging", "pharmacy", "equipment_vendor"] as const;

async function allPartners() {
  const out: PublicPartner[] = [];
  for (let offset = 0; offset < 500; offset += 50) {
    const page = await directory.partners(offset);
    out.push(...page.items);
    if (page.items.length < 50) break;
  }
  return out.filter((p) => p.category !== "logistics");
}

/** Verified clinics, hospitals, labs, pharmacies and equipment shops, with a search and type filter. */
export function FacilitiesScreen() {
  const [items, setItems] = useState<PublicPartner[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<(typeof filters)[number]>("all");
  const [query, setQuery] = useState("");
  useEffect(() => {
    allPartners().then(setItems, () => setFailed(true));
  }, []);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter((p) => (kind === "all" || p.category === kind) && (!q || `${p.name} ${p.city} ${p.state}`.toLowerCase().includes(q)));
  }, [items, kind, query]);
  return (
    <div className="mx-auto w-full max-w-5xl pb-10 lg:px-10 lg:pt-10">
      <ScreenHeader title="Clinics & hospitals" backHref="/dashboard" />
      <div className="space-y-5 px-4 lg:px-0">
        <label className="relative block">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-text-muted" />
          <input className={cn(inputClass, "pl-12")} placeholder="Search by name or city" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
          {filters.map((f) => (
            <button key={f} type="button" onClick={() => setKind(f)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", kind === f ? "bg-brand-900 text-white" : "bg-surface ring-1 ring-border")}>
              {f === "all" ? "All" : `${kinds[f]!.emoji} ${kinds[f]!.label}`}
            </button>
          ))}
        </div>
        {failed && <Alert tone="danger" title="Couldn't load facilities">Check your connection and try again.</Alert>}
        {!items && !failed && <div className="grid place-items-center py-16"><Spinner label="Loading facilities" /></div>}
        {items && shown.length === 0 && <EmptyState title="No matches" description="Try another name, city or type." />}
        <ul className="grid gap-3 sm:grid-cols-2">
          {shown.map((p) => {
            const k = kinds[p.category] ?? kinds.clinic!;
            return (
              <li key={p.id}>
                <Link href={`/facilities/${p.id}`} className="flex h-full gap-3 rounded-3xl bg-surface p-4 ring-1 ring-border hover:ring-brand-200">
                  <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ${k.tint}`}>{k.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-text">{p.name}</span>
                    <span className="block text-xs text-text-muted">{k.label} · {p.city}, {p.state}</span>
                    <span className="mt-1 line-clamp-2 block text-sm text-text-muted">{p.description}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 self-center text-text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** One facility: what it is, where it is, and where to use it in the app. */
export function FacilityScreen({ id }: { id: string }) {
  const [p, setP] = useState<PublicPartner | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    directory.partner(id).then(setP, () => setFailed(true));
  }, [id]);
  const k = p ? (kinds[p.category] ?? kinds.clinic!) : null;
  return (
    <div className="mx-auto w-full max-w-3xl pb-10 lg:px-10 lg:pt-10">
      <ScreenHeader title={p?.name ?? "Facility"} backHref="/facilities" />
      <div className="space-y-5 px-4 lg:px-0">
        {failed && <Alert tone="danger" title="Couldn't load this facility">It may no longer be listed.</Alert>}
        {!p && !failed && <div className="grid place-items-center py-16"><Spinner /></div>}
        {p && k && (
          <>
            <section className={`rounded-[32px] p-6 ${k.tint}`}>
              <p className="text-4xl">{k.emoji}</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-text">{p.name}</h2>
              <p className="mt-1 text-sm font-medium text-text">{k.label} · Verified by Health Aid</p>
            </section>
            <p className="text-text">{p.description}</p>
            <p className="flex items-start gap-2 text-sm text-text-muted"><MapPinIcon className="mt-0.5 size-4 shrink-0" />{p.address}, {p.city}, {p.state}</p>
            <div className="flex flex-wrap gap-2">
              {k.href && <Link href={k.href} className="rounded-full bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white">Order or book</Link>}
              <Link href={`/search?q=${encodeURIComponent(p.name)}`} className="rounded-full px-5 py-2.5 text-sm font-semibold text-brand-900 ring-1 ring-border">See clinicians and services</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

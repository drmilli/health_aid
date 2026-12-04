"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@health-aid/ui";
import { BuildingIcon, ChevronRight, ListIcon, MapIcon, MapPinIcon, ShieldCheck } from "@/components/app/icons";
import { Badge, Body, Screen, Segmented } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { facilities, facilityKindLabel, type Facility, type FacilityKind } from "@/features/commerce/catalog";
import { Rating } from "@/features/commerce/visuals";

type Kind = "all" | FacilityKind;
const kinds: { value: Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "hospital", label: "Hospitals" },
  { value: "clinic", label: "Clinics" },
  { value: "lab", label: "Labs" },
  { value: "imaging", label: "Imaging" },
  { value: "pharmacy", label: "Pharmacies" },
];

function FacilityRow({ facility, active }: { facility: Facility; active?: boolean }) {
  return (
    <Link href={`/facilities/${facility.id}`} className={cn("flex items-center gap-3 rounded-3xl bg-surface p-4 ring-1 transition", active ? "ring-2 ring-brand-500" : "ring-border hover:ring-brand-200")}>
      <BuildingIcon className="size-[22px] shrink-0 text-brand-700" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate font-semibold text-brand-900">{facility.name}<ShieldCheck className="size-4 shrink-0 text-brand-500" aria-label="Verified partner" /></p>
        <p className="truncate text-xs text-text-muted">{facilityKindLabel[facility.kind]} · {facility.area} · {facility.distanceKm.toFixed(1)} km</p>
        <div className="mt-1 flex items-center gap-2"><Rating rating={facility.rating} count={facility.reviewCount} /><span className="truncate text-xs text-text-muted">{facility.hours}</span></div>
      </div>
      <ChevronRight className="size-5 text-text-muted" />
    </Link>
  );
}

/** Schematic map for the preview. A real map provider is wired in with the maps integration. */
function SchematicMap({ items, selected, onSelect }: { items: Facility[]; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-[#e8f1ea] ring-1 ring-border lg:aspect-auto lg:h-full lg:min-h-[520px]">
      <svg aria-hidden="true" className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        <path d="M0 78 C 25 70, 45 88, 100 74 L100 100 L0 100Z" fill="#cfe5f3" />
        <path d="M-5 30 L105 42 M20 -5 L35 105 M60 -5 L52 105 M-5 62 L105 55" stroke="#fff" strokeWidth="2.2" />
        <path d="M-5 15 L105 20 M80 -5 L88 105" stroke="#fff" strokeWidth="1" />
      </svg>
      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-text-muted shadow-sm">Map preview · positions are illustrative</span>
      <span className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600 ring-4 ring-brand-600/25" style={{ left: "46%", top: "45%" }} aria-label="You are here" />
      {items.map((facility) => (
        <button key={facility.id} type="button" onClick={() => onSelect(facility.id)} aria-label={facility.name} aria-pressed={selected === facility.id}
          className={cn("absolute grid size-9 -translate-x-1/2 -translate-y-full place-items-center rounded-full rounded-bl-none shadow-md transition [transform-origin:bottom]", selected === facility.id ? "z-10 scale-110 bg-brand-700 text-white" : "bg-white text-brand-700")}
          style={{ left: `${facility.map.x}%`, top: `${facility.map.y}%`, rotate: "-45deg" }}>
          <MapPinIcon className="size-4 rotate-45" />
        </button>
      ))}
    </div>
  );
}

export function FacilitiesScreen() {
  const [kind, setKind] = useState<Kind>("all");
  const [view, setView] = useState<"list" | "map">("list");
  const [selected, setSelected] = useState<string | null>(null);
  const items = facilities.filter((item) => kind === "all" || item.kind === kind).sort((a, b) => a.distanceKm - b.distanceKm);
  const selectedFacility = items.find((item) => item.id === selected);

  return (
    <Screen wide>
      <ScreenHeader
        title="Facilities near you"
        backHref="/search"
        actions={
          <div className="flex rounded-full bg-surface p-1 shadow-sm ring-1 ring-border lg:hidden">
            {(["list", "map"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={view === value} aria-label={`${value} view`} onClick={() => setView(value)} className={cn("grid size-8 place-items-center rounded-full", view === value ? "bg-brand-600 text-white" : "text-text-muted")}>
                {value === "list" ? <ListIcon className="size-4" /> : <MapIcon className="size-4" />}
              </button>
            ))}
          </div>
        }
      />
      <Body>
        <div className="flex items-center gap-2 text-sm text-text-muted"><MapPinIcon className="size-4 text-brand-500" />Near <span className="font-medium text-text">Lagos</span><Badge tone="muted">Sample area</Badge></div>
        <Segmented label="Facility type" items={kinds} value={kind} onChange={setKind} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <ul className={cn("space-y-3", view === "map" && "hidden lg:block")}>
            {items.map((facility) => <li key={facility.id}><FacilityRow facility={facility} active={facility.id === selected} /></li>)}
          </ul>
          <div className={cn("space-y-3 lg:sticky lg:top-6 lg:self-start", view === "list" && "hidden lg:block")}>
            <SchematicMap items={items} selected={selected} onSelect={setSelected} />
            {selectedFacility && <div className="lg:hidden"><FacilityRow facility={selectedFacility} active /></div>}
          </div>
        </div>
      </Body>
    </Screen>
  );
}

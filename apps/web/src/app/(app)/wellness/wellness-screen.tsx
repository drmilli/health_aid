"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { preventiveApi, type CareOffering } from "@health-aid/types";
import { Alert, EmptyState, Spinner } from "@health-aid/ui";
import { ChevronRight } from "@/components/app/icons";
import { ScreenHeader } from "@/components/app/screen-header";
import { feeLabel } from "@/features/providers/format";
import { apiClient } from "@/lib/api";

const preventive = preventiveApi(apiClient);
const tints = ["bg-accent-300/40", "bg-peach-200/70", "bg-olive-200/80", "bg-sky-100", "bg-sun-100"];
const emoji = (name: string) =>
  /vaccin|immun/i.test(name) ? "💉" : /physio|exercise|rehab/i.test(name) ? "🤸" : /nutri|diet|weight/i.test(name) ? "🥗" : /massage|spa|beauty/i.test(name) ? "💆" : /mind|stress|sleep/i.test(name) ? "🧘" : /screen|check/i.test(name) ? "🩺" : "🌿";

/** Wellness programmes and preventive care from verified partners, booked on the clinician's page. */
export function WellnessScreen() {
  const [items, setItems] = useState<CareOffering[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    preventive.wellness().then((page) => setItems(page.items), () => setFailed(true));
  }, []);
  return (
    <div className="mx-auto w-full max-w-5xl pb-10 lg:px-10 lg:pt-10">
      <ScreenHeader title="Preventive & wellness" backHref="/dashboard" />
      <div className="space-y-6 px-4 lg:px-0">
        <section className="relative overflow-hidden rounded-[32px] bg-brand-950 p-5 text-white sm:p-7">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-peach-200/25 blur-3xl" />
          <p className="relative font-mono text-[11px] uppercase tracking-[0.14em] text-accent-300">Stay well</p>
          <h2 className="relative mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">Check-ups, programmes and wellness</h2>
          <p className="relative mt-2 max-w-xl text-sm text-white/75">Screenings, physiotherapy and wellness programmes from verified clinicians. Pick one to see times and book.</p>
        </section>
        {failed && <Alert tone="danger" title="Couldn't load programmes">Check your connection and try again.</Alert>}
        {!items && !failed && <div className="grid place-items-center py-16"><Spinner label="Loading programmes" /></div>}
        {items && items.length === 0 && <EmptyState title="No programmes yet" description="Wellness programmes will appear here as partners add them." />}
        {items && items.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((item, n) => {
              const card = (
                <>
                  <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ${tints[n % tints.length]}`}>{emoji(item.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-text">{item.name}</span>
                    <span className="block text-xs text-text-muted">{[item.provider_name, item.partner_name, item.city].filter(Boolean).join(" · ")}</span>
                    {item.description && <span className="mt-1 line-clamp-2 block text-sm text-text-muted">{item.description}</span>}
                    <span className="mt-1 block text-sm font-semibold tabular-nums">{feeLabel(item.price_minor)}{item.attendance_mode === "home" ? " · at home" : ""}</span>
                  </span>
                  {item.provider_id && <ChevronRight className="size-5 shrink-0 text-text-muted" />}
                </>
              );
              return (
                <li key={item.id}>
                  {item.provider_id ? (
                    <Link href={`/providers/${item.provider_id}`} className="flex h-full gap-3 rounded-3xl bg-surface p-4 ring-1 ring-border hover:ring-brand-200">{card}</Link>
                  ) : (
                    <div className="flex h-full gap-3 rounded-3xl bg-surface p-4 ring-1 ring-border">{card}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/learn" className="inline-block text-sm font-semibold text-brand-700 hover:underline">Read health guides →</Link>
      </div>
    </div>
  );
}

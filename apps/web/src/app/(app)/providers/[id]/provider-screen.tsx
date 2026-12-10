"use client";

import { specialtyBySlug } from "@/features/catalog/specialties";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@health-aid/ui";
import { BellIcon, MapPinIcon, ShieldCheck, StarIcon } from "@/components/app/icons";
import { ScreenHeader } from "@/components/app/screen-header";
import { InitialsAvatar } from "@/components/app/avatar";
import { dayParts, feeLabel, formatLabels, timeLabel } from "@/features/providers/format";
import { ProviderReviews } from "@/features/providers/provider-reviews";
import type { DaySlots, Provider } from "@/features/providers/types";

export function ProviderScreen({ provider, availability }: { provider: Provider; availability: DaySlots[] }) {
  const firstOpen = availability.find((day) => day.times.some((slot) => slot.available));
  const [date, setDate] = useState(firstOpen?.date ?? availability[0]?.date ?? "");
  const [time, setTime] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const day = availability.find((item) => item.date === date);
  const bookHref = time ? `/book?provider=${provider.id}&date=${date}&time=${time}` : null;

  return (
    <div className="mx-auto w-full max-w-6xl pb-32 lg:px-10 lg:pb-12 lg:pt-10">
      <ScreenHeader
        title="Provider details"
        backHref="/search"
        actions={
          <button type="button" aria-label="Notifications" className="grid size-10 place-items-center rounded-full bg-surface shadow-sm lg:hidden">
            <BellIcon className="size-5" />
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-5 px-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:px-0">
        <div className="space-y-5">
          <section className="flex gap-4 rounded-3xl bg-surface p-3 ring-1 ring-border sm:p-4">
            <div className="relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-2xl bg-brand-50 sm:w-40">
              {provider.photo ? (
                <Image src={provider.photo} alt={`Photo of ${provider.name}`} fill sizes="160px" className="object-cover object-top" priority />
              ) : (
                <div className="grid h-full place-items-center bg-surface-muted">
                  <InitialsAvatar name={provider.name.replace(/^Dr\.?\s+/i, "")} className="size-16 text-xl" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 py-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold text-brand-900 sm:text-xl">{provider.name}</h2>
                {provider.feeKobo !== null && (
                  <p className="shrink-0 text-right text-lg font-semibold text-brand-600">
                    {feeLabel(provider.feeKobo)}
                    <span className="block text-[11px] font-normal text-text-muted">per consult</span>
                  </p>
                )}
              </div>
              <p className="text-sm text-text-muted">
                {provider.specialtyLabel}
                {specialtyBySlug(provider.specialty)?.medical && <span className="text-text-muted/70"> · {specialtyBySlug(provider.specialty)?.medical}</span>}
              </p>
              {provider.facility && (
                <p className="mt-3 flex items-center gap-1.5 text-sm text-text"><MapPinIcon className="size-4 text-brand-500" />{provider.facility}{provider.city ? ` · ${provider.city}` : ""}</p>
              )}
              {!provider.facility && provider.title && <p className="mt-3 text-sm text-text">{provider.title}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {provider.rating !== null && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-200 px-2.5 py-1 text-xs text-brand-700">
                    <StarIcon className="size-3.5 text-amber-400" /> {provider.rating.toFixed(1)} rating
                  </span>
                )}
                {provider.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-xs font-medium text-success-700">
                    <ShieldCheck className="size-3.5" /> Verified
                  </span>
                )}
              </div>
            </div>
          </section>

          <dl className="flex divide-x divide-border rounded-3xl bg-surface py-5 text-center ring-1 ring-border [&>div]:flex-1">
            {[
              provider.yearsExperience !== null && { value: `${provider.yearsExperience}`, label: "Years exp." },
              provider.reviewCount !== null && { value: `${provider.reviewCount}`, label: "Reviews" },
              { value: provider.languages.length.toString(), label: provider.languages.length === 1 ? "Language" : "Languages" },
            ]
              .filter((stat): stat is { value: string; label: string } => Boolean(stat))
              .map((stat) => (
                <div key={stat.label} className="flex flex-col">
                  <dt className="text-sm text-text-muted">{stat.label}</dt>
                  <dd className="order-first text-2xl font-semibold text-brand-900">{stat.value}</dd>
                </div>
              ))}
          </dl>

          <section className="rounded-3xl bg-surface p-5 ring-1 ring-border">
            <h2 className="font-semibold text-brand-900">About</h2>
            <p className={cn("mt-2 text-sm leading-relaxed text-text-muted", !expanded && "line-clamp-3")}>{provider.about}</p>
            <button type="button" onClick={() => setExpanded((value) => !value)} className="mt-2 text-sm font-semibold text-brand-600">
              {expanded ? "Show less" : "Read more"}
            </button>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              {provider.formats.map((format) => (
                <span key={format} className="rounded-full bg-surface-muted px-3 py-1.5 text-text">{formatLabels[format]}</span>
              ))}
              {provider.languages.map((language) => (
                <span key={language} className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700">{language}</span>
              ))}
            </div>
          </section>

          {provider.serviceId && <ProviderReviews serviceId={provider.serviceId} />}
        </div>

        {availability.length === 0 ? (
          <section aria-labelledby="schedule-title" className="rounded-3xl bg-surface p-5 ring-1 ring-border lg:sticky lg:top-6 lg:self-start">
            <h2 id="schedule-title" className="font-semibold text-brand-900">Schedule</h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              Online booking for this provider isn&apos;t available yet. Availability and booking are coming soon.
            </p>
          </section>
        ) : (
        <section aria-labelledby="schedule-title" className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-3xl bg-surface p-5 ring-1 ring-border">
            <h2 id="schedule-title" className="font-semibold text-brand-900">Schedule</h2>
            <div role="radiogroup" aria-label="Choose a date" className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
              {availability.map((item) => {
                const parts = dayParts(item.date);
                const open = item.times.some((slot) => slot.available);
                const selected = item.date === date;
                return (
                  <button
                    key={item.date}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={parts.long}
                    disabled={!open}
                    onClick={() => {
                      setDate(item.date);
                      setTime(null);
                    }}
                    className={cn(
                      "flex w-14 shrink-0 flex-col items-center rounded-2xl border py-2.5 text-sm transition",
                      selected ? "border-brand-900 bg-brand-900 text-white" : "border-border text-text hover:border-brand-300",
                      !open && "cursor-not-allowed opacity-40",
                    )}
                  >
                    <span className="font-semibold">{parts.day}</span>
                    <span className={cn("text-xs", selected ? "text-white/80" : "text-text-muted")}>{parts.weekday}</span>
                  </button>
                );
              })}
            </div>

            <h3 className="mt-6 text-sm font-semibold text-brand-900">Choose a time</h3>
            <div role="radiogroup" aria-label="Choose a time" className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
              {day?.times.map((slot) => {
                const selected = slot.time === time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!slot.available}
                    onClick={() => setTime(slot.time)}
                    className={cn(
                      "rounded-full border py-2 text-sm transition",
                      selected
                        ? "border-brand-600 bg-brand-600 font-medium text-white"
                        : slot.available
                          ? "border-brand-200 text-brand-700 hover:border-brand-400"
                          : "cursor-not-allowed border-transparent bg-surface-muted text-text-muted line-through",
                    )}
                  >
                    {timeLabel(slot.time)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop booking button sits in the panel; phones get a sticky bottom bar. */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:border-0 lg:bg-transparent lg:p-0">
            {bookHref ? (
              <Link href={bookHref} className="block rounded-full bg-brand-600 py-4 text-center font-semibold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700">
                Book appointment
              </Link>
            ) : (
              <button type="button" disabled className="block w-full cursor-not-allowed rounded-full bg-brand-200 py-4 font-semibold text-white">
                Choose a time to book
              </button>
            )}
          </div>
        </section>
        )}
      </div>
    </div>
  );
}

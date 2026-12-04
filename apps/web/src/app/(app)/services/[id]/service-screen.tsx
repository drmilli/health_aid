"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, cn } from "@health-aid/ui";
import { CheckIcon, InfoIcon, MapPinIcon, ShieldCheck } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Field, Panel, PriceRows, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { serviceKindLabel, type Facility, type Service } from "@/features/commerce/catalog";
import { SERVICE_FEE_KOBO } from "@/features/commerce/pricing";
import { useStore } from "@/features/commerce/store-provider";
import { Rating, ServiceArt } from "@/features/commerce/visuals";
import { dayParts, feeLabel, timeLabel } from "@/features/providers/format";
import type { DaySlots } from "@/features/providers/types";

const modeLabel = { center: "At the centre", home: "At home", video: "Video session" } as const;
const backFor: Record<Service["kind"], string> = { lab: "/labs", package: "/labs?tab=package", imaging: "/labs?tab=imaging", preventive: "/wellness", nursing: "/wellness?tab=nursing", physio: "/wellness?tab=physio", wellness: "/wellness?tab=wellness" };

export function ServiceScreen({ service, facility, slots }: { service: Service; facility: Facility; slots: DaySlots[] }) {
  const router = useRouter();
  const { bookService } = useStore();
  const [mode, setMode] = useState(service.modes[0]!);
  const [date, setDate] = useState(slots[0]!.date);
  const [time, setTime] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const day = slots.find((item) => item.date === date)!;
  const homeFee = mode === "home" ? (service.homeVisitFeeKobo ?? 0) : 0;
  const total = service.priceKobo + homeFee + SERVICE_FEE_KOBO;
  const ready = Boolean(time) && (mode !== "home" || address.trim().length > 3);

  function confirm() {
    if (!time) return;
    bookService({ serviceId: service.id, date, time, mode, totalKobo: total });
    router.push("/bookings?tab=services");
  }

  const action = (
    <button type="button" disabled={!ready} onClick={confirm} className={primaryButton}>
      {time ? `Book · ${feeLabel(total)}` : "Choose a time"}
    </button>
  );

  return (
    <Screen wide className="pb-36">
      <ScreenHeader title={serviceKindLabel[service.kind]} backHref={backFor[service.kind]} />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-4">
          <Panel>
            <div className="flex gap-4">
              <ServiceArt kind={service.kind} className="size-20 shrink-0 rounded-2xl" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-brand-900">{service.name}</h2>
                <Link href={`/facilities/${facility.id}`} className="mt-0.5 flex items-center gap-1 text-sm text-text-muted hover:text-brand-700"><MapPinIcon className="size-4" />{facility.name} · {facility.area}</Link>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Rating rating={service.rating} count={service.reviewCount} />
                  <Badge tone="success"><ShieldCheck className="size-3" />Verified partner</Badge>
                  {service.turnaround && <Badge tone="muted">{service.turnaround}</Badge>}
                </div>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-text">{service.description}</p>
          </Panel>

          {service.includes && (
            <Panel title="What's included">
              <ul className="grid gap-2 sm:grid-cols-2">
                {service.includes.map((item) => <li key={item} className="flex items-center gap-2 text-sm"><CheckIcon className="size-4 text-success-700" />{item}</li>)}
              </ul>
            </Panel>
          )}

          {service.preparation.length > 0 && (
            <Panel title="Before your appointment">
              <ul className="space-y-2.5 text-sm">
                {service.preparation.map((item) => <li key={item} className="flex gap-2.5"><InfoIcon className="mt-0.5 size-4 shrink-0 text-brand-500" />{item}</li>)}
              </ul>
            </Panel>
          )}

          <Panel title="Reviews" action={<Rating rating={service.rating} count={service.reviewCount} />}>
            <p className="text-sm text-text-muted">Reviews come only from people who completed this service. Sample listing: written reviews appear here.</p>
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Book">
            {service.modes.length > 1 && (
              <div className="mb-4">
                <ChoiceChips name="mode" value={mode} onChange={setMode} options={service.modes.map((value) => ({ value, label: modeLabel[value] }))} />
              </div>
            )}
            {mode === "home" && (
              <div className="mb-4">
                <Field label="Address for the visit">
                  <input value={address} onChange={(event) => setAddress(event.target.value)} className={inputClass} placeholder="House number, street, area" />
                </Field>
              </div>
            )}
            <div role="radiogroup" aria-label="Choose a date" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
              {slots.map((item) => {
                const parts = dayParts(item.date);
                const active = item.date === date;
                return (
                  <button key={item.date} type="button" role="radio" aria-checked={active} onClick={() => { setDate(item.date); setTime(null); }}
                    className={cn("flex w-14 shrink-0 flex-col items-center rounded-2xl border py-2.5", active ? "border-brand-600 bg-brand-600 text-white" : "border-border bg-surface text-text")}>
                    <span className="text-lg font-semibold leading-none">{parts.day}</span>
                    <span className={cn("mt-1 text-[11px]", active ? "text-white/80" : "text-text-muted")}>{parts.weekday}</span>
                  </button>
                );
              })}
            </div>
            <div role="radiogroup" aria-label="Choose a time" className="mt-4 grid grid-cols-3 gap-2">
              {day.times.map((slot) => (
                <button key={slot.time} type="button" role="radio" aria-checked={time === slot.time} disabled={!slot.available} onClick={() => setTime(slot.time)}
                  className={cn("rounded-full border py-2 text-sm", time === slot.time ? "border-brand-600 bg-brand-600 font-medium text-white" : "border-brand-200 text-brand-700", !slot.available && "border-transparent bg-surface-muted text-text-muted line-through")}>
                  {timeLabel(slot.time)}
                </button>
              ))}
            </div>
            <div className="mt-5">
              <PriceRows
                rows={[
                  { label: service.name, value: feeLabel(service.priceKobo) },
                  ...(homeFee ? [{ label: "Home visit fee", value: feeLabel(homeFee) }] : []),
                  { label: "Service fee", value: feeLabel(SERVICE_FEE_KOBO) },
                ]}
                total={feeLabel(total)}
              />
            </div>
            <div className="mt-5 hidden lg:block">{action}</div>
          </Panel>
          <Alert tone="warning" title="Preview">Sample service and prices. Booking adds a sample entry to this session only.</Alert>
        </aside>
      </Body>
      <StickyAction mobileOnly>{action}</StickyAction>
    </Screen>
  );
}

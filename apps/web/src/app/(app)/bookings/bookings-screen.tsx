"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, cn, EmptyState, Spinner } from "@health-aid/ui";
import { ClockIcon, HomeIcon, MapPinIcon, StarIcon, VideoIcon } from "@/components/app/icons";
import { Badge, Body, Screen, Segmented, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { bookingErrorMessage, useBookings, type Booking } from "@/features/bookings/bookings-provider";
import { facilityById, serviceById, serviceKindLabel } from "@/features/commerce/catalog";
import { sampleSlots } from "@/features/commerce/slots";
import { useStore, type ServiceBooking } from "@/features/commerce/store-provider";
import { ServiceArt } from "@/features/commerce/visuals";
import { serviceSlots } from "@/features/providers/api";
import type { DaySlots } from "@/features/providers/types";
import { dayParts, feeLabel, formatLabels, timeLabel } from "@/features/providers/format";
import { env } from "@/lib/env";

type Tab = "upcoming" | "past" | "services";

const statusTone = { upcoming: "brand", completed: "success", cancelled: "muted" } as const;

function Reschedule({ booking, onDone }: { booking: Booking; onDone: () => void }) {
  const { reschedule } = useBookings();
  const serviceId = booking.live?.serviceId;
  // Live bookings can only move to another open slot of the same service.
  const [slots, setSlots] = useState<DaySlots[] | null>(() => (serviceId ? null : sampleSlots(booking.providerId, 6)));
  const [date, setDate] = useState(slots?.[0]?.date ?? "");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!serviceId) return;
    let cancelled = false;
    serviceSlots(serviceId, 6)
      .then((days) => {
        if (cancelled) return;
        setSlots(days);
        setDate(days[0]?.date ?? "");
      })
      .catch((caught) => !cancelled && (setSlots([]), setError(bookingErrorMessage(caught))));
    return () => {
      cancelled = true;
    };
  }, [serviceId]);

  async function pick(time: string, slotId?: string) {
    setSaving(true);
    setError(undefined);
    try {
      await reschedule(booking.id, date, time, slotId);
      onDone();
    } catch (caught) {
      setError(bookingErrorMessage(caught));
      setSaving(false);
    }
  }

  if (!slots) return <div className="mt-3 flex justify-center rounded-2xl bg-surface-muted p-4"><Spinner size="sm" label="Loading times" /></div>;
  const day = slots.find((item) => item.date === date);
  if (!day) return <p className="mt-3 rounded-2xl bg-surface-muted p-3 text-sm text-text-muted">{error ?? "No other times are open right now. Please check again later."}</p>;
  return (
    <div className="mt-3 rounded-2xl bg-surface-muted p-3">
      <p className="mb-2 text-sm font-medium">Pick a new time</p>
      {error && <div className="mb-2"><Alert tone="danger">{error}</Alert></div>}
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {slots.map((item) => (
          <button key={item.date} type="button" onClick={() => setDate(item.date)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs font-medium", item.date === date ? "bg-brand-600 text-white" : "bg-surface text-brand-700 ring-1 ring-border")}>
            {dayParts(item.date).medium}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {day.times.filter((slot) => slot.available).map((slot) => (
          <button key={slot.slotId ?? slot.time} type="button" disabled={saving} onClick={() => void pick(slot.time, slot.slotId)} className="rounded-full disabled:opacity-50 bg-surface px-3 py-1.5 text-xs text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
            {timeLabel(slot.time)}
          </button>
        ))}
      </div>
    </div>
  );
}

function BookingCard({ booking, onCancel }: { booking: Booking; onCancel: () => Promise<void> }) {
  const [rescheduling, setRescheduling] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string>();
  const provider = booking.provider;
  async function cancel() {
    setCancelling(true);
    setError(undefined);
    try {
      await onCancel();
    } catch (caught) {
      setError(bookingErrorMessage(caught));
    } finally {
      setCancelling(false);
    }
  }
  const day = dayParts(booking.date);
  return (
    <li className="rounded-3xl bg-surface p-4 ring-1 ring-border">
      <div className="flex items-center gap-3">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-brand-50">
          {provider.photo && <Image src={provider.photo} alt="" fill sizes="56px" className="object-cover object-top" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-brand-900">{provider.name}</p>
          <p className="truncate text-sm text-text-muted">{provider.specialtyLabel}{booking.forName ? ` · for ${booking.forName.split(" ")[0]}` : ""}</p>
        </div>
        {booking.awaitingPayment ? (
          <Badge tone="warning">Awaiting payment</Badge>
        ) : (
          <Badge tone={statusTone[booking.status]} className="capitalize">{booking.status}</Badge>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-surface-muted px-3 py-2.5 text-sm text-text">
        <span className="inline-flex items-center gap-1.5"><ClockIcon className="size-4 text-brand-500" />{day.long} · {timeLabel(booking.time)}</span>
        <span className="inline-flex items-center gap-1.5"><VideoIcon className="size-4 text-brand-500" />{formatLabels[booking.format]}</span>
      </div>
      {booking.awaitingPayment && (
        <>
          <p className="mt-3 text-xs text-text-muted">This time is held while you pay. If payment doesn&apos;t go through, it&apos;s released automatically and you aren&apos;t charged.</p>
          {error && <div className="mt-3"><Alert tone="danger">{error}</Alert></div>}
          <button type="button" onClick={() => void cancel()} disabled={cancelling} className="mt-3 w-full rounded-full border border-border py-2.5 text-sm font-medium text-text hover:bg-surface-muted disabled:opacity-50">{cancelling ? "Releasing…" : "Release this time"}</button>
        </>
      )}
      {booking.status === "upcoming" && !booking.awaitingPayment && (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button type="button" onClick={() => void cancel()} disabled={cancelling} className="rounded-full border border-border py-2.5 text-sm font-medium text-text hover:bg-surface-muted disabled:opacity-50">{cancelling ? "Cancelling…" : "Cancel"}</button>
            <button type="button" onClick={() => setRescheduling((value) => !value)} aria-expanded={rescheduling} className="rounded-full border border-brand-200 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50">Reschedule</button>
            <Link href={`/consult/${booking.id}`} className="rounded-full bg-brand-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-700">Join</Link>
          </div>
          {error && <div className="mt-3"><Alert tone="danger">{error}</Alert></div>}
          {rescheduling && <Reschedule booking={booking} onDone={() => setRescheduling(false)} />}
          <p className="mt-2 text-xs text-text-muted">Free cancellation up to 24 hours before. Refunds go to your original payment method or wallet.</p>
        </>
      )}
      {booking.status === "completed" && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href={`/consult/${booking.id}/summary`} className={secondaryButton}>View summary</Link>
          {booking.reviewed ? (
            <span className="inline-flex items-center justify-center gap-1 text-sm text-success-700"><StarIcon className="size-4" />Reviewed</span>
          ) : (
            <Link href={`/bookings/${booking.id}/review`} className={smallPrimary}><StarIcon className="size-4" />Leave a review</Link>
          )}
        </div>
      )}
      {booking.status === "cancelled" && <p className="mt-3 text-xs text-text-muted">Refund status: see Wallet.</p>}
    </li>
  );
}

function ServiceBookingCard({ booking, onCancel }: { booking: ServiceBooking; onCancel: () => void }) {
  const service = serviceById(booking.serviceId);
  if (!service) return null;
  const facility = facilityById(service.facilityId);
  return (
    <li className="rounded-3xl bg-surface p-4 ring-1 ring-border">
      <div className="flex items-center gap-3">
        <ServiceArt kind={service.kind} className="size-14 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-brand-900">{service.name}</p>
          <p className="truncate text-sm text-text-muted">{serviceKindLabel[service.kind]} · {facility?.name}</p>
        </div>
        <Badge tone={statusTone[booking.status]} className="capitalize">{booking.status}</Badge>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-surface-muted px-3 py-2.5 text-sm">
        <span className="inline-flex items-center gap-1.5"><ClockIcon className="size-4 text-brand-500" />{dayParts(booking.date).long} · {timeLabel(booking.time)}</span>
        <span className="inline-flex items-center gap-1.5">
          {booking.mode === "home" ? <HomeIcon className="size-4 text-brand-500" /> : booking.mode === "video" ? <VideoIcon className="size-4 text-brand-500" /> : <MapPinIcon className="size-4 text-brand-500" />}
          {booking.mode === "home" ? "Home visit" : booking.mode === "video" ? "Video" : "At the centre"}
        </span>
        <span className="font-medium text-brand-700">{feeLabel(booking.totalKobo)}</span>
      </div>
      {booking.status === "upcoming" && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancel} className="rounded-full border border-border py-2.5 text-sm font-medium hover:bg-surface-muted">Cancel</button>
          <Link href={`/services/${service.id}`} className={secondaryButton}>Details</Link>
        </div>
      )}
    </li>
  );
}

export function BookingsScreen() {
  const { bookings, cancelBooking, loading, loadFailed, reload } = useBookings();
  const { serviceBookings, cancelService } = useStore();
  const params = useSearchParams();
  const confirmed = params.get("confirmed");
  const [tab, setTab] = useState<Tab>(params.get("tab") === "services" ? "services" : "upcoming");
  const visible = bookings
    .filter((item) => (tab === "upcoming" ? item.status === "upcoming" : item.status !== "upcoming"))
    .sort((a, b) => (tab === "upcoming" ? 1 : -1) * (a.date + a.time).localeCompare(b.date + b.time));

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: "upcoming", label: "Upcoming", count: bookings.filter((item) => item.status === "upcoming").length },
    { value: "past", label: "Past" },
    ...(env.demoMode ? [{ value: "services" as const, label: "Tests & services", count: serviceBookings.filter((item) => item.status === "upcoming").length }] : []),
  ];

  return (
    <Screen>
      <ScreenHeader title="Bookings" actions={<Link href="/search" className={smallPrimary}>Book</Link>} />
      <Body>
        {confirmed && bookings.some((item) => item.id === confirmed) && (
          <Alert tone="success" title="Booking confirmed">
            {env.demoMode ? "Sample booking added. You'll get a reminder before it starts." : "Your visit is booked. You'll find it here under Upcoming."}
          </Alert>
        )}
        {loadFailed && (
          <Alert tone="danger" title="Couldn't load your bookings">
            Check your connection.{" "}
            <button type="button" onClick={() => void reload()} className="font-semibold underline">Try again</button>
          </Alert>
        )}
        <Segmented label="Bookings" items={tabs} value={tab} onChange={setTab} />
        {tab === "services" ? (
          serviceBookings.length ? (
            <ul className="space-y-3">{serviceBookings.map((item) => <ServiceBookingCard key={item.id} booking={item} onCancel={() => cancelService(item.id)} />)}</ul>
          ) : (
            <EmptyState title="No tests or services booked" description="Lab tests, imaging, vaccinations and home visits appear here." action={<Link href="/labs" className="font-semibold text-brand-600">Browse labs</Link>} />
          )
        ) : loading ? (
          <div className="flex justify-center py-12"><Spinner label="Loading bookings" /></div>
        ) : visible.length ? (
          <ul className="space-y-3">
            {visible.map((booking) => <BookingCard key={booking.id} booking={booking} onCancel={() => cancelBooking(booking.id)} />)}
          </ul>
        ) : (
          <EmptyState
            title={tab === "upcoming" ? "No upcoming bookings" : "No past bookings"}
            description="When you book a consultation or visit, it will appear here."
            action={<Link href="/search" className="font-semibold text-brand-600">Find care</Link>}
          />
        )}
      </Body>
    </Screen>
  );
}

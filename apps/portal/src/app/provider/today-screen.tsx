"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProviderService, ProviderSlot } from "@health-aid/types";
import { Alert, Button, cn, EmptyState, PageHeader, Spinner } from "@health-aid/ui";
import { CalendarIcon, MapPinIcon, VideoIcon } from "@health-aid/ui/icons";
import { addDays, dayTitle, formatDay, lagosDateOf, lagosToday, modeLabel, patientName, startOf, time } from "@/features/schedule/schedule";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

type Data = { services: ProviderService[]; slots: ProviderSlot[]; waiting: number; now: number };
const panel = "rounded-2xl bg-surface p-5 ring-1 ring-border";
const link = "inline-flex h-9 items-center rounded-[var(--radius-control)] bg-brand-600 px-3 text-sm font-medium text-white hover:bg-brand-700";

/** What a booked online visit needs from the clinician right now. */
function visitAction(slot: ProviderSlot) {
  if (slot.consultationId && ["waiting", "active"].includes(slot.consultationState ?? ""))
    return <Link href={`/provider/visits/${slot.consultationId}`} className={link}>Open visit</Link>;
  if (slot.consultationState === "queued") return <Link href="/provider/visits" className={link}>Patient is waiting</Link>;
  if (slot.consultationState === "completed") return <span className="text-sm text-text-muted">Ended</span>;
  return <span className="text-sm text-text-muted">Not joined yet</span>;
}

/** The clinician's day: live visits waiting, and today's booked appointments. Updates every 30 seconds. */
export function TodayScreen() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [marking, setMarking] = useState<string | null>(null);
  const [markError, setMarkError] = useState<string | null>(null);
  const today = lagosToday();

  useEffect(() => {
    let live = true;
    const load = () =>
      Promise.all([api.schedule.schedule(startOf(addDays(today, -14)), startOf(addDays(today, 7))), api.telehealth.queue(0)]).then(
        ([schedule, queue]) => {
          if (live) setData({ ...schedule, waiting: queue.items.filter((item) => item.state === "queued").length, now: Date.now() });
        },
        (caught) => { if (live) setError(apiErrorMessage(caught, { FORBIDDEN: "Your schedule isn't available to this account.", NOT_FOUND: "Your clinician profile hasn't been set up yet. Ask a Health Aid administrator." })); },
      );
    void load();
    const timer = window.setInterval(load, 30_000);
    return () => { live = false; window.clearInterval(timer); };
  }, [today]);

  const services = new Map(data?.services.map((service) => [service.id, service]));
  const booked = (data?.slots ?? []).filter((slot) => slot.bookingId);
  const todays = booked.filter((slot) => lagosDateOf(slot.startsAt) === today);
  const freeToday = (data?.slots ?? []).filter((slot) => !slot.bookingId && lagosDateOf(slot.startsAt) === today && new Date(slot.startsAt).getTime() > (data?.now ?? 0)).length;
  const later = booked.filter((slot) => lagosDateOf(slot.startsAt) > today);
  // In-person visits that have ended but haven't been confirmed as seen; patients can review them once they are.
  const toConfirm = booked.filter(
    (slot) => slot.bookingStatus === "confirmed" && !slot.serviceCompleted && services.get(slot.serviceId)?.mode === "in_person" && new Date(slot.endsAt).getTime() < (data?.now ?? 0),
  );

  async function markSeen(slot: ProviderSlot) {
    if (!slot.bookingId) return;
    setMarking(slot.bookingId);
    setMarkError(null);
    try {
      await api.reviews.completeVisit(slot.bookingId, "confirmed-by-clinician");
      setData((current) => current && { ...current, slots: current.slots.map((item) => (item.id === slot.id ? { ...item, serviceCompleted: true } : item)) });
    } catch (caught) {
      setMarkError(apiErrorMessage(caught, { FORBIDDEN: "Only the clinician who had this appointment can confirm it, after it has ended.", CONFLICT: "This visit can't be confirmed here." }));
    } finally {
      setMarking(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Today" description={formatDay(today, dayTitle)} />
      {error && <Alert tone="danger">{error}</Alert>}
      {!data && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading your day" /></div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Link href="/provider/visits" className={cn(panel, "block hover:ring-brand-300", data.waiting > 0 && "ring-2 ring-warning-700/40")}>
              <p className="text-3xl font-semibold tabular-nums text-text">{data.waiting}</p>
              <p className="font-medium text-text">{data.waiting === 1 ? "Patient waiting now" : "Patients waiting now"}</p>
              <p className="text-sm text-text-muted">Online visits to accept</p>
            </Link>
            <div className={panel}>
              <p className="text-3xl font-semibold tabular-nums text-text">{todays.length}</p>
              <p className="font-medium text-text">{todays.length === 1 ? "Appointment today" : "Appointments today"}</p>
              <p className="text-sm text-text-muted">{freeToday} free {freeToday === 1 ? "slot" : "slots"} left today</p>
            </div>
            <Link href="/provider/schedule" className={cn(panel, "block hover:ring-brand-300")}>
              <p className="text-3xl font-semibold tabular-nums text-text">{later.length}</p>
              <p className="font-medium text-text">Booked in the next 7 days</p>
              <p className="text-sm text-text-muted">Open your schedule</p>
            </Link>
          </div>

          <section className="space-y-3">
            <h2 className="font-semibold text-text">Today&apos;s appointments</h2>
            {todays.length === 0 ? (
              <EmptyState title="No appointments today" description="Booked appointments appear here. Open more hours in your schedule." />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {todays.map((slot) => {
                  const service = services.get(slot.serviceId);
                  const past = new Date(slot.endsAt).getTime() < data.now;
                  return (
                    <li key={slot.id} className={cn("flex flex-wrap items-center gap-4 p-4", past && "opacity-60")}>
                      <div className="w-24 shrink-0">
                        <p className="font-semibold tabular-nums text-text">{time.format(new Date(slot.startsAt))}</p>
                        <p className="text-xs text-text-muted">to {time.format(new Date(slot.endsAt))}</p>
                      </div>
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                        {service?.mode === "in_person" ? <MapPinIcon className="size-5" /> : <VideoIcon className="size-5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-text">{slot.bookingStatus === "confirmed" ? patientName(slot) : "Being booked"}</p>
                        <p className="text-sm text-text-muted">{service ? `${service.name} · ${modeLabel[service.mode]}` : ""}</p>
                      </div>
                      {slot.bookingStatus === "confirmed" && service?.mode === "telehealth" && visitAction(slot)}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {toConfirm.length > 0 && (
            <section className="space-y-3">
              <div>
                <h2 className="font-semibold text-text">Confirm in-person visits</h2>
                <p className="text-sm text-text-muted">Confirm each patient you saw. They can then leave a verified review. Only confirm visits that took place.</p>
              </div>
              {markError && <Alert tone="danger">{markError}</Alert>}
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {toConfirm.map((slot) => (
                  <li key={slot.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                    <MapPinIcon className="size-4 text-text-muted" />
                    <span className="w-40 text-text-muted">{formatDay(lagosDateOf(slot.startsAt))}, {time.format(new Date(slot.startsAt))}</span>
                    <span className="min-w-0 flex-1 truncate text-text">{patientName(slot)} · {services.get(slot.serviceId)?.name}</span>
                    <Button size="sm" variant="secondary" loading={marking === slot.bookingId} disabled={marking !== null} onClick={() => void markSeen(slot)}>Patient was seen</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {later.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold text-text">Coming up</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
                {later.slice(0, 8).map((slot) => (
                  <li key={slot.id} className="flex items-center gap-3 p-3 text-sm">
                    <CalendarIcon className="size-4 text-text-muted" />
                    <span className="w-40 text-text-muted">{formatDay(lagosDateOf(slot.startsAt))}, {time.format(new Date(slot.startsAt))}</span>
                    <span className="flex-1 truncate text-text">{slot.bookingStatus === "confirmed" ? patientName(slot) : "Being booked"}</span>
                    <span className="text-text-muted">{services.get(slot.serviceId)?.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}

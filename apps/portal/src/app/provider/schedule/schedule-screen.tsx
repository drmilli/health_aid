"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ProviderService, ProviderSlot } from "@health-aid/types";
import { Alert, Button, cn, EmptyState, PageHeader, Spinner } from "@health-aid/ui";
import { ChevronLeft, ChevronRight, XIcon } from "@health-aid/ui/icons";
import { addDays, formatDay, lagosDateOf, lagosToday, modeLabel, mondayOf, patientName, slotTimes, startOf, time } from "@/features/schedule/schedule";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const field = "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
const label = "mb-1 block text-xs font-medium text-text-muted";
const panel = "rounded-2xl bg-surface p-5 ring-1 ring-border";
const DAYS = [["Mon", 1], ["Tue", 2], ["Wed", 3], ["Thu", 4], ["Fri", 5], ["Sat", 6], ["Sun", 0]] as const;
const errorText = (caught: unknown) =>
  apiErrorMessage(caught, {
    CONFLICT: "Patients can't book this service right now, for example because your verification or the partner's has lapsed. Ask a Health Aid administrator.",
    NOT_FOUND: "Your clinician profile or this service isn't set up yet. Ask a Health Aid administrator.",
    FORBIDDEN: "Your schedule isn't available to this account.",
    INVALID_REQUEST: "Please check the dates and times.",
  });

/** The clinician's week: open slots and bookings, opening hours and time off. */
export function ScheduleScreen() {
  const today = lagosToday();
  const [week, setWeek] = useState(() => mondayOf(today));
  const [data, setData] = useState<{ services: ProviderService[]; slots: ProviderSlot[] } | null>(null);
  const [panelOpen, setPanelOpen] = useState<"hours" | "off" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (monday: string) => {
    try {
      setData(await api.schedule.schedule(startOf(monday), startOf(addDays(monday, 7))));
    } catch (caught) {
      setError(errorText(caught));
    }
  }, []);
  useEffect(() => {
    let live = true;
    api.schedule.schedule(startOf(week), startOf(addDays(week, 7))).then(
      (next) => { if (live) setData(next); },
      (caught) => { if (live) setError(errorText(caught)); },
    );
    return () => { live = false; };
  }, [week]);

  const move = (days: number) => { setData(null); setWeek(days === 0 ? mondayOf(today) : addDays(week, days)); };
  const services = useMemo(() => new Map(data?.services.map((service) => [service.id, service])), [data]);
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));

  async function remove(slot: ProviderSlot) {
    setBusy(slot.id);
    setError(null);
    setNotice(null);
    try {
      await api.schedule.remove(slot.id);
      await load(week);
    } catch (caught) {
      setError(apiErrorMessage(caught, { CONFLICT: "Someone has just booked this slot, so it can't be removed." }));
      await load(week);
    } finally {
      setBusy(null);
    }
  }

  const done = async (message: string) => { setNotice(message); setPanelOpen(null); await load(week); };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule"
        description="The times patients can book you. Online visits that aren't booked come in through Online visits."
        actions={data && data.services.length > 0 && (
          <div className="flex gap-2">
            <Button className="whitespace-nowrap" onClick={() => { setPanelOpen("hours"); setNotice(null); }}>Open hours</Button>
            <Button className="whitespace-nowrap" variant="secondary" onClick={() => { setPanelOpen("off"); setNotice(null); }}>Time off</Button>
          </div>
        )}
      />
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}
      {panelOpen === "hours" && data && <OpenHours services={data.services} today={today} onCancel={() => setPanelOpen(null)} onDone={done} onError={setError} />}
      {panelOpen === "off" && <TimeOff today={today} onCancel={() => setPanelOpen(null)} onDone={done} onError={setError} />}

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" aria-label="Previous week" onClick={() => move(-7)}><ChevronLeft className="size-4" /></Button>
        <p className="min-w-48 text-center font-medium text-text">{formatDay(week)} – {formatDay(addDays(week, 6))}</p>
        <Button size="sm" variant="ghost" aria-label="Next week" onClick={() => move(7)}><ChevronRight className="size-4" /></Button>
        {week !== mondayOf(today) && <Button size="sm" variant="secondary" onClick={() => move(0)}>This week</Button>}
      </div>

      {!data && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading your schedule" /></div>
      ) : data && data.services.length === 0 ? (
        <EmptyState title="No services yet" description="Health Aid sets up the services patients can book with you. Ask an administrator." />
      ) : data ? (
        <div className="grid gap-3 md:grid-cols-7">
          {days.map((day) => {
            const slots = data.slots.filter((slot) => lagosDateOf(slot.startsAt) === day);
            return (
              <section key={day} aria-label={formatDay(day)} className={cn("min-h-32 rounded-2xl bg-surface p-3 ring-1 ring-border", day === today && "ring-2 ring-brand-300")}>
                <h2 className={cn("mb-2 text-sm font-semibold", day === today ? "text-brand-700" : "text-text")}>{formatDay(day)}</h2>
                {slots.length === 0 ? (
                  <p className="text-xs text-text-muted">Not open</p>
                ) : (
                  <ul className="space-y-1.5">
                    {slots.map((slot) => {
                      const service = services.get(slot.serviceId);
                      const past = new Date(slot.startsAt).getTime() <= Date.now();
                      return (
                        <li key={slot.id} className={cn("rounded-lg px-2 py-1.5 text-xs", slot.bookingId ? "bg-brand-50 text-brand-800" : "bg-surface-muted text-text", past && "opacity-60")}>
                          <div className="flex items-center gap-1">
                            <span className="font-semibold tabular-nums">{time.format(new Date(slot.startsAt))}</span>
                            {!slot.bookingId && !past && (
                              <button aria-label={`Remove ${time.format(new Date(slot.startsAt))} on ${formatDay(day)}`} disabled={busy !== null} onClick={() => void remove(slot)} className="ml-auto rounded p-0.5 text-text-muted hover:bg-surface hover:text-danger-600 disabled:opacity-50">
                                <XIcon className="size-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="truncate">{slot.bookingStatus === "confirmed" ? patientName(slot) : slot.bookingId ? "Being booked" : "Free"}</p>
                          {service && data.services.length > 1 && <p className="truncate text-text-muted">{service.name}</p>}
                          {service && <p className="text-text-muted">{modeLabel[service.mode]}</p>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function OpenHours({ services, today, onCancel, onDone, onError }: { services: ProviderService[]; today: string; onCancel: () => void; onDone: (message: string) => Promise<void>; onError: (message: string | null) => void }) {
  const bookable = services.filter((service) => service.bookable);
  const [serviceId, setServiceId] = useState(bookable[0]?.id ?? "");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 13));
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());
  const service = services.find((item) => item.id === serviceId);
  const times = useMemo(
    () => (service ? slotTimes({ from, to, weekdays, start, end, minutes: service.durationMinutes }).filter((iso) => new Date(iso).getTime() > now) : []),
    [service, from, to, weekdays, start, end, now],
  );
  const tooLong = to > addDays(from, 41);

  async function submit() {
    setBusy(true);
    onError(null);
    let created = 0, skipped = 0;
    try {
      for (let index = 0; index < times.length; index += 200) {
        const result = await api.schedule.open(serviceId, times.slice(index, index + 200));
        created += result.created;
        skipped += result.skipped;
      }
      await onDone(`Opened ${created} ${created === 1 ? "slot" : "slots"}.${skipped ? ` ${skipped} skipped because they were already open or overlapped, or fall after your licence or verification ends.` : ""}`);
    } catch (caught) {
      onError(created ? `Opened ${created} slots, then stopped: ${errorText(caught)}` : errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  if (bookable.length === 0)
    return <Alert tone="warning">Patients can&apos;t book any of your services yet. They become bookable once you and the partner are verified and the service is switched on.</Alert>;

  return (
    <section className={panel}>
      <h2 className="font-semibold text-text">Open hours</h2>
      <p className="mt-1 text-sm text-text-muted">Patients can book these times. Times you already have open are left as they are.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block"><span className={label}>Service</span>
          <select className={field} value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
            {bookable.map((item) => <option key={item.id} value={item.id}>{item.name} ({modeLabel[item.mode]}, {item.durationMinutes} min)</option>)}
          </select>
        </label>
        <label className="block"><span className={label}>From</span><input type="date" className={field} value={from} min={today} onChange={(event) => setFrom(event.target.value)} /></label>
        <label className="block"><span className={label}>To (up to 6 weeks)</span><input type="date" className={field} value={to} min={from} max={addDays(from, 41)} onChange={(event) => setTo(event.target.value)} /></label>
        <label className="block"><span className={label}>Start time</span><input type="time" step={300} className={field} value={start} onChange={(event) => setStart(event.target.value)} /></label>
        <label className="block"><span className={label}>End time</span><input type="time" step={300} className={field} value={end} onChange={(event) => setEnd(event.target.value)} /></label>
      </div>
      <fieldset className="mt-4">
        <legend className={label}>Days</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map(([name, value]) => {
            const on = weekdays.includes(value);
            return (
              <button key={name} type="button" aria-pressed={on} onClick={() => setWeekdays(on ? weekdays.filter((day) => day !== value) : [...weekdays, value])} className={cn("h-9 rounded-full px-3 text-sm font-medium ring-1", on ? "bg-brand-600 text-white ring-brand-600" : "bg-surface text-text ring-border")}>
                {name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-4 text-sm text-text">
        {tooLong ? "Choose up to 6 weeks at a time." : `${times.length} ${times.length === 1 ? "slot" : "slots"} of ${service?.durationMinutes ?? 0} minutes, Lagos time.`}
      </p>
      <div className="mt-4 flex gap-2">
        <Button loading={busy} disabled={busy || tooLong || times.length === 0} onClick={() => void submit()}>Open {times.length || ""} {times.length === 1 ? "slot" : "slots"}</Button>
        <Button variant="ghost" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </section>
  );
}

function TimeOff({ today, onCancel, onDone, onError }: { today: string; onCancel: () => void; onDone: (message: string) => Promise<void>; onError: (message: string | null) => void }) {
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!window.confirm(`Close all free slots from ${formatDay(from)} to ${formatDay(to)}?`)) return;
    setBusy(true);
    onError(null);
    try {
      const result = await api.schedule.close(startOf(from), startOf(addDays(to, 1)));
      await onDone(
        `Closed ${result.closed} free ${result.closed === 1 ? "slot" : "slots"}.` +
          (result.booked ? ` ${result.booked} booked ${result.booked === 1 ? "appointment is" : "appointments are"} still on: contact Health Aid support to move ${result.booked === 1 ? "it" : "them"} with the patient.` : ""),
      );
    } catch (caught) {
      onError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={panel}>
      <h2 className="font-semibold text-text">Time off</h2>
      <p className="mt-1 text-sm text-text-muted">Closes every free slot on these days. Booked appointments stay on.</p>
      <div className="mt-4 grid max-w-lg gap-4 sm:grid-cols-2">
        <label className="block"><span className={label}>First day off</span><input type="date" className={field} value={from} min={today} onChange={(event) => { setFrom(event.target.value); if (to < event.target.value) setTo(event.target.value); }} /></label>
        <label className="block"><span className={label}>Last day off</span><input type="date" className={field} value={to} min={from} max={addDays(from, 364)} onChange={(event) => setTo(event.target.value)} /></label>
      </div>
      <div className="mt-4 flex gap-2">
        <Button loading={busy} disabled={busy || !from || !to || to < from} onClick={() => void submit()}>Close free slots</Button>
        <Button variant="ghost" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </section>
  );
}

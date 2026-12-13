"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  hygieneApi,
  isApiError,
  type HygieneProperty,
  type HygieneRequest,
  type HygieneService,
  type HygieneTimeWindow,
} from "@health-aid/types";
import { Alert, cn, Spinner } from "@health-aid/ui";
import { CheckIcon, MinusIcon, PlusIcon } from "@/components/app/icons";
import { Field, inputClass } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { moneyLabel } from "@/features/providers/format";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const hygiene = hygieneApi(apiClient);

export const hygieneServices: { value: HygieneService; label: string; emoji: string; tint: string; body: string }[] = [
  { value: "fumigation", label: "Fumigation", emoji: "💨", tint: "bg-accent-300/60", body: "Whole-property treatment for insects and pests." },
  { value: "pest_control", label: "Pest control", emoji: "🪳", tint: "bg-peach-200/70", body: "Cockroaches, rodents, termites, bed bugs, mosquitoes." },
  { value: "disinfection", label: "Disinfection", emoji: "🧴", tint: "bg-sky-100", body: "Germ-killing clean after illness, or for clinics and schools." },
  { value: "deep_cleaning", label: "Deep cleaning", emoji: "🧽", tint: "bg-olive-200/70", body: "Top-to-bottom hygienic clean of homes and offices." },
  { value: "medical_waste", label: "Medical waste pickup", emoji: "♻️", tint: "bg-brand-100", body: "Safe collection of sharps, dressings and clinical waste." },
  { value: "water_tank", label: "Water tank cleaning", emoji: "💧", tint: "bg-sun-100", body: "Cleaning and treating overhead and underground tanks." },
];
const serviceOf = (value: HygieneService) => hygieneServices.find((item) => item.value === value)!;

const properties: { value: HygieneProperty; label: string; emoji: string }[] = [
  { value: "home", label: "Home", emoji: "🏠" },
  { value: "office", label: "Office", emoji: "🏢" },
  { value: "clinic", label: "Clinic", emoji: "🏥" },
  { value: "school", label: "School", emoji: "🏫" },
  { value: "warehouse", label: "Warehouse", emoji: "🏭" },
  { value: "other", label: "Other", emoji: "📍" },
];
const windows: { value: HygieneTimeWindow; label: string }[] = [
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
  { value: "any", label: "Any time" },
];
const steps: { state: HygieneRequest["state"]; label: string }[] = [
  { state: "submitted", label: "Requested" },
  { state: "quoted", label: "Price sent" },
  { state: "scheduled", label: "Booked" },
  { state: "completed", label: "Done" },
];

function lagosDate(offsetDays = 0) {
  const date = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(date);
}
const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
const timeLabel = (iso: string) => new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date(iso));

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; emoji?: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button key={option.value} type="button" role="radio" aria-checked={value === option.value} onClick={() => onChange(option.value)}
          className={cn("rounded-full px-3.5 py-2 text-sm font-medium ring-1 transition", value === option.value ? "bg-brand-950 text-white ring-brand-950" : "bg-surface text-text ring-border hover:ring-brand-300")}>
          {option.emoji && <span aria-hidden className="mr-1.5">{option.emoji}</span>}
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ request form */

function RequestForm({ service, onChangeService, onSent }: { service: HygieneService; onChangeService: () => void; onSent: () => void }) {
  const { session } = useSession();
  const [property, setProperty] = useState<HygieneProperty>("home");
  const [rooms, setRooms] = useState(3);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState(() => (session.status === "authenticated" ? session.user.profile?.city ?? "" : ""));
  const [date, setDate] = useState(lagosDate(2));
  const [timeWindow, setTimeWindow] = useState<HygieneTimeWindow>("morning");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  const chosen = serviceOf(service);
  const valid = address.trim().length >= 5 && city.trim().length >= 2 && date >= lagosDate(0);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await hygiene.create({ requestKey, service, property, rooms, address: address.trim(), city: city.trim(), preferredDate: date, timeWindow, notes: notes.trim() || undefined });
      setRequestKey(crypto.randomUUID());
      onSent();
    } catch (caught) {
      setError(
        isApiError(caught) && caught.code === "CONFLICT"
          ? "You have several open requests already. Wait for those to be booked, or cancel one first."
          : isApiError(caught) && caught.code === "FORBIDDEN"
            ? "Finish setting up your profile before requesting a service."
            : apiErrorMessage(caught),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="request-title" className="rounded-[32px] bg-surface p-5 ring-1 ring-border sm:p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden className={cn("grid size-12 place-items-center rounded-2xl text-2xl", chosen.tint)}>{chosen.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-text-muted">Request a quote</p>
          <h2 id="request-title" className="text-lg font-semibold text-text">{chosen.label}</h2>
        </div>
        <button type="button" onClick={onChangeService} className="rounded-full px-3 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-border hover:bg-surface-muted">Change</button>
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <p className="mb-2 text-sm font-medium text-text">Type of place</p>
          <Chips label="Type of place" options={properties} value={property} onChange={setProperty} />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-text">Number of rooms</p>
          <div className="flex h-12 w-44 items-center justify-between rounded-2xl bg-surface-muted px-1.5 ring-1 ring-border">
            <button type="button" aria-label="Fewer rooms" disabled={rooms <= 1} onClick={() => setRooms((n) => n - 1)} className="grid size-9 place-items-center rounded-xl bg-white disabled:opacity-40"><MinusIcon className="size-4" /></button>
            <span className="text-lg font-semibold tabular-nums">{rooms}</span>
            <button type="button" aria-label="More rooms" disabled={rooms >= 500} onClick={() => setRooms((n) => n + 1)} className="grid size-9 place-items-center rounded-xl bg-white disabled:opacity-40"><PlusIcon className="size-4" /></button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Field label="Address" hint="House number, street and area.">
            <input value={address} onChange={(event) => setAddress(event.target.value)} maxLength={500} autoComplete="street-address" className={inputClass} />
          </Field>
          <Field label="City">
            <input value={city} onChange={(event) => setCity(event.target.value)} maxLength={80} autoComplete="address-level2" className={inputClass} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preferred date">
            <input type="date" value={date} min={lagosDate(0)} max={lagosDate(180)} onChange={(event) => setDate(event.target.value)} className={inputClass} />
          </Field>
          <div>
            <p className="mb-2 text-sm font-medium text-text">Time of day</p>
            <Chips label="Time of day" options={windows} value={timeWindow} onChange={setTimeWindow} />
          </div>
        </div>

        <Field label="Anything we should know? (optional)" hint="For example: which pests, rooms to skip, children or pets at home, allergies.">
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={1000} className={`${inputClass} h-auto py-2.5`} />
        </Field>

        <p className="rounded-2xl bg-sun-100 p-3 text-xs text-sun-800">
          You won&apos;t pay anything now. Our team will look at your request, send you a price and call to confirm the date.
        </p>
        {error && <Alert tone="danger">{error}</Alert>}
        <button type="button" disabled={!valid || busy} onClick={() => void submit()} className="w-full rounded-full bg-brand-950 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-900 disabled:opacity-50">
          {busy ? "Sending…" : "Request a quote"}
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ my requests */

function RequestCard({ request, onCancel, onPay, busy }: { request: HygieneRequest; onCancel: () => void; onPay: () => void; busy: boolean }) {
  const service = serviceOf(request.service);
  const cancelled = request.state === "cancelled";
  const current = steps.findIndex((step) => step.state === request.state);
  return (
    <li className="rounded-3xl bg-surface p-4 ring-1 ring-border">
      <div className="flex items-start gap-3">
        <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-2xl text-xl", service.tint)}>{service.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-text">{service.label}</p>
          <p className="truncate text-xs text-text-muted">
            {properties.find((item) => item.value === request.property)?.label} · {request.rooms} {request.rooms === 1 ? "room" : "rooms"} · {request.city}
          </p>
        </div>
        {cancelled && <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-text-muted">Cancelled</span>}
      </div>

      {!cancelled && (
        <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Progress">
          {steps.map((step, index) => {
            const done = index <= current;
            return (
              <li key={step.state} className="min-w-0">
                <span className={cn("block h-1.5 rounded-full", done ? "bg-accent-400" : "bg-border")} />
                <span className={cn("mt-1.5 flex items-center gap-1 truncate text-[11px]", done ? "font-semibold text-text" : "text-text-muted")}>
                  {done && <CheckIcon className="size-3 shrink-0" />}{step.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-2xl bg-surface-muted p-2.5 ring-1 ring-border/60">
          <dt className="text-[11px] text-text-muted">{request.scheduled_for ? "Booked for" : "You asked for"}</dt>
          <dd className="font-medium text-text">
            {request.scheduled_for ? `${dateLabel(request.scheduled_for)}, ${timeLabel(request.scheduled_for)}` : `${dateLabel(request.preferred_date)} · ${windows.find((w) => w.value === request.time_window)?.label}`}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface-muted p-2.5 ring-1 ring-border/60">
          <dt className="text-[11px] text-text-muted">Price</dt>
          <dd className="font-medium tabular-nums text-text">{request.quote_minor ? moneyLabel(request.quote_minor) : "Coming soon"}</dd>
        </div>
      </dl>
      {request.staff_note && <p className="mt-2 rounded-2xl bg-peach-200/50 p-3 text-xs text-text"><span className="font-semibold">From our team: </span>{request.staff_note}</p>}
      {request.paid_at && !request.refunded_at && (
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-900">
          <CheckIcon className="size-3.5" /> Paid {request.paid_minor ? moneyLabel(request.paid_minor) : ""} from your wallet
        </p>
      )}
      {request.refunded_at && (
        <p className="mt-2 rounded-full bg-peach-200/70 px-3 py-1 text-xs font-semibold text-text">Refunded to your wallet</p>
      )}
      {request.quote_minor && !request.paid_at && (request.state === "quoted" || request.state === "scheduled") && (
        <div className="mt-3 rounded-2xl bg-olive-200/60 p-3">
          <p className="text-sm font-semibold text-text">Your price is ready: {moneyLabel(request.quote_minor)}</p>
          <p className="mt-0.5 text-xs text-text-muted">Pay from your wallet to confirm. Not enough in your wallet? Top up first, then come back.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={onPay} className="rounded-full bg-brand-900 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
              Pay {moneyLabel(request.quote_minor)} from wallet
            </button>
            <Link href="/wallet" className="rounded-full px-4 py-2 text-xs font-semibold text-brand-900 ring-1 ring-brand-900/20 hover:bg-white/60">Top up wallet</Link>
          </div>
        </div>
      )}
      {request.state === "quoted" && request.paid_at && <p className="mt-2 text-xs text-text-muted">We&apos;ll call you to confirm the date.</p>}
      {(request.state === "submitted" || request.state === "quoted") && (
        <button type="button" disabled={busy} onClick={onCancel} className="mt-3 rounded-full px-4 py-2 text-xs font-semibold text-danger-600 ring-1 ring-border hover:bg-danger-50 disabled:opacity-50">
          Cancel request
        </button>
      )}
    </li>
  );
}

/* ------------------------------------------------------------ screen */

export function HygieneScreen() {
  const [service, setService] = useState<HygieneService | null>(null);
  const [requests, setRequests] = useState<HygieneRequest[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    hygiene
      .list()
      .then((page) => {
        setRequests(page.items);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => refresh(), [refresh]);

  async function pay(request: HygieneRequest) {
    if (!request.quote_minor || !window.confirm(`Pay ${moneyLabel(request.quote_minor)} from your wallet for this visit?`)) return;
    setBusy(request.id);
    setError(null);
    setNotice(null);
    try {
      await hygiene.pay(request.id, request.version);
      setNotice("Paid. We'll call you to confirm the visit time.");
      refresh();
    } catch (caught) {
      setError(
        isApiError(caught) && caught.code === "CONFLICT"
          ? "Payment didn't go through. Check that your wallet has enough money and is switched on, then try again. You haven't been charged."
          : apiErrorMessage(caught),
      );
    } finally {
      setBusy(null);
    }
  }

  async function cancel(request: HygieneRequest) {
    setBusy(request.id);
    setError(null);
    try {
      await hygiene.cancel(request.id, request.version);
      refresh();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl pb-10 lg:px-10 lg:pt-10">
      <ScreenHeader title="Fumigation & hygiene" backHref="/dashboard" />
      <div className="space-y-6 px-4 lg:px-0">
        <section className="relative overflow-hidden rounded-[32px] bg-brand-950 p-5 text-white sm:p-7">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 size-60 rounded-full bg-sky-100/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 left-6 size-60 rounded-full bg-accent-400/20 blur-3xl" />
          <p className="relative font-mono text-[11px] uppercase tracking-[0.14em] text-accent-300">Healthy spaces</p>
          <h2 className="relative mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">Fumigation, pest control and hygiene services</h2>
          <p className="relative mt-2 max-w-xl text-sm text-white/75">For homes, offices, clinics and schools. Tell us what you need, get a price, and we&apos;ll book a trusted team.</p>
          <ol className="relative mt-5 grid grid-cols-3 gap-2 text-center text-[12px]">
            {["Tell us the job", "Get a price", "We come over"].map((label, index) => (
              <li key={label} className="rounded-2xl bg-white/10 px-2 py-3">
                <span className="mx-auto mb-1 grid size-6 place-items-center rounded-full bg-accent-400 text-[11px] font-bold text-brand-950">{index + 1}</span>
                {label}
              </li>
            ))}
          </ol>
        </section>

        {notice && <Alert tone="success" title="Request sent">{notice}</Alert>}

        {service ? (
          <RequestForm
            service={service}
            onChangeService={() => setService(null)}
            onSent={() => {
              setService(null);
              setNotice("We've received your request. You'll see the price here, and we'll call you to confirm the date.");
              refresh();
            }}
          />
        ) : (
          <section aria-labelledby="choose-service" className="space-y-3">
            <h2 id="choose-service" className="font-display text-2xl font-semibold text-text">What do you need?</h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {hygieneServices.map((item) => (
                <li key={item.value}>
                  <button type="button" onClick={() => { setNotice(null); setService(item.value); }}
                    className={cn("flex h-full w-full flex-col items-start gap-2.5 rounded-3xl p-3.5 text-left transition hover:-translate-y-0.5", item.tint)}>
                    <span aria-hidden className="grid size-11 place-items-center rounded-2xl bg-white text-[22px] shadow-sm">{item.emoji}</span>
                    <span className="text-[14px] font-semibold text-text">{item.label}</span>
                    <span className="text-[12.5px] leading-snug text-text-muted">{item.body}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="my-requests" className="space-y-3">
          <h2 id="my-requests" className="font-display text-2xl font-semibold text-text">Your requests</h2>
          {error && <Alert tone="danger">{error}</Alert>}
          {failed ? (
            <Alert tone="danger">We couldn&apos;t load your requests. Check your connection and try again.</Alert>
          ) : requests === null ? (
            <div className="grid place-items-center py-8"><Spinner /></div>
          ) : requests.length === 0 ? (
            <p className="rounded-3xl bg-surface px-6 py-8 text-center text-sm text-text-muted ring-1 ring-border">No requests yet. Pick a service above to get a price.</p>
          ) : (
            <ul className="space-y-2.5">
              {requests.map((request) => <RequestCard key={request.id} request={request} busy={busy === request.id} onCancel={() => void cancel(request)} onPay={() => void pay(request)} />)}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

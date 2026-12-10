"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { CareOffering, DiagnosticDetail, DiagnosticOrder } from "@health-aid/types";
import { Alert, cn, EmptyState, Spinner } from "@health-aid/ui";
import { AlertIcon, ChevronRight, DownloadIcon, FileIcon, FlaskIcon, MapPinIcon, SearchIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Field, Panel, Screen, Toggle, inputClass, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useBookings, type Booking } from "@/features/bookings/bookings-provider";
import {
  allLabOrders, allTests, attendance, createLabOrder, diagnostics, labErrorMessage, labState, newPending, readPending, sharingOptions, testKind, type SharingDays,
} from "@/features/labs/labs";
import { feeLabel, dayParts, timeLabel } from "@/features/providers/format";
import { downloadRecordFile } from "@/features/records/download";
import { apiErrorMessage } from "@/lib/api-errors";

const stamp = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

/** A paid lab booking that hasn't become a lab order yet (e.g. after paying by card). */
function FinishOrder({ booking, test, onDone }: { booking: Booking; test: CareOffering; onDone: (order: DiagnosticOrder) => void }) {
  const home = test.attendance_mode === "home";
  const [sharing, setSharing] = useState<SharingDays>("90");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !home || (address.trim().length >= 5 && area.trim().length > 0);

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      onDone(await createLabOrder(booking.id, newPending(sharing, home ? address : undefined, home ? area : undefined)));
    } catch (caught) {
      setError(labErrorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <li className="space-y-4 rounded-3xl bg-amber-50 p-4 ring-1 ring-amber-200">
      <div>
        <p className="font-semibold text-brand-900">Finish your lab order: {test.name}</p>
        <p className="text-sm text-text-muted">Booked for {dayParts(booking.date).medium}, {timeLabel(booking.time)}. The lab needs these details before your test.</p>
      </div>
      {home && (
        <>
          <Field label="Collection address"><textarea value={address} maxLength={1000} onChange={(event) => setAddress(event.target.value)} rows={2} className={`${inputClass} h-auto py-3`} /></Field>
          <Field label="Area"><input value={area} maxLength={100} onChange={(event) => setArea(event.target.value)} className={inputClass} /></Field>
        </>
      )}
      <div>
        <p className="mb-2 text-sm">The lab can see this order and add your results for:</p>
        <ChoiceChips name={`sharing-${booking.id}`} value={sharing} onChange={setSharing} options={[...sharingOptions]} />
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      <button type="button" disabled={!ready || busy} onClick={() => void finish()} className={smallPrimary}>{busy ? "Sending…" : "Send to the lab"}</button>
    </li>
  );
}

function OrderDetail({ order, onChanged }: { order: DiagnosticOrder; onChanged: (order: DiagnosticOrder) => void }) {
  const [detail, setDetail] = useState<DiagnosticDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    let live = true;
    diagnostics.order(order.id).then(
      (next) => { if (live) setDetail(next); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, [order.id, order.version]);

  async function share(active: boolean) {
    if (!detail) return;
    setBusy(true);
    setError(null);
    try {
      const next = await diagnostics.consent(order.id, { version: detail.version, active });
      setDetail({ ...detail, ...next, consent_active: active });
      onChanged(next);
    } catch (caught) {
      setError(labErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function download(fileId: string) {
    setError(null);
    try {
      await downloadRecordFile(diagnostics.filePath(order.id, fileId), `lab-result-${order.created_at.slice(0, 10)}`);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  }

  if (!detail) return error ? <Alert tone="danger" className="mt-3">{error}</Alert> : <div className="py-4"><Spinner size="sm" label="Loading results" /></div>;

  const results = [...detail.results].sort((a, b) => b.revision - a.revision);
  const current = results.find((result) => result.status === "released");
  const expired = new Date(detail.consent_expires_at).getTime() <= openedAt;
  return (
    <div className="mt-4 space-y-4">
      {error && <Alert tone="danger">{error}</Alert>}
      {!current ? (
        <p className="rounded-2xl bg-surface-muted p-4 text-sm text-text-muted">
          {order.state === "received" ? "The lab has your sample. We'll notify you when your results are ready." : "Your results will appear here once the lab releases them. We'll notify you."}
        </p>
      ) : (
        <div className="space-y-3 rounded-2xl bg-surface-muted p-4">
          {current.critical && (
            <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800">
              <AlertIcon className="mt-0.5 size-4 shrink-0" />The lab marked a result as needing prompt attention. Please speak to a doctor soon. If you feel unwell, contact emergency services.
            </p>
          )}
          {current.correction_reason && <p className="text-xs text-text-muted">Corrected result: {current.correction_reason}</p>}
          {current.content.values.length > 0 && (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-text-muted"><th className="pb-1 font-medium">Test</th><th className="pb-1 font-medium">Result</th><th className="pb-1 font-medium">Normal range</th></tr></thead>
              <tbody className="divide-y divide-border">
                {current.content.values.map((value) => (
                  <tr key={value.code}><td className="py-1.5 pr-2">{value.code}</td><td className="py-1.5 pr-2 font-medium">{value.value} {value.unit}</td><td className="py-1.5 text-text-muted">{value.referenceRange ?? "—"}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {current.content.report && <p className="whitespace-pre-wrap text-sm leading-relaxed">{current.content.report}</p>}
          {current.released_at && <p className="text-xs text-text-muted">Released {stamp.format(new Date(current.released_at))}</p>}
        </div>
      )}

      {detail.files.length > 0 && (
        <ul className="space-y-2">
          {detail.files.map((file) => (
            <li key={file.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-border">
              <FileIcon className="size-5 shrink-0 text-brand-700" />
              <span className="flex-1 text-sm">{file.purpose === "result" ? "Result report" : "Test request"}</span>
              <button type="button" onClick={() => void download(file.id)} aria-label="Download file" className="grid size-9 place-items-center rounded-full text-brand-700 hover:bg-surface-muted"><DownloadIcon className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}

      {order.state !== "cancelled" && (
        <div className="rounded-2xl ring-1 ring-border px-3">
          <Toggle
            label="Share this order with the lab"
            description={expired ? `Sharing ended on ${stamp.format(new Date(detail.consent_expires_at))}.` : `Until ${stamp.format(new Date(detail.consent_expires_at))}. Turning this off stops the lab seeing the order or adding results.`}
            checked={detail.consent_active && !expired}
            onChange={(value) => { if (!busy && !expired) void share(value); }}
          />
        </div>
      )}
    </div>
  );
}

export function LabsScreen({ orderedId }: { orderedId?: string }) {
  const { bookings, loading: bookingsLoading } = useBookings();
  const [tests, setTests] = useState<CareOffering[] | null>(null);
  const [orders, setOrders] = useState<DiagnosticOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(orderedId ?? null);
  const [autoError, setAutoError] = useState<string | null>(null);
  // Bookings whose automatic finish failed get the form instead.
  const [failed, setFailed] = useState<Set<string>>(new Set());

  useEffect(() => {
    let live = true;
    Promise.all([allTests(), allLabOrders()]).then(
      ([nextTests, nextOrders]) => { if (live) { setTests(nextTests); setOrders(nextOrders); } },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, []);

  const testsById = useMemo(() => new Map((tests ?? []).map((test) => [test.id, test])), [tests]);
  const bookingsById = useMemo(() => new Map(bookings.map((booking) => [booking.id, booking])), [bookings]);
  const ordered = new Set((orders ?? []).map((order) => order.booking_id));
  // Paid, upcoming lab bookings that still need their lab order.
  const unfinished = orders === null || bookingsLoading ? [] : bookings.filter((booking) => !booking.awaitingPayment && booking.status === "upcoming" && booking.live && testsById.has(booking.live.serviceId) && !ordered.has(booking.id));

  // Bookings paid by card come back here: finish their lab order with the details chosen at booking.
  const autoIds = unfinished.filter((booking) => readPending(booking.id)).map((booking) => booking.id).join(",");
  useEffect(() => {
    if (!autoIds) return;
    let live = true;
    for (const id of autoIds.split(",")) {
      const pending = readPending(id);
      if (!pending) continue;
      createLabOrder(id, pending).then(
        (order) => { if (live) { setOrders((current) => [order, ...(current ?? [])]); setOpen(order.id); } },
        (caught) => { if (live) { setAutoError(labErrorMessage(caught)); setFailed((current) => new Set(current).add(id)); } },
      );
    }
    return () => { live = false; };
  }, [autoIds]);

  const needsForm = unfinished.filter((booking) => failed.has(booking.id) || !readPending(booking.id));
  const needle = query.trim().toLowerCase();
  const visibleTests = (tests ?? []).filter((test) => !needle || `${test.name} ${test.partner_name ?? ""} ${test.city ?? ""}`.toLowerCase().includes(needle));
  const nameFor = (order: DiagnosticOrder) => {
    const booking = bookingsById.get(order.booking_id);
    return (booking?.live && testsById.get(booking.live.serviceId)?.name) ?? "Lab test";
  };

  return (
    <Screen wide>
      <ScreenHeader title="Labs & imaging" backHref="/dashboard" />
      <Body>
        {orderedId && <Alert tone="success" title="Test booked">Your lab order has been sent. We&apos;ll notify you when your results are ready.</Alert>}
        {autoError && <Alert tone="danger">{autoError}</Alert>}
        {error && <Alert tone="danger" title="Couldn't load lab tests">{error}</Alert>}

        {needsForm.length > 0 && (
          <ul className="space-y-3">
            {needsForm.map((booking) => (
              <FinishOrder key={booking.id} booking={booking} test={testsById.get(booking.live!.serviceId)!} onDone={(order) => { setOrders((current) => [order, ...(current ?? [])]); setOpen(order.id); }} />
            ))}
          </ul>
        )}

        {orders !== null && orders.length > 0 && (
          <Panel title="Your lab tests">
            <ul className="space-y-3">
              {orders.map((order) => {
                const expanded = open === order.id;
                return (
                  <li key={order.id} className="rounded-2xl p-3 ring-1 ring-border">
                    <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : order.id)} className="flex w-full items-center gap-3 text-left">
                      <FlaskIcon className="size-5 shrink-0 text-brand-700" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{nameFor(order)}</span>
                        <span className="text-xs text-text-muted">Ordered {stamp.format(new Date(order.created_at))}</span>
                      </span>
                      <Badge tone={labState[order.state].tone}>{labState[order.state].label}</Badge>
                      <ChevronRight className={cn("size-4 shrink-0 text-text-muted transition", expanded && "rotate-90")} />
                    </button>
                    {expanded && <OrderDetail order={order} onChanged={(next) => setOrders((current) => current?.map((item) => (item.id === next.id ? { ...item, ...next } : item)) ?? null)} />}
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}

        <section aria-labelledby="tests-title" className="space-y-4">
          <h2 id="tests-title" className="text-lg font-semibold text-brand-900">Book a test</h2>
          <label className="flex h-12 items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-border focus-within:ring-2 focus-within:ring-brand-500">
            <SearchIcon className="size-5 shrink-0 text-text-muted" />
            <span className="sr-only">Search tests</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search tests, scans or labs" className="h-full w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-text-muted" />
          </label>
          {tests === null ? (
            !error && <div className="grid place-items-center py-12"><Spinner label="Loading tests" /></div>
          ) : tests.length === 0 ? (
            <EmptyState title="No tests listed yet" description="Verified labs and imaging centres will list their tests here." />
          ) : visibleTests.length === 0 ? (
            <EmptyState title="No matches" description="Try another name, or check the spelling." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTests.map((test) => (
                <li key={test.id}>
                  <Link href={`/labs/book?service=${test.id}`} className="flex h-full flex-col rounded-3xl bg-surface p-4 ring-1 ring-border hover:ring-brand-200">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><FlaskIcon className="size-5" /></span>
                      <div className="min-w-0">
                        <p className="font-semibold text-brand-900">{test.name}</p>
                        <p className="text-xs text-text-muted">{[test.partner_name, test.city].filter(Boolean).join(" · ")}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      <Badge tone="muted">{testKind[test.kind] ?? "Test"}</Badge>
                      <Badge tone={test.attendance_mode === "home" ? "violet" : "muted"}><MapPinIcon className="size-3" />{attendance[test.attendance_mode]}</Badge>
                    </div>
                    <p className="mt-auto pt-4 font-semibold text-brand-900">{feeLabel(test.price_minor)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Body>
    </Screen>
  );
}

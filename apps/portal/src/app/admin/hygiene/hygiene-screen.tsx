"use client";

import { useCallback, useEffect, useState } from "react";
import { hygieneApi, type HygieneAdminRequest, type HygieneState } from "@health-aid/types";
import { Alert, Button, PageHeader, Spinner, cn, formatDateTime, formatNaira } from "@health-aid/ui";
import { chip, field, fieldLabel, panel } from "@/features/admin/admin";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const hygiene = hygieneApi(apiClient);

const serviceLabel: Record<string, string> = {
  fumigation: "Fumigation",
  pest_control: "Pest control",
  disinfection: "Disinfection",
  deep_cleaning: "Deep cleaning",
  medical_waste: "Medical waste pickup",
  water_tank: "Water tank cleaning",
};
const stateTone: Record<HygieneState, string> = {
  submitted: "bg-warning-50 text-warning-700",
  quoted: "bg-brand-50 text-brand-700",
  scheduled: "bg-success-50 text-success-700",
  completed: "bg-surface-muted text-text-muted",
  cancelled: "bg-surface-muted text-text-muted",
};
const stateName: Record<HygieneState, string> = { submitted: "New", quoted: "Price sent", scheduled: "Booked", completed: "Done", cancelled: "Cancelled" };
const tabs: { value: HygieneState | "open"; label: string }[] = [
  { value: "open", label: "All" },
  { value: "submitted", label: "New" },
  { value: "quoted", label: "Price sent" },
  { value: "scheduled", label: "Booked" },
  { value: "completed", label: "Done" },
];

const queueError = (error: unknown) =>
  apiErrorMessage(error, {
    FORBIDDEN: "Handling these requests needs operations access.",
    CONFLICT: "This request changed in the meantime, or that step isn't allowed from its current state. It has been reloaded.",
    INVALID_REQUEST: "Check the price and the date and time.",
  });

function Row({ request, onSaved }: { request: HygieneAdminRequest; onSaved: () => void }) {
  const [price, setPrice] = useState(request.quote_minor ? String(request.quote_minor / 100) : "");
  const [when, setWhen] = useState("");
  const [note, setNote] = useState(request.staff_note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = ["submitted", "quoted", "scheduled"].includes(request.state);
  const kobo = Math.round(Number(price.replace(/[,\s₦]/g, "")) * 100);
  const priceOk = Number.isFinite(kobo) && kobo >= 100;

  async function act(action: "quote" | "schedule" | "complete" | "cancel") {
    setBusy(true);
    setError(null);
    try {
      await hygiene.adminUpdate(request.id, {
        version: request.version,
        action,
        quoteMinor: action === "quote" || (action === "schedule" && priceOk) ? kobo : undefined,
        scheduledFor: action === "schedule" ? new Date(when).toISOString() : undefined,
        note: note.trim() || undefined,
      });
      onSaved();
    } catch (caught) {
      setError(queueError(caught));
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-text">{serviceLabel[request.service] ?? request.service} · {request.property}, {request.rooms} rooms</p>
          <p className="text-sm text-text-muted">{request.address}, {request.city}</p>
          <p className="mt-1 text-sm text-text-muted">
            {request.first_name ?? "Patient"}{request.contact_phone ? ` · ${request.contact_phone}` : ""} · wants {request.preferred_date} ({request.time_window})
          </p>
          {request.notes && <p className="mt-2 rounded-lg bg-surface-muted p-2 text-sm text-text">“{request.notes}”</p>}
        </div>
        <div className="text-right">
          <span className={cn(chip, stateTone[request.state])}>{stateName[request.state]}</span>
          {request.quote_minor && <p className="mt-1 text-sm font-semibold">{formatNaira(request.quote_minor)}</p>}
          {request.paid_at && !request.refunded_at && <p className="mt-1 inline-block rounded-full bg-success-50 px-2 py-0.5 text-xs font-semibold text-success-700">Paid from wallet</p>}
          {request.refunded_at && <p className="mt-1 inline-block rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold">Refunded to wallet</p>}
          {request.quote_minor && !request.paid_at && request.state !== "cancelled" && <p className="mt-1 text-xs text-text-muted">Not paid yet</p>}
          {request.scheduled_for && <p className="text-xs text-text-muted">{formatDateTime(request.scheduled_for)}</p>}
        </div>
      </div>

      {open && (
        <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-[1fr_1fr_2fr]">
          <label>
            <span className={fieldLabel}>Price (₦)</span>
            <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="numeric" className={field} placeholder="25000" />
          </label>
          <label>
            <span className={fieldLabel}>Visit date and time</span>
            <input type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} className={field} />
          </label>
          <label>
            <span className={fieldLabel}>Note to the patient (optional)</span>
            <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} className={field} placeholder="What the price includes, what to prepare" />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-3">
            {request.state !== "scheduled" && !request.paid_at && <Button size="sm" disabled={busy || !priceOk} onClick={() => void act("quote")}>Send price</Button>}
            <Button size="sm" variant="secondary" disabled={busy || !when || (!request.quote_minor && !priceOk)} onClick={() => void act("schedule")}>
              {request.state === "scheduled" ? "Change visit time" : "Book visit"}
            </Button>
            {request.state === "scheduled" && <Button size="sm" variant="secondary" disabled={busy} onClick={() => void act("complete")}>Mark done</Button>}
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act("cancel")}>Cancel request</Button>
          </div>
          {error && <div className="sm:col-span-3"><Alert tone="danger">{error}</Alert></div>}
        </div>
      )}
    </li>
  );
}

/** Patients' fumigation and hygiene requests: send a price, book the visit, mark it done. */
export function HygieneQueueScreen() {
  const [tab, setTab] = useState<HygieneState | "open">("open");
  const [items, setItems] = useState<HygieneAdminRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    hygiene
      .adminList(tab === "open" ? undefined : tab)
      .then((page) => {
        setItems(page.items);
        setError(null);
      })
      .catch((caught) => setError(queueError(caught)));
  }, [tab]);
  useEffect(() => load(), [load]);

  return (
    <div className="space-y-6">
      <PageHeader title="Fumigation & hygiene" description="Requests from patients. Call them, send a price, then book the visit with a partner team." />
      <div role="tablist" className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button key={item.value} role="tab" aria-selected={tab === item.value} onClick={() => setTab(item.value)}
            className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium ring-1", tab === item.value ? "bg-brand-700 text-white ring-brand-700" : "bg-surface text-text ring-border")}>
            {item.label}
          </button>
        ))}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {items === null && !error ? (
        <div className="grid place-items-center py-12"><Spinner /></div>
      ) : items && items.length === 0 ? (
        <p className={cn(panel, "text-center text-sm text-text-muted")}>No requests here.</p>
      ) : (
        <ul className="space-y-3">{items?.map((request) => <Row key={`${request.id}-${request.version}`} request={request} onSaved={load} />)}</ul>
      )}
    </div>
  );
}

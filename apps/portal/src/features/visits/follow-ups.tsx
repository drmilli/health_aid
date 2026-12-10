"use client";

import { useEffect, useState, type ReactNode } from "react";
import { directoryApi, type ClinicalArtifact, type ClinicalDraft, type PublicPartner } from "@health-aid/types";
import { Alert, Button, cn } from "@health-aid/ui";
import { CalendarIcon, FlaskIcon, MapPinIcon, PillIcon, PlusIcon, TrashIcon } from "@health-aid/ui/icons";
import { api, apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const directory = directoryApi(apiClient);
type Kind = "prescription" | "test_request" | "referral" | "follow_up";
type Medicine = { code: string; name: string; strength: string };
type Line = { code: string; dose: string; route: string; frequency: string; duration: string; quantity: string };

const field = "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
const area = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
const label = "mb-1 block text-xs font-medium text-text-muted";
const kinds: { kind: Kind; title: string; icon: typeof PillIcon }[] = [
  { kind: "prescription", title: "Prescription", icon: PillIcon },
  { kind: "test_request", title: "Tests", icon: FlaskIcon },
  { kind: "referral", title: "Referral", icon: MapPinIcon },
  { kind: "follow_up", title: "Follow-up", icon: CalendarIcon },
];
const newLine = (): Line => ({ code: "", dose: "", route: "By mouth", frequency: "", duration: "", quantity: "1" });
const lagos = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/** A datetime-local value, read as Lagos time (UTC+1, no daylight saving). */
const lagosIso = (local: string) => (local ? `${local}:00+01:00` : "");

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={label}>{title}</span>
      {children}
    </label>
  );
}

/** One line per item: what the patient sees in their records once shared. */
function describe(artifact: ClinicalArtifact, partners: PublicPartner[]): string {
  const c = artifact.content as Record<string, unknown>;
  if (artifact.kind === "prescription") return ((c.items as { name?: string; code?: string; strength?: string }[]) ?? []).map((item) => [item.name ?? item.code, item.strength].filter(Boolean).join(" ")).join(", ");
  if (artifact.kind === "test_request") return ((c.tests as string[]) ?? []).join(", ");
  if (artifact.kind === "referral") return partners.find((partner) => partner.id === c.targetOrganizationId)?.name ?? "A verified partner";
  if (artifact.kind === "follow_up") return typeof c.scheduledAt === "string" ? lagos.format(new Date(c.scheduledAt)) : "";
  return "";
}

/**
 * Prescriptions, test requests, referrals and follow-up appointments, added while the visit is in progress.
 * Each is saved and shared with the patient in one step; shared items can't be changed.
 */
export function FollowUps({ consultationId, active }: { consultationId: string; active: boolean }) {
  const [items, setItems] = useState<ClinicalArtifact[]>([]);
  const [open, setOpen] = useState<Kind | null>(null);
  const [prescribing, setPrescribing] = useState<{ enabled: boolean; formulary: Medicine[] } | null>(null);
  const [partners, setPartners] = useState<PublicPartner[]>([]);
  // A draft saved but not yet shared (e.g. sharing failed): retried by updating it, never duplicated.
  const [pending, setPending] = useState<ClinicalArtifact | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [instructions, setInstructions] = useState("");
  const [tests, setTests] = useState("");
  const [reason, setReason] = useState("");
  const [partner, setPartner] = useState("");
  const [when, setWhen] = useState("");

  useEffect(() => {
    let live = true;
    api.clinical.list(consultationId).then((page) => { if (live) setItems(page.items.filter((item) => item.kind !== "summary" && item.kind !== "note")); }, () => undefined);
    api.clinical.prescribing().then((next) => { if (live) setPrescribing(next); }, () => { if (live) setPrescribing({ enabled: false, formulary: [] }); });
    (async () => {
      const all: PublicPartner[] = [];
      for (let offset = 0; offset < 500; offset += 50) {
        const page = await directory.partners(offset);
        all.push(...page.items);
        if (page.items.length < page.limit) break;
      }
      if (live) setPartners(all);
    })().catch(() => undefined);
    return () => { live = false; };
  }, [consultationId]);

  function reset(kind: Kind | null) {
    setOpen(kind);
    setPending(null);
    setError(null);
    setLines([newLine()]);
    setInstructions("");
    setTests("");
    setReason("");
    setPartner("");
    setWhen("");
  }

  function draft(): ClinicalDraft | string {
    if (open === "prescription") {
      const filled = lines.filter((line) => line.code);
      if (!filled.length) return "Choose at least one medicine.";
      if (filled.some((line) => !line.dose.trim() || !line.route.trim() || !line.frequency.trim() || !line.duration.trim() || !(Number(line.quantity) >= 1)))
        return "Fill in dose, route, how often, how long and quantity for each medicine.";
      if (!instructions.trim()) return "Add instructions for the patient.";
      return { kind: "prescription", content: { items: filled.map((line) => ({ code: line.code, dose: line.dose.trim(), route: line.route.trim(), frequency: line.frequency.trim(), duration: line.duration.trim(), quantity: Math.round(Number(line.quantity)) })), instructions: instructions.trim() } };
    }
    if (open === "test_request") {
      const list = tests.split("\n").map((test) => test.trim()).filter(Boolean);
      if (!list.length || list.length > 20) return "List between 1 and 20 tests, one per line.";
      if (list.some((test) => test.length > 300)) return "Keep each test name under 300 characters.";
      if (!reason.trim()) return "Add the reason for the tests.";
      return { kind: "test_request", content: { tests: list, reason: reason.trim() } };
    }
    if (open === "referral") {
      if (!partner) return "Choose who you're referring the patient to.";
      if (!reason.trim()) return "Add the reason for the referral.";
      return { kind: "referral", content: { targetOrganizationId: partner, reason: reason.trim() } };
    }
    if (!when || Date.parse(lagosIso(when)) <= Date.now()) return "Choose a date and time in the future.";
    if (!instructions.trim()) return "Add instructions for the patient.";
    return { kind: "follow_up", content: { scheduledAt: lagosIso(when), instructions: instructions.trim() } };
  }

  async function share() {
    const body = draft();
    if (typeof body === "string") return setError(body);
    if (!window.confirm("Share this with the patient? It goes into their health records and can't be changed afterwards.")) return;
    setBusy(true);
    setError(null);
    try {
      const saved = pending && pending.kind === body.kind
        ? await api.clinical.update(consultationId, pending.id, { ...body, version: pending.version })
        : await api.clinical.draft(consultationId, body);
      setPending(saved);
      const reviewed = await api.clinical.review(consultationId, saved.id, saved.version);
      setItems((current) => [...current, reviewed]);
      reset(null);
    } catch (caught) {
      setError(open === "prescription" && caught && typeof caught === "object" && "code" in caught && caught.code === "FORBIDDEN"
        ? "This prescription can't be issued: your prescribing permission, licence or one of the medicines may not be approved. It hasn't been shared."
        : open === "referral" && caught && typeof caught === "object" && "code" in caught && caught.code === "FORBIDDEN"
          ? "That partner can't receive referrals right now. Choose another."
          : apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const medicines = prescribing?.formulary ?? [];
  const setLine = (index: number, patch: Partial<Line>) => setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));

  return (
    <section className="rounded-2xl bg-surface p-4 ring-1 ring-border">
      <p className="text-sm font-semibold text-text">Follow-ups</p>
      <p className="mt-1 text-xs text-text-muted">Prescriptions, tests, referrals and follow-up appointments go into the patient&apos;s records when shared. Prescriptions can be ordered from Health Aid pharmacies.</p>

      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((item) => {
            const meta = kinds.find((entry) => entry.kind === item.kind);
            const Icon = meta?.icon ?? PillIcon;
            return (
              <li key={item.id} className="flex items-start gap-2 text-sm">
                <Icon className="mt-0.5 size-4 shrink-0 text-brand-700" />
                <span className="min-w-0 flex-1"><span className="font-medium text-text">{meta?.title}</span> <span className="text-text-muted">· {describe(item, partners)}</span></span>
                <span className="text-xs text-success-700">{item.status === "reviewed" ? "Shared" : "Draft"}</span>
              </li>
            );
          })}
        </ul>
      )}

      {!active && <p className="mt-3 text-xs text-text-muted">You can add follow-ups once the visit has started.</p>}
      {active && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {kinds.map(({ kind, title, icon: Icon }) => (
            <button key={kind} type="button" onClick={() => reset(open === kind ? null : kind)} aria-pressed={open === kind}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1", open === kind ? "bg-brand-900 text-white ring-brand-900" : "text-text ring-border hover:bg-surface-muted")}>
              <Icon className="size-3.5" />{title}
            </button>
          ))}
        </div>
      )}

      {active && open && (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          {open === "prescription" && (prescribing && !prescribing.enabled ? (
            <Alert tone="warning">You aren&apos;t set up to prescribe on Health Aid yet. Ask a Health Aid administrator to review your prescribing permission.</Alert>
          ) : (
            <>
              {lines.map((line, index) => (
                <div key={index} className="space-y-2 rounded-xl bg-surface-muted p-3">
                  <div className="flex items-end gap-2">
                    <Field title={`Medicine ${lines.length > 1 ? index + 1 : ""}`.trim()}>
                      <select value={line.code} onChange={(event) => setLine(index, { code: event.target.value })} className={field}>
                        <option value="">Choose…</option>
                        {medicines.map((medicine) => <option key={medicine.code} value={medicine.code}>{medicine.name} {medicine.strength}</option>)}
                      </select>
                    </Field>
                    {lines.length > 1 && <button type="button" aria-label="Remove medicine" onClick={() => setLines((current) => current.filter((_, i) => i !== index))} className="grid size-10 shrink-0 place-items-center rounded-lg text-text-muted hover:text-danger-600"><TrashIcon className="size-4" /></button>}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Field title="Dose"><input value={line.dose} maxLength={300} placeholder="e.g. 500 mg" onChange={(event) => setLine(index, { dose: event.target.value })} className={field} /></Field>
                    <Field title="Route"><input value={line.route} maxLength={300} onChange={(event) => setLine(index, { route: event.target.value })} className={field} /></Field>
                    <Field title="How often"><input value={line.frequency} maxLength={300} placeholder="e.g. Three times a day" onChange={(event) => setLine(index, { frequency: event.target.value })} className={field} /></Field>
                    <Field title="How long"><input value={line.duration} maxLength={300} placeholder="e.g. 5 days" onChange={(event) => setLine(index, { duration: event.target.value })} className={field} /></Field>
                    <Field title="Quantity"><input type="number" min={1} max={1000} value={line.quantity} onChange={(event) => setLine(index, { quantity: event.target.value })} className={field} /></Field>
                  </div>
                </div>
              ))}
              {lines.length < 20 && medicines.length > 0 && <button type="button" onClick={() => setLines((current) => [...current, newLine()])} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"><PlusIcon className="size-3.5" />Add another medicine</button>}
              {medicines.length === 0 && prescribing && <p className="text-xs text-text-muted">No medicines are approved for prescribing yet.</p>}
              <Field title="Instructions for the patient"><textarea rows={3} maxLength={10000} value={instructions} onChange={(event) => setInstructions(event.target.value)} className={area} /></Field>
            </>
          ))}

          {open === "test_request" && (
            <>
              <Field title="Tests (one per line)"><textarea rows={3} value={tests} placeholder={"Full blood count\nMalaria test"} onChange={(event) => setTests(event.target.value)} className={area} /></Field>
              <Field title="Reason"><textarea rows={2} maxLength={10000} value={reason} onChange={(event) => setReason(event.target.value)} className={area} /></Field>
            </>
          )}

          {open === "referral" && (
            <>
              <Field title="Refer to">
                <select value={partner} onChange={(event) => setPartner(event.target.value)} className={field}>
                  <option value="">Choose a verified partner…</option>
                  {partners.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.city}</option>)}
                </select>
              </Field>
              {partners.length === 0 && <p className="text-xs text-text-muted">No verified partners are listed yet.</p>}
              <Field title="Reason"><textarea rows={3} maxLength={10000} value={reason} onChange={(event) => setReason(event.target.value)} className={area} /></Field>
            </>
          )}

          {open === "follow_up" && (
            <>
              <Field title="When (Lagos time)"><input type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} className={field} /></Field>
              <Field title="Instructions for the patient"><textarea rows={3} maxLength={10000} value={instructions} placeholder="e.g. Book a follow-up visit to review how you're feeling." onChange={(event) => setInstructions(event.target.value)} className={area} /></Field>
            </>
          )}

          {error && <Alert tone="danger">{error}</Alert>}
          {!(open === "prescription" && prescribing && !prescribing.enabled) && (
            <div className="flex gap-2">
              <Button size="sm" disabled={busy} loading={busy} onClick={() => void share()}>Share with patient</Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => reset(null)}>Cancel</Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

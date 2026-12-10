"use client";

import { useState } from "react";
import type { Consultation, ConsultationMode, IntakeField, IntakeForm, ServiceListing } from "@health-aid/types";
import { Alert } from "@health-aid/ui";
import { AlertIcon, LockIcon } from "@/components/app/icons";
import { ChoiceChips, Field, Panel, inputClass, primaryButton } from "@/components/app/kit";
import { EMERGENCY_TEXT } from "@/features/assistant/engine";
import { env } from "@/lib/env";
import { modeLabel, onlineModes, telehealth, visitErrorMessage } from "./consult";

type Answer = string | number | boolean;

function Question({ field, value, onChange }: { field: IntakeField; value: Answer | undefined; onChange: (value: Answer | undefined) => void }) {
  const label = `${field.label}${field.required ? "" : " (optional)"}`;
  if (field.type === "boolean")
    return (
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-text">{label}</legend>
        <ChoiceChips name={field.id} value={value === undefined ? "" : value ? "yes" : "no"} onChange={(next) => onChange(next === "yes")} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
      </fieldset>
    );
  if (field.type === "choice")
    return (
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-text">{label}</legend>
        <ChoiceChips name={field.id} value={typeof value === "string" ? value : ""} onChange={onChange} options={(field.options ?? []).map((option) => ({ value: option, label: option }))} />
      </fieldset>
    );
  if (field.type === "number")
    return (
      <Field label={label}>
        <input type="number" inputMode="decimal" value={typeof value === "number" ? value : ""} onChange={(event) => onChange(event.target.value === "" ? undefined : Number(event.target.value))} className={inputClass} />
      </Field>
    );
  return (
    <Field label={label}>
      <textarea value={typeof value === "string" ? value : ""} maxLength={2000} onChange={(event) => onChange(event.target.value || undefined)} rows={3} className={`${inputClass} h-auto py-3`} />
    </Field>
  );
}

/** Health questions, visit format and telehealth consent, then joins the visit. */
export function PreVisit({ listing, form, bookingId, onJoined }: { listing: ServiceListing; form: IntakeForm; bookingId?: string; onJoined: (visit: Consultation) => void }) {
  const modes = onlineModes(listing);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [mode, setMode] = useState<ConsultationMode>(modes[0] ?? "video");
  const [agreed, setAgreed] = useState(false);
  // One key per attempt, kept across retries so a repeated tap never opens two visits.
  const [requestKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const consentVersion = env.telehealthConsentVersion;
  const answered = form.fields.every((field) => !field.required || (answers[field.id] !== undefined && answers[field.id] !== ""));
  const ready = answered && agreed && Boolean(consentVersion);

  async function join() {
    if (!consentVersion) return;
    setBusy(true);
    setError(null);
    try {
      onJoined(await telehealth.join({ serviceId: listing.id, bookingId, requestKey, intakeFormId: form.id, answers, consentVersion, accepted: true, mode }));
    } catch (caught) {
      setError(visitErrorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <p className="flex items-start gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800"><AlertIcon className="mt-0.5 size-5 shrink-0" />{EMERGENCY_TEXT}</p>

      {form.fields.length > 0 && (
        <Panel title="Before your visit">
          <p className="mb-4 text-sm text-text-muted">Your answers go only to your clinician, to help them prepare.</p>
          <div className="space-y-5">
            {form.fields.map((field) => (
              <Question key={field.id} field={field} value={answers[field.id]} onChange={(value) => setAnswers((current) => {
                const next = { ...current };
                if (value === undefined) delete next[field.id];
                else next[field.id] = value;
                return next;
              })} />
            ))}
          </div>
        </Panel>
      )}

      {modes.length > 1 && (
        <Panel title="How would you like to talk?">
          <ChoiceChips name="mode" value={mode} onChange={setMode} options={modes.map((value) => ({ value, label: modeLabel[value] }))} />
          <p className="mt-3 text-xs text-text-muted">{mode === "chat" ? "You'll message each other in the app." : mode === "audio" ? "A voice call in the app. Your camera stays off." : "A private video call in the app. Use headphones if you can."} You can switch to chat if your connection drops.</p>
        </Panel>
      )}

      <Panel title="Your consent">
        <div className="space-y-3 text-sm text-text">
          <p className="flex items-start gap-2"><LockIcon className="mt-0.5 size-4 shrink-0 text-brand-700" />The visit happens in a private room. It isn&apos;t recorded, and only you and your clinician can join.</p>
          <ul className="list-disc space-y-1 pl-5 text-text-muted">
            <li>An online visit has limits: your clinician can&apos;t examine you in person and may ask you to be seen face to face.</li>
            <li>Your clinician can see your answers, messages and files for this visit while it&apos;s open. Their notes go into your health records.</li>
            <li>You can end the visit at any time.</li>
          </ul>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-surface-muted p-3">
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 size-4" />
            <span>I agree to an online consultation with {listing.provider_name} on these terms.</span>
          </label>
          {!consentVersion && <Alert tone="warning">Online visits aren&apos;t switched on yet. Please try again later.</Alert>}
        </div>
      </Panel>

      {error && <Alert tone="danger">{error}</Alert>}
      <button type="button" disabled={!ready || busy} onClick={() => void join()} className={primaryButton}>{busy ? "Joining…" : "Join the visit"}</button>
    </div>
  );
}

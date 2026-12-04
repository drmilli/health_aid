"use client";

import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import type { Gender, UserProfile } from "@health-aid/types";
import { Alert } from "@health-aid/ui";
import { phoneSchema } from "@health-aid/validation";
import { XIcon } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const genders: { value: Gender | ""; label: string }[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

function TagInput({ label, values, onChange, hint }: { label: string; values: string[]; onChange: (values: string[]) => void; hint: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const value = draft.trim();
    if (value && !values.some((item) => item.toLowerCase() === value.toLowerCase()) && values.length < 30) onChange([...values, value.slice(0, 100)]);
    setDraft("");
  };
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") { event.preventDefault(); add(); }
  };
  return (
    <div>
      <Field label={label} hint={hint}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKey} onBlur={add} className={inputClass} placeholder="Type and press Enter" />
      </Field>
      {values.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {values.map((value) => (
            <li key={value} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-3 pr-1 text-sm text-brand-800">
              {value}
              <button type="button" aria-label={`Remove ${value}`} onClick={() => onChange(values.filter((item) => item !== value))} className="grid size-5 place-items-center rounded-full hover:bg-brand-100"><XIcon className="size-3" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Form({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const { isDemo, updateDemoProfile, reload } = useSession();
  const [form, setForm] = useState(profile);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => setForm((current) => ({ ...current, [key]: value }));
  const phoneOk = phoneSchema.safeParse(form.phoneNumber).success;
  const emergencyOk = !form.emergencyContactPhone || phoneSchema.safeParse(form.emergencyContactPhone).success;
  const valid = form.firstName.trim() && form.lastName.trim() && phoneOk && emergencyOk;

  async function save() {
    setSaving(true);
    setError(null);
    const changes = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phoneNumber: form.phoneNumber.trim(),
      dateOfBirth: form.dateOfBirth || null,
      gender: form.gender,
      city: form.city?.trim() || null,
      emergencyContactName: form.emergencyContactName?.trim() || null,
      emergencyContactPhone: form.emergencyContactPhone?.trim() || null,
      allergies: form.allergies,
      chronicConditions: form.chronicConditions,
    };
    try {
      if (isDemo) updateDemoProfile(changes);
      else {
        await api.users.update({ ...changes, version: profile.version });
        await reload();
      }
      router.push("/settings");
    } catch (caught) {
      setError(apiErrorMessage(caught));
      await reload();
      setSaving(false);
    }
  }

  return (
    <Screen className="pb-36">
      <ScreenHeader title="Personal information" backHref="/settings" />
      <Body>
        {error && <Alert tone="danger" title="Couldn't save">{error}</Alert>}
        <Panel title="About you">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name"><input value={form.firstName} onChange={(event) => set("firstName", event.target.value)} className={inputClass} autoComplete="given-name" /></Field>
            <Field label="Last name"><input value={form.lastName} onChange={(event) => set("lastName", event.target.value)} className={inputClass} autoComplete="family-name" /></Field>
            <Field label="Phone number" hint={phoneOk ? "Used for reminders. Verification comes later." : "Enter a valid phone number, e.g. +2348012345678"}>
              <input value={form.phoneNumber} onChange={(event) => set("phoneNumber", event.target.value)} className={inputClass} inputMode="tel" autoComplete="tel" aria-invalid={!phoneOk} />
            </Field>
            <Field label="Date of birth"><input type="date" value={form.dateOfBirth ?? ""} onChange={(event) => set("dateOfBirth", event.target.value || null)} className={inputClass} /></Field>
            <Field label="City"><input value={form.city ?? ""} onChange={(event) => set("city", event.target.value)} className={inputClass} autoComplete="address-level2" /></Field>
          </div>
          <p className="mb-2 mt-4 text-sm font-medium">Gender</p>
          <ChoiceChips name="gender" value={form.gender ?? ""} onChange={(value) => set("gender", (value || null) as Gender | null)} options={genders} />
        </Panel>
        <Panel title="Health profile">
          <div className="space-y-5">
            <TagInput label="Allergies" values={form.allergies} onChange={(value) => set("allergies", value)} hint="Medicines, foods or anything else. Pharmacists and clinicians see this when you share it." />
            <TagInput label="Ongoing conditions" values={form.chronicConditions} onChange={(value) => set("chronicConditions", value)} hint="For example, conditions you take regular medicine for." />
          </div>
        </Panel>
        <Panel title="Emergency contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><input value={form.emergencyContactName ?? ""} onChange={(event) => set("emergencyContactName", event.target.value)} className={inputClass} /></Field>
            <Field label="Phone" hint={emergencyOk ? undefined : "Enter a valid phone number"}><input value={form.emergencyContactPhone ?? ""} onChange={(event) => set("emergencyContactPhone", event.target.value)} className={inputClass} inputMode="tel" aria-invalid={!emergencyOk} /></Field>
          </div>
        </Panel>
      </Body>
      <StickyAction>
        <button type="button" disabled={!valid || saving} onClick={() => void save()} className={primaryButton}>{saving ? "Saving…" : "Save changes"}</button>
      </StickyAction>
    </Screen>
  );
}

export function PersonalScreen() {
  const { session } = useSession();
  if (session.status !== "authenticated" || !session.user.profile) return null;
  return <Form key={session.user.profile.version} profile={session.user.profile} />;
}

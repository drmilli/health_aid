"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, Spinner, TextField } from "@health-aid/ui";
import { AuthHeading, AuthSteps, authField, authPrimary } from "@/features/auth/auth-ui";
import { completeProfileSchema, genderOptions } from "@health-aid/validation";
import { useSession } from "@/features/auth";
import { authErrorMessage } from "@/features/auth/error-message";
import { api } from "@/lib/api";
import { env } from "@/lib/env";

type Fields = {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  city: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
};

const genderLabels: Record<(typeof genderOptions)[number], string> = {
  female: "Female",
  male: "Male",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};

const empty: Fields = { firstName: "", lastName: "", phoneNumber: "+234", dateOfBirth: "", gender: "", city: "", emergencyContactName: "", emergencyContactPhone: "" };

export function OnboardingForm() {
  const router = useRouter();
  const { session, reload } = useSession();
  const [fields, setFields] = useState<Fields>(empty);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields | "dataProcessingConsent", string>>>({});
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (session.status === "anonymous") router.replace("/sign-in");
    if (session.status === "authenticated" && !session.user.onboardingRequired) router.replace("/dashboard");
  }, [session, router]);

  if (session.status !== "authenticated" || !session.user.onboardingRequired) {
    return (
      <div className="flex justify-center py-20 text-brand-600">
        <Spinner />
      </div>
    );
  }

  const set = (key: keyof Fields) => (event: { target: { value: string } }) => setFields((current) => ({ ...current, [key]: event.target.value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    if (!env.consentVersion) return;
    const optional = (value: string) => (value.trim() ? value.trim() : undefined);
    const parsed = completeProfileSchema.safeParse({
      firstName: fields.firstName,
      lastName: fields.lastName,
      phoneNumber: fields.phoneNumber.replace(/\s/g, ""),
      dateOfBirth: optional(fields.dateOfBirth),
      gender: optional(fields.gender),
      city: fields.city,
      emergencyContactName: fields.emergencyContactName,
      emergencyContactPhone: optional(fields.emergencyContactPhone.replace(/\s/g, "")),
      consentVersion: env.consentVersion,
      dataProcessingConsent: consent,
    });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof errors;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await api.users.completeOnboarding(parsed.data);
      await reload();
      router.replace("/dashboard");
    } catch (caught) {
      setError(authErrorMessage(caught));
      setLoading(false);
    }
  }

  const section = "space-y-4";
  const heading = "text-sm font-semibold text-text";

  return (
    <div>
      <AuthSteps current={3} />
      <AuthHeading title="Tell us about you">A few details so clinicians know who they&apos;re caring for. You can change these later.</AuthHeading>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-8">
        <fieldset className={section}>
          <legend className={`${heading} mb-4`}>About you</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="First name" autoComplete="given-name" value={fields.firstName} onChange={set("firstName")} error={errors.firstName} required className={authField} />
            <TextField label="Last name" autoComplete="family-name" value={fields.lastName} onChange={set("lastName")} error={errors.lastName} required className={authField} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Date of birth" type="date" autoComplete="bday" value={fields.dateOfBirth} onChange={set("dateOfBirth")} error={errors.dateOfBirth} className={authField} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="gender" className="text-sm font-medium text-text">Gender</label>
              <select
                id="gender"
                value={fields.gender}
                onChange={set("gender")}
                className="h-12 rounded-xl border border-border bg-surface px-3 text-base text-text outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              >
                <option value="">Select (optional)</option>
                {genderOptions.map((option) => (
                  <option key={option} value={option}>{genderLabels[option]}</option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className={section}>
          <legend className={`${heading} mb-4`}>Contact</legend>
          <TextField
            label="Phone number"
            type="tel"
            autoComplete="tel"
            hint="International format, e.g. +2348012345678. Used to contact you, not to sign in."
            value={fields.phoneNumber}
            onChange={set("phoneNumber")}
            error={errors.phoneNumber}
            required
            className={authField}
          />
          <TextField label="City" autoComplete="address-level2" value={fields.city} onChange={set("city")} error={errors.city} className={authField} />
        </fieldset>

        <fieldset className={section}>
          <legend className={`${heading} mb-1`}>Emergency contact <span className="font-normal text-text-muted">(optional)</span></legend>
          <p className="text-[13px] text-text-muted">Someone we can reach if you need urgent help during a consultation.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" value={fields.emergencyContactName} onChange={set("emergencyContactName")} error={errors.emergencyContactName} className={authField} />
            <TextField label="Phone" type="tel" value={fields.emergencyContactPhone} onChange={set("emergencyContactPhone")} error={errors.emergencyContactPhone} className={authField} />
          </div>
        </fieldset>

        {env.consentVersion ? (
          <div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-surface-muted p-4 text-sm leading-relaxed text-text ring-1 ring-border">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                aria-invalid={errors.dataProcessingConsent ? true : undefined}
                className="mt-0.5 size-5 shrink-0 accent-brand-900"
              />
              {/* TODO: display the approved data-processing consent text for this version (task.md). */}
              <span>
                I agree to Health Aid processing my personal and health information to provide care, as described in the
                data-processing notice (version {env.consentVersion}).
              </span>
            </label>
            {errors.dataProcessingConsent && <p className="mt-1.5 text-sm text-danger-600">{errors.dataProcessingConsent}</p>}
          </div>
        ) : (
          <Alert tone="warning" title="Consent not configured">
            The approved data-processing consent version isn&apos;t set, so profiles can&apos;t be completed yet. Set
            NEXT_PUBLIC_DATA_PROCESSING_CONSENT_VERSION to match the API.
          </Alert>
        )}

        {error && <Alert tone="danger">{error}</Alert>}
        <button type="submit" disabled={loading || !env.consentVersion} className={authPrimary}>
          {loading && <Spinner size="sm" label="" />}
          Finish setup
        </button>
      </form>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { DirectoryReviewInput, PrivatePartner, PrivateProvider } from "@health-aid/types";
import { Alert, Button, cn, PageHeader, Spinner, TextField, formatDate, formatDateTime } from "@health-aid/ui";
import { ChevronLeft } from "@health-aid/ui/icons";
import { adminError, caseHint, categoryLabel, chip, dateFromToday, panel, statusLabel, statusTone } from "@/features/admin/admin";
import { api } from "@/lib/api";

type Kind = "providers" | "partners";
type Profile = PrivateProvider | PrivatePartner;
const isProvider = (profile: Profile): profile is PrivateProvider => "display_name" in profile;
const decisionLabel = { verified: "Verified", rejected: "Rejected", suspended: "Suspended" } as const;

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[180px_1fr]">
      <dt className="text-sm text-text-muted">{title}</dt>
      <dd className="text-sm text-text">{children}</dd>
    </div>
  );
}

/** Default "check again by": a year from now, never later than the licence. */
function defaultRecheck(profile: Profile): string {
  const year = dateFromToday(365);
  if (!isProvider(profile)) return year;
  const licence = profile.licence_expires_on.slice(0, 10);
  return licence < year ? licence : year;
}

/** One clinician or partner: the details to check, a decision, and the review history. */
export function ProfileReviewScreen({ kind, id }: { kind: Kind; id: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [checked, setChecked] = useState(false);
  const [recheck, setRecheck] = useState("");

  const load = useCallback(async () => {
    try {
      const next = kind === "providers" ? await api.directory.adminProvider(id) : await api.directory.adminPartner(id);
      setProfile(next);
      setRecheck(defaultRecheck(next));
    } catch (caught) {
      setError(adminError(caught));
    }
  }, [kind, id]);
  useEffect(() => {
    let live = true;
    (kind === "providers" ? api.directory.adminProvider(id) : api.directory.adminPartner(id)).then(
      (next: Profile) => { if (live) { setProfile(next); setRecheck(defaultRecheck(next)); } },
      (caught) => { if (live) setError(adminError(caught)); },
    );
    return () => { live = false; };
  }, [kind, id]);

  async function act(name: string, work: () => Promise<unknown>, done: string) {
    setBusy(name);
    setError(null);
    setNotice(null);
    try {
      await work();
      setNotice(done);
      setReference("");
      setChecked(false);
    } catch (caught) {
      setError(adminError(caught));
    } finally {
      setBusy(null);
      await load();
    }
  }

  function decide(decision: DirectoryReviewInput["decision"]) {
    if (!profile) return;
    const confirmText = { verified: "Verify this profile? It will be shown to patients.", rejected: "Reject this profile?", suspended: "Suspend this profile? It will be hidden from patients straight away." }[decision];
    if (!window.confirm(confirmText)) return;
    void act(
      decision,
      () =>
        api.directory.review(kind, id, {
          version: profile.version,
          decision,
          evidenceReference: reference.trim(),
          evidenceChecked: true,
          // Midnight Lagos time at the start of that day: never after the licence's own expiry date.
          ...(decision === "verified" ? { verificationExpiresAt: `${recheck}T00:00:00+01:00` } : {}),
        }),
      `${decisionLabel[decision]}.`,
    );
  }

  if (!profile)
    return error ? <Alert tone="danger">{error}</Alert> : <div className="grid place-items-center py-16"><Spinner label="Loading profile" /></div>;

  const name = isProvider(profile) ? profile.display_name : profile.name;
  const canDecide = reference.trim().length > 0 && checked;
  const evidence = (
    <div className="space-y-3">
      <TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} />
      <label className="flex items-start gap-2 text-sm text-text">
        <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} className="mt-0.5 size-4" />
        {isProvider(profile)
          ? "I checked this licence with the licensing body myself, and it belongs to this person."
          : "I checked this registration with the registering body myself, and it belongs to this organisation."}
      </label>
    </div>
  );

  return (
    <div className="space-y-6">
      <Link href={kind === "partners" ? "/admin/verification?tab=partners" : "/admin/verification"} className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text">
        <ChevronLeft className="size-4" />Verification
      </Link>
      <PageHeader title={name} description={isProvider(profile) ? profile.specialty : categoryLabel[profile.category]} actions={<span className={cn(chip, statusTone[profile.status])}>{statusLabel[profile.status]}</span>} />
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className={panel}>
            <h2 className="font-semibold text-text">Details to check</h2>
            <dl className="mt-2 divide-y divide-border">
              {isProvider(profile) ? (
                <>
                  <Row title="Licence number">{profile.licence_number}</Row>
                  <Row title="Licensing body">{profile.licensing_body}</Row>
                  <Row title="Licence valid until">{formatDate(profile.licence_expires_on)}</Row>
                  <Row title="Works as">{profile.employment_type === "employed" ? "Employed" : "Independent"}</Row>
                  <Row title="Languages">{profile.languages.join(", ")}</Row>
                  <Row title="About">{profile.biography}</Row>
                </>
              ) : (
                <>
                  <Row title="Registration number">{profile.registration_number}</Row>
                  <Row title="Address">{[profile.address, profile.city, profile.state].join(", ")}</Row>
                  <Row title="Contact email">{profile.contact_email}</Row>
                  <Row title="Contact phone">{profile.contact_phone}</Row>
                  <Row title="About">{profile.description}</Row>
                </>
              )}
              {profile.verification_expires_at && <Row title="Check again by">{formatDate(profile.verification_expires_at)}</Row>}
            </dl>
          </section>

          <section className={panel}>
            <h2 className="font-semibold text-text">Review history</h2>
            {profile.reviews.length === 0 ? (
              <p className="mt-2 text-sm text-text-muted">No decisions yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {profile.reviews.map((review) => (
                  <li key={review.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                    <span className={cn(chip, statusTone[review.decision])}>{decisionLabel[review.decision]}</span>
                    <span className="text-text">Case {review.evidence_reference}</span>
                    <span className="ml-auto text-text-muted">{formatDateTime(review.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className={panel}>
            <h2 className="font-semibold text-text">Decision</h2>
            {(profile.status === "draft" || profile.status === "rejected") && (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-text-muted">This profile hasn&apos;t been sent for review. Send it once the details are complete.</p>
                <Button loading={busy === "submit"} disabled={busy !== null} onClick={() => void act("submit", () => api.directory.submit(kind, id, profile.version), "Sent for review.")}>Send for review</Button>
              </div>
            )}
            {profile.status === "pending" && (
              <div className="mt-3 space-y-4">
                {evidence}
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-text">Check again by</span>
                  <input type="date" value={recheck} min={dateFromToday(1)} max={isProvider(profile) ? profile.licence_expires_on.slice(0, 10) : undefined} onChange={(event) => setRecheck(event.target.value)} className="h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3" />
                  <span className="mt-1 block text-xs text-text-muted">{isProvider(profile) ? "No later than the licence's expiry. They're hidden from patients after this date until checked again." : "They're hidden from patients after this date until checked again."}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button loading={busy === "verified"} disabled={!canDecide || !recheck || busy !== null} onClick={() => decide("verified")}>Verify</Button>
                  <Button variant="secondary" loading={busy === "rejected"} disabled={!canDecide || busy !== null} onClick={() => decide("rejected")}>Reject</Button>
                </div>
              </div>
            )}
            {profile.status === "verified" && (
              <div className="mt-3 space-y-4">
                <p className="text-sm text-text-muted">Verified and shown to patients. Suspend if the licence or registration is no longer valid.</p>
                {evidence}
                <div className="flex flex-wrap gap-2">
                  <Button variant="danger" loading={busy === "suspended"} disabled={!canDecide || busy !== null} onClick={() => decide("suspended")}>Suspend</Button>
                  <Button variant="secondary" loading={busy === "submit"} disabled={busy !== null} onClick={() => void act("submit", () => api.directory.submit(kind, id, profile.version), "Sent for a fresh review. Hidden from patients until verified again.")}>Check again</Button>
                </div>
              </div>
            )}
            {profile.status === "suspended" && (
              <div className="mt-3 space-y-4">
                <p className="text-sm text-text-muted">Suspended and hidden from patients. Reject it so the details can be corrected and sent for review again.</p>
                {evidence}
                <Button variant="secondary" loading={busy === "rejected"} disabled={!canDecide || busy !== null} onClick={() => decide("rejected")}>Reject</Button>
              </div>
            )}
          </section>

          {isProvider(profile) && <Prescribing userId={profile.user_id} verified={profile.status === "verified"} />}
        </div>
      </div>
    </div>
  );
}

/** Whether this clinician may prescribe from the medicines list. */
function Prescribing({ userId, verified }: { userId: string; verified: boolean }) {
  const [scope, setScope] = useState<{ enabled: boolean; evidenceReference: string | null; updatedAt: string | null } | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.clinical.prescribingScope(userId).then(setScope, (caught) => setError(adminError(caught)));
  }, [userId]);

  async function toggle() {
    if (!scope) return;
    const next = !scope.enabled;
    if (!window.confirm(next ? "Let this clinician prescribe from the medicines list?" : "Stop this clinician from prescribing?")) return;
    setBusy(true);
    setError(null);
    try {
      await api.clinical.setPrescribingScope(userId, next, reference.trim());
      setScope(await api.clinical.prescribingScope(userId));
      setReference("");
    } catch (caught) {
      setError(adminError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={panel}>
      <h2 className="font-semibold text-text">Prescribing</h2>
      {error && <Alert tone="danger" className="mt-3">{error}</Alert>}
      {!scope ? (
        <div className="py-4"><Spinner size="sm" label="Loading" /></div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-text">
            {scope.enabled ? "Can prescribe from the medicines list." : "Can't prescribe."}
            {scope.updatedAt && <span className="text-text-muted"> Changed {formatDateTime(scope.updatedAt)}.</span>}
          </p>
          {!verified && !scope.enabled && <p className="text-sm text-text-muted">Prescriptions can only be shared once the clinician is verified.</p>}
          <TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} />
          <Button variant={scope.enabled ? "danger" : "primary"} loading={busy} disabled={!reference.trim() || busy} onClick={() => void toggle()}>
            {scope.enabled ? "Stop prescribing" : "Allow prescribing"}
          </Button>
        </div>
      )}
    </section>
  );
}

"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { familyApi, isApiError, type FamilyAppointment, type FamilyLink } from "@health-aid/types";
import { Alert, Spinner, cn } from "@health-aid/ui";
import { Field, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const family = familyApi(apiClient);
const lengths = [
  { days: 30, label: "1 month" },
  { days: 90, label: "3 months" },
  { days: 180, label: "6 months" },
  { days: 364, label: "1 year" },
];
const dateLabel = (iso: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(iso));
const timeLabel = (iso: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso));

function Appointments({ link }: { link: FamilyLink }) {
  const [items, setItems] = useState<FamilyAppointment[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    family.appointments(link.id).then((p) => setItems(p.items), () => setFailed(true));
  }, [link.id]);
  if (failed) return <p className="text-xs text-text-muted">Their appointments aren&apos;t available right now.</p>;
  if (!items) return <Spinner size="sm" label="Loading appointments" />;
  const upcoming = items.filter((a) => a.status === "confirmed" && new Date(a.starts_at) > new Date());
  if (!upcoming.length) return <p className="text-xs text-text-muted">No upcoming appointments.</p>;
  return (
    <ul className="space-y-1">
      {upcoming.map((a) => <li key={a.id} className="rounded-xl bg-surface-muted px-3 py-2 text-sm">📅 {timeLabel(a.starts_at)}</li>)}
    </ul>
  );
}

/** Share your appointment times with a relative or carer, and see the times others share with you. Never clinical details. */
export function FamilyScreen() {
  const [links, setLinks] = useState<FamilyLink[] | null>(null);
  const [email, setEmail] = useState("");
  const [label, setLabel] = useState("");
  const [days, setDays] = useState(90);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(() => {
    family.list().then((p) => setLinks(p.items.filter((l) => l.state !== "revoked" && new Date(l.expires_at) > new Date())), () => setLinks([]));
  }, []);
  useEffect(() => refresh(), [refresh]);

  async function invite(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await family.invite({ caregiverEmail: email.trim(), label: label.trim(), expiresAt: new Date(Date.now() + days * 86_400_000).toISOString() });
      setEmail("");
      setLabel("");
      setNotice("Invite sent. They'll see it on their Family screen and can accept it.");
      refresh();
    } catch (caught) {
      setError(
        isApiError(caught) && caught.code === "NOT_FOUND"
          ? "We couldn't find a Health Aid account with that email. Ask them to sign up first, then try again."
          : isApiError(caught) && caught.code === "CONFLICT"
            ? "You've already invited this person."
            : apiErrorMessage(caught),
      );
    } finally {
      setBusy(false);
    }
  }

  async function act(link: FamilyLink, accept: boolean) {
    setBusy(true);
    setError(null);
    try {
      await (accept ? family.accept(link.id, link.version) : family.revoke(link.id, link.version));
      refresh();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const mine = links?.filter((l) => l.direction === "shared_by_me") ?? [];
  const theirs = links?.filter((l) => l.direction === "shared_with_me") ?? [];

  return (
    <div className="mx-auto w-full max-w-3xl pb-10 lg:px-10 lg:pt-10">
      <ScreenHeader title="Family & dependants" backHref="/settings" />
      <div className="space-y-6 px-4 lg:px-0">
        <section className="rounded-[32px] bg-peach-200/70 p-5 sm:p-6">
          <p className="text-3xl">👨‍👩‍👧</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-text">Keep your family in the loop</h2>
          <p className="mt-1 text-sm text-text">Let a relative or carer see when your appointments are, so they can help you get there. They never see your health records, notes or results.</p>
        </section>

        {error && <Alert tone="danger" title="Something went wrong">{error}</Alert>}
        {notice && <Alert tone="success" title="Done">{notice}</Alert>}

        <form onSubmit={invite} className="space-y-3 rounded-3xl bg-surface p-5 ring-1 ring-border">
          <h3 className="font-semibold">Invite someone</h3>
          <Field label="Their email" hint="The email they use to sign in to Health Aid.">
            <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Who are they to you?">
            <input className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Daughter, Husband, Carer" maxLength={100} required />
          </Field>
          <Field label="Share for">
            <div className="flex flex-wrap gap-2">
              {lengths.map((l) => (
                <button key={l.days} type="button" onClick={() => setDays(l.days)} className={cn("rounded-full px-4 py-2 text-sm font-semibold", days === l.days ? "bg-brand-900 text-white" : "bg-surface-muted")}>{l.label}</button>
              ))}
            </div>
          </Field>
          <button type="submit" disabled={busy || !email.trim() || !label.trim()} className={primaryButton}>Send invite</button>
        </form>

        {!links && <div className="grid place-items-center py-8"><Spinner label="Loading" /></div>}

        {theirs.length > 0 && (
          <section className="space-y-3">
            <h3 className="font-semibold">Shared with you</h3>
            {theirs.map((l) => (
              <div key={l.id} className="space-y-2 rounded-3xl bg-surface p-4 ring-1 ring-border">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{l.other_first_name ?? "Someone"}</span>
                  <span className="text-sm text-text-muted">calls you their {l.label.toLowerCase()}</span>
                  <span className="ml-auto text-xs text-text-muted">until {dateLabel(l.expires_at)}</span>
                </div>
                {l.state === "invited" ? (
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} onClick={() => void act(l, true)} className="rounded-full bg-brand-900 px-4 py-2 text-sm font-semibold text-white">Accept</button>
                    <button type="button" disabled={busy} onClick={() => void act(l, false)} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-border">Decline</button>
                  </div>
                ) : (
                  <>
                    <Appointments link={l} />
                    <button type="button" disabled={busy} onClick={() => void act(l, false)} className="text-xs font-semibold text-danger-600">Stop following</button>
                  </>
                )}
              </div>
            ))}
          </section>
        )}

        {mine.length > 0 && (
          <section className="space-y-3">
            <h3 className="font-semibold">People who can see your appointments</h3>
            <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-surface ring-1 ring-border">
              {mine.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-2 p-4">
                  <span className="font-semibold">{l.other_first_name ?? "Invited person"}</span>
                  <span className="text-sm text-text-muted">{l.label}</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", l.state === "accepted" ? "bg-accent-300/40 text-brand-900" : "bg-sun-100 text-text")}>{l.state === "accepted" ? "Can see" : "Invite sent"}</span>
                  <span className="text-xs text-text-muted">until {dateLabel(l.expires_at)}</span>
                  <button type="button" disabled={busy} onClick={() => void act(l, false)} className="ml-auto text-sm font-semibold text-danger-600">Stop sharing</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

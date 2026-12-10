"use client";

import { useCallback, useEffect, useState } from "react";
import type { ConsentHistoryEntry, PrivacyRequest } from "@health-aid/types";
import { Alert, Spinner } from "@health-aid/ui";
import { DownloadIcon, EyeOffIcon, LockIcon, ShareIcon, TrashIcon } from "@/components/app/icons";
import { Badge, Body, Panel, Screen, secondaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const consentLabel: Record<ConsentHistoryEntry["type"], string> = {
  data_processing: "Data processing",
  telehealth: "Telehealth",
  data_sharing: "Sharing with providers",
};
const requestTone = { pending: "warning", cancelled: "muted", completed: "success", rejected: "danger" } as const;
const dateLabel = (iso: string) => new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(iso));

export function PrivacyScreen() {
  const [consents, setConsents] = useState<ConsentHistoryEntry[] | null>(null);
  const [requests, setRequests] = useState<PrivacyRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const [consentPage, requestPage] = await Promise.all([api.users.consents(), api.users.privacyRequests()]);
      setConsents(consentPage.items);
      setRequests(requestPage.items);
    } catch (caught) {
      setError(apiErrorMessage(caught));
      setConsents((current) => current ?? []);
      setRequests((current) => current ?? []);
    }
  }, []);

  useEffect(() => {
    // Load after mount (not synchronously in the effect body).
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await load();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const revoke = (consent: ConsentHistoryEntry) =>
    run(() => api.users.revokeConsent(consent.id));
  const request = (type: PrivacyRequest["type"]) =>
    run(() => api.users.requestPrivacy(type));
  const cancel = (item: PrivacyRequest) =>
    run(() => api.users.cancelPrivacyRequest(item.id));

  const pendingType = (type: PrivacyRequest["type"]) => requests?.some((item) => item.type === type && item.status === "pending");

  return (
    <Screen>
      <ScreenHeader title="Privacy & consent" backHref="/settings" />
      <Body>
        {error && <Alert tone="danger" title="Something went wrong">{error}</Alert>}

        <Panel title="Your consents" action={<LockIcon className="size-5 text-brand-500" />}>
          {consents === null ? (
            <div className="grid place-items-center py-6"><Spinner /></div>
          ) : consents.length === 0 ? (
            <p className="text-sm text-text-muted">No consents recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {consents.map((consent) => (
                <li key={consent.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{consentLabel[consent.type]}</p>
                    <p className="text-xs text-text-muted">Version {consent.version} · given {dateLabel(consent.grantedAt)}{consent.revokedAt ? ` · withdrawn ${dateLabel(consent.revokedAt)}` : ""}</p>
                  </div>
                  {consent.revokedAt ? (
                    <Badge tone="muted">Withdrawn</Badge>
                  ) : consent.type === "data_processing" ? (
                    <Badge tone="success">Active</Badge>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => void revoke(consent)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">Withdraw</button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-text-muted">Data processing consent is needed to use Health Aid. To withdraw it, request account deletion below.</p>
        </Panel>

        <Panel title="Sharing & private care">
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><ShareIcon className="mt-0.5 size-5 shrink-0 text-brand-500" /><span>Your records are shared with a clinician only for a visit you book. Choosing who else can see them, and for how long, is coming soon.</span></li>
            <li className="flex gap-3"><EyeOffIcon className="mt-0.5 size-5 shrink-0 text-brand-500" /><span>Counselling, psychiatry and reproductive health records are private by default.</span></li>
          </ul>
        </Panel>

        <Panel title="Your data">
          <div className="space-y-3">
            <div className="flex flex-col gap-3 rounded-2xl bg-surface-muted p-4 sm:flex-row sm:items-center">
              <DownloadIcon className="size-5 text-brand-500" />
              <p className="flex-1 text-sm"><span className="font-medium">Download a copy of your data</span><span className="block text-xs text-text-muted">We&apos;ll prepare an export and notify you when it&apos;s ready.</span></p>
              <button type="button" disabled={busy || pendingType("export")} onClick={() => void request("export")} className={secondaryButton}>{pendingType("export") ? "Requested" : "Request export"}</button>
            </div>
            <div className="rounded-2xl bg-red-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <TrashIcon className="size-5 text-red-700" />
                <p className="flex-1 text-sm text-red-900"><span className="font-medium">Delete your account</span><span className="block text-xs text-red-800">Some records may be kept where the law requires. Support will confirm with you first.</span></p>
                {!confirmDelete ? (
                  <button type="button" disabled={busy || pendingType("deletion")} onClick={() => setConfirmDelete(true)} className="rounded-full border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700">{pendingType("deletion") ? "Requested" : "Request deletion"}</button>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setConfirmDelete(false); void request("deletion"); }} className="rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white">Yes, request</button>
                    <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold">Cancel</button>
                  </div>
                )}
              </div>
            </div>
          </div>
          {requests && requests.length > 0 && (
            <ul className="mt-4 divide-y divide-border">
              {requests.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="flex-1 capitalize">{item.type} request · {dateLabel(item.createdAt)}</span>
                  <Badge tone={requestTone[item.status]} className="capitalize">{item.status}</Badge>
                  {item.status === "pending" && <button type="button" disabled={busy} onClick={() => void cancel(item)} className="text-xs font-semibold text-brand-600">Cancel</button>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </Body>
    </Screen>
  );
}

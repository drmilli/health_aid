"use client";

import { useCallback, useEffect, useState } from "react";
import type { StaffAccount } from "@health-aid/types";
import { Alert, Button, cn, EmptyState, PageHeader, Spinner, TextField, formatDateTime } from "@health-aid/ui";
import { KeyIcon } from "@health-aid/ui/icons";
import { adminError, caseHint, chip, panel, roleLabel, statusTone } from "@/features/admin/admin";
import { useStaffSession } from "@/features/auth/staff-session";
import { api } from "@/lib/api";

type Issued = { email: string; code: string; expiresAt: string; passkeysRemoved: boolean };

/** Staff accounts and their sign-in state. Admins issue one-time codes to set up a passkey. */
export function StaffAccessScreen() {
  const { session } = useStaffSession();
  const me = session.status === "authenticated" ? session.me.userId : null;
  const [items, setItems] = useState<StaffAccount[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [target, setTarget] = useState<{ account: StaffAccount; replace: boolean } | null>(null);
  const [reference, setReference] = useState("");
  const [issued, setIssued] = useState<Issued | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const page = await api.admin.staff(offset);
      setItems(page.items);
      setMore(page.items.length === page.limit);
    } catch (caught) {
      setError(adminError(caught));
    }
  }, [offset]);
  useEffect(() => {
    let live = true;
    api.admin.staff(offset).then(
      (page) => { if (live) { setItems(page.items); setMore(page.items.length === page.limit); } },
      (caught) => { if (live) setError(adminError(caught)); },
    );
    return () => { live = false; };
  }, [offset]);

  async function issue() {
    if (!target) return;
    if (target.replace && !window.confirm(`Remove ${target.account.email}'s passkeys and sign them out everywhere? They'll need this new code to sign in again.`)) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.admin.issueSetupCode(target.account.id, { replace: target.replace, evidenceReference: reference.trim() });
      setIssued({ email: target.account.email, ...result });
      setCopied(false);
      setTarget(null);
      setReference("");
      await load();
    } catch (caught) {
      setError(adminError(caught));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Staff access" description="Staff sign in with an emailed code and a passkey on their own device. To set up a passkey, they need a one-time code from you." />
      {error && <Alert tone="danger">{error}</Alert>}

      {issued && (
        <section className={cn(panel, "ring-brand-300")} aria-live="polite">
          <h2 className="font-semibold text-text">Setup code for {issued.email}</h2>
          <p className="mt-3 select-all font-mono text-2xl tracking-widest text-text">{issued.code}</p>
          <p className="mt-2 text-sm text-text-muted">
            Works once, until {formatDateTime(issued.expiresAt)}.{issued.passkeysRemoved && " Their old passkeys were removed and they've been signed out."}
          </p>
          <Alert tone="warning" className="mt-3">Give this code in person or by phone, never by email. It won&apos;t be shown again: if it&apos;s lost, issue a new one.</Alert>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={() => void copy()}>{copied ? "Copied" : "Copy code"}</Button>
            <Button variant="ghost" onClick={() => setIssued(null)}>Done</Button>
          </div>
        </section>
      )}

      {target && (
        <section className={panel}>
          <h2 className="font-semibold text-text">{target.replace ? "Replace passkey" : "Issue a setup code"} for {target.account.email}</h2>
          <p className="mt-1 text-sm text-text-muted">
            {target.replace
              ? "For a lost or replaced device. Their current passkeys stop working and they're signed out everywhere."
              : "They enter it after the emailed code, the first time they sign in. It replaces any earlier unused code."}
          </p>
          <div className="mt-4 max-w-md"><TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} /></div>
          <div className="mt-4 flex gap-2">
            <Button variant={target.replace ? "danger" : "primary"} loading={busy} disabled={reference.trim().length < 3 || busy} onClick={() => void issue()}>{target.replace ? "Remove passkeys and issue code" : "Issue code"}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => { setTarget(null); setReference(""); }}>Cancel</Button>
          </div>
        </section>
      )}

      {!items && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading staff" /></div>
      ) : items && items.length === 0 ? (
        <EmptyState title="No staff accounts" description="Staff accounts are created with a role on the server." />
      ) : items ? (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
          {items.map((account) => {
            const admin = account.roles.includes("admin");
            const self = account.id === me;
            return (
              <li key={account.id} className="flex flex-wrap items-center gap-4 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><KeyIcon className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-text">{account.email}{self && <span className="text-text-muted"> (you)</span>}</p>
                  <p className="text-sm text-text-muted">
                    {account.roles.map((role) => roleLabel[role] ?? role).join(", ")} ·{" "}
                    {account.passkeys > 0
                      ? `${account.passkeys} passkey${account.passkeys === 1 ? "" : "s"}`
                      : account.setup_code_expires_at
                        ? `Setup code waiting, until ${formatDateTime(account.setup_code_expires_at)}`
                        : "No passkey yet"}
                  </p>
                </div>
                {account.status !== "active" && <span className={cn(chip, statusTone[account.status] ?? statusTone.suspended)}>{account.status === "suspended" ? "Suspended" : account.status}</span>}
                {admin || self ? (
                  <span className="text-xs text-text-muted">{self ? "Ask another administrator" : "Administrators: use the server script"}</span>
                ) : account.status === "active" ? (
                  <Button size="sm" variant={account.passkeys > 0 ? "secondary" : "primary"} onClick={() => { setTarget({ account, replace: account.passkeys > 0 }); setIssued(null); }}>
                    {account.passkeys > 0 ? "Replace passkey" : "Issue setup code"}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {(offset > 0 || more) && (
        <div className="flex gap-2">
          <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 50))} className="text-sm font-medium text-brand-700 disabled:text-text-muted">Previous</button>
          <button disabled={!more} onClick={() => setOffset(offset + 50)} className="text-sm font-medium text-brand-700 disabled:text-text-muted">Next</button>
        </div>
      )}
    </div>
  );
}

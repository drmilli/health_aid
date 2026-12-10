"use client";

import { useState, type FormEvent } from "react";
import { isApiError, type AdminUser } from "@health-aid/types";
import { Alert, Button, cn, PageHeader, TextField, formatDateTime } from "@health-aid/ui";
import { adminError, caseHint, chip, panel, roleLabel, statusTone } from "@/features/admin/admin";
import { useStaffSession } from "@/features/auth/staff-session";
import { api } from "@/lib/api";

/** Find one account by its exact email, then suspend or restore it. Accounts are never listed in bulk. */
export function AccountsScreen() {
  const { session } = useStaffSession();
  const me = session.status === "authenticated" ? session.me.userId : null;
  const [email, setEmail] = useState("");
  const [user, setUser] = useState<AdminUser | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState<"find" | "status" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function find(event: FormEvent) {
    event.preventDefault();
    setBusy("find");
    setError(null);
    setNotice(null);
    setUser(null);
    try {
      setUser(await api.admin.findUser(email.trim()));
    } catch (caught) {
      setError(isApiError(caught) && caught.code === "NOT_FOUND" ? "No account uses that email." : adminError(caught));
    } finally {
      setBusy(null);
    }
  }

  async function setStatus(status: "active" | "suspended") {
    if (!user) return;
    if (!window.confirm(status === "suspended" ? `Suspend ${user.email}? They'll be signed out everywhere and can't sign in until restored.` : `Restore ${user.email}? They'll be able to sign in again.`)) return;
    setBusy("status");
    setError(null);
    setNotice(null);
    try {
      await api.admin.setStatus(user.id, { status, evidenceReference: reference.trim() });
      setUser(await api.admin.findUser(user.email));
      setReference("");
      setNotice(status === "suspended" ? "Account suspended." : "Account restored.");
    } catch (caught) {
      setError(adminError(caught));
    } finally {
      setBusy(null);
    }
  }

  const protectedAccount = user && (user.id === me || user.roles.includes("admin"));
  return (
    <div className="space-y-6">
      <PageHeader title="Accounts" description="Look up one account by its exact email address. Every lookup is recorded in the audit log." />
      <form onSubmit={find} className="flex max-w-xl flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1"><TextField label="Email address" type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
        <Button type="submit" loading={busy === "find"} disabled={!email.trim() || busy !== null}>Find</Button>
      </form>
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}
      {user && (
        <section className={cn(panel, "max-w-xl space-y-4")}>
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 truncate font-semibold text-text">{user.email}</p>
            <span className={cn(chip, statusTone[user.status] ?? "bg-surface-muted text-text-muted")}>{user.status === "active" ? "Active" : user.status === "suspended" ? "Suspended" : user.status}</span>
          </div>
          <p className="text-sm text-text-muted">
            {user.roles.length ? user.roles.map((role) => roleLabel[role] ?? role).join(", ") : "No role yet"} · Joined {formatDateTime(user.created_at)}
          </p>
          {protectedAccount ? (
            <p className="text-sm text-text-muted">You can&apos;t change your own account or another administrator&apos;s here.</p>
          ) : user.status === "active" || user.status === "suspended" ? (
            <>
              <TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} />
              {user.status === "active" ? (
                <Button variant="danger" loading={busy === "status"} disabled={reference.trim().length < 3 || busy !== null} onClick={() => void setStatus("suspended")}>Suspend account</Button>
              ) : (
                <Button loading={busy === "status"} disabled={reference.trim().length < 3 || busy !== null} onClick={() => void setStatus("active")}>Restore account</Button>
              )}
            </>
          ) : null}
        </section>
      )}
    </div>
  );
}

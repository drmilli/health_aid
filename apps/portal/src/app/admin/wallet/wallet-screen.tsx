"use client";

import { useEffect, useState, type FormEvent } from "react";
import { walletApi, type WalletPolicyState } from "@health-aid/types";
import { Alert, Button, PageHeader, Spinner, TextField, cn, formatDateTime, formatNaira } from "@health-aid/ui";
import { caseHint, chip, panel } from "@/features/admin/admin";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const wallet = walletApi(apiClient);
/** The API's ceiling: 2,000,000,000 kobo. */
const MAX_NAIRA = 20_000_000;
const providerName = { whop: "Whop", paystack: "Paystack" } as const;

const walletError = (error: unknown) =>
  apiErrorMessage(error, {
    FORBIDDEN: "Changing wallet settings needs finance access. Ask an administrator who manages roles to grant it.",
    INVALID_REQUEST: "Check the amounts: each must be a whole number of naira, and the top-up limit can't be more than the balance limit.",
  });

/** Whole naira from the form, or null if it isn't a usable amount. */
function naira(value: string): number | null {
  const clean = value.replace(/[,\s₦]/g, "");
  if (!/^\d+$/.test(clean)) return null;
  const n = Number(clean);
  return n >= 1 && n <= MAX_NAIRA ? n : null;
}

/** Limits on patients' Health Aid wallets. Top-ups stay off until an administrator switches them on here. */
export function WalletScreen() {
  const [state, setState] = useState<WalletPolicyState | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [maxBalance, setMaxBalance] = useState("200000");
  const [maxTopup, setMaxTopup] = useState("50000");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function show(next: WalletPolicyState) {
    setState(next);
    if (next.policy) {
      setEnabled(next.policy.enabled);
      setMaxBalance(String(next.policy.max_balance_minor / 100));
      setMaxTopup(String(next.policy.max_transaction_minor / 100));
    }
  }

  useEffect(() => {
    let live = true;
    wallet.currentPolicy().then(
      (next) => live && show(next),
      (caught) => live && setError(walletError(caught)),
    );
    return () => {
      live = false;
    };
  }, []);

  const balance = naira(maxBalance);
  const topup = naira(maxTopup);
  const problem =
    balance === null
      ? `Enter a whole number of naira for the wallet limit, up to ${formatNaira(MAX_NAIRA * 100)}.`
      : topup === null
        ? "Enter a whole number of naira for the top-up limit."
        : topup > balance
          ? "The top-up limit can't be more than the wallet limit."
          : null;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (problem || balance === null || topup === null) return;
    const summary = enabled
      ? `Allow top-ups, with wallets capped at ${formatNaira(balance * 100)} and each top-up at most ${formatNaira(topup * 100)}?`
      : "Switch wallet top-ups off? Patients keep their balance and can still spend it.";
    if (!window.confirm(summary)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await wallet.policy({ enabled, maxBalanceMinor: balance * 100, maxTransactionMinor: topup * 100, evidenceReference: reference.trim() });
      setReference("");
      show(await wallet.currentPolicy());
      setNotice(enabled ? "Saved. New top-ups follow these limits from now on." : "Saved. Top-ups are off.");
    } catch (caught) {
      setError(walletError(caught));
    } finally {
      setBusy(false);
    }
  }

  if (!state && !error) return <div className="grid place-items-center py-16"><Spinner label="Loading" /></div>;

  const policy = state?.policy ?? null;
  const on = Boolean(policy?.enabled);

  return (
    <div className="space-y-6">
      <PageHeader title="Wallet settings" description="Limits on patients' Health Aid wallets. Top-ups stay off until they're switched on here." />
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {state && (
        <section className={panel} aria-labelledby="wallet-now">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="wallet-now" className="font-semibold text-text">In force now</h2>
            <span className={cn(chip, on ? "bg-success-50 text-success-700" : "bg-surface-muted text-text-muted")}>{on ? "Top-ups on" : "Top-ups off"}</span>
          </div>
          {policy ? (
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-text-muted">Most a wallet can hold</dt><dd className="mt-1 text-lg font-semibold tabular-nums text-text">{formatNaira(policy.max_balance_minor)}</dd></div>
              <div><dt className="text-text-muted">Most per top-up</dt><dd className="mt-1 text-lg font-semibold tabular-nums text-text">{formatNaira(policy.max_transaction_minor)}</dd></div>
              <div><dt className="text-text-muted">Set</dt><dd className="mt-1 text-text">{formatDateTime(policy.created_at)}<span className="block truncate text-xs text-text-muted">Ref: {policy.evidence_reference}</span></dd></div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-text-muted">No limits set yet, so patients can&apos;t top up. They see &ldquo;This top-up can&apos;t go ahead&rdquo; until you save settings below.</p>
          )}
          <p className="mt-4 border-t border-border pt-4 text-sm text-text-muted">
            Patients pay for top-ups through <span className="font-medium text-text">{providerName[state.provider]}</span>.
          </p>
          {!state.providerReady && (
            <div className="mt-3">
              <Alert tone="warning" title={`${providerName[state.provider]} isn't set up on the server`}>
                {state.provider === "whop"
                  ? "Add WHOP_API_KEY, WHOP_ACCOUNT_ID and WHOP_WEBHOOK_SECRET to the API's settings. Until then, top-ups fail even when they're switched on here."
                  : "Add PAYSTACK_SECRET_KEY to the API's settings, or set WHOP_NGN_ENABLED=true to take top-ups through Whop. Until then, top-ups fail even when they're switched on here."}
              </Alert>
            </div>
          )}
        </section>
      )}

      {state && (
        <form onSubmit={(event) => void save(event)} className={cn(panel, "space-y-5")} aria-labelledby="wallet-change">
          <div>
            <h2 id="wallet-change" className="font-semibold text-text">Change settings</h2>
            <p className="mt-1 text-sm text-text-muted">Changes apply to new top-ups. Money already in wallets stays there, even above a lower limit.</p>
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
            <span>
              <span className="font-medium text-text">Allow top-ups</span>
              <span className="block text-text-muted">When off, patients can still spend what&apos;s in their wallet and receive refunds into it.</span>
            </span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Most a wallet can hold (₦)" inputMode="numeric" value={maxBalance} onChange={(event) => setMaxBalance(event.target.value)} hint={balance ? formatNaira(balance * 100) : "Whole naira"} />
            <TextField label="Most per top-up (₦)" inputMode="numeric" value={maxTopup} onChange={(event) => setMaxTopup(event.target.value)} hint={topup ? formatNaira(topup * 100) : "Whole naira"} />
          </div>
          {problem && <p className="text-sm text-danger-600" role="status">{problem}</p>}
          <TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} />
          <Button type="submit" loading={busy} disabled={busy || problem !== null || reference.trim().length < 3}>Save wallet settings</Button>
        </form>
      )}
    </div>
  );
}

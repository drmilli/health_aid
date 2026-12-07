"use client";

import { useCallback, useEffect, useState } from "react";
import { walletApi, type WalletEntry } from "@health-aid/types";
import { Alert, cn, Spinner } from "@health-aid/ui";
import { DownloadIcon, FileIcon, PlusIcon, RefreshIcon, WalletIcon, XIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Panel, Screen, Segmented, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { useStore, type WalletTxn } from "@/features/commerce/store-provider";
import { dayParts, moneyLabel } from "@/features/providers/format";
import { apiClient } from "@/lib/api";
import { env } from "@/lib/env";
import { walletErrorMessage } from "./wallet-errors";

type Filter = "all" | "refund" | "payment" | "topup";
const kindTone = { topup: "brand", payment: "muted", refund: "success", credit: "violet" } as const;
const kindName = { topup: "Top-up", payment: "Payment", refund: "Refund", credit: "Credit" } as const;
const amounts = [500000, 1000000, 2000000, 5000000];
const wallet = walletApi(apiClient);
const lagosDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" });

function signed(kobo: number) {
  return `${kobo < 0 ? "−" : "+"}${moneyLabel(Math.abs(kobo))}`;
}

const liveKind: Record<WalletEntry["kind"], WalletTxn["kind"]> = { topup: "topup", purchase: "payment", refund: "refund", promotion: "credit" };
const liveLabel: Record<WalletEntry["kind"], string> = { topup: "Wallet top-up", purchase: "Payment", refund: "Refund", promotion: "Promotional credit" };

function fromEntry(entry: WalletEntry): WalletTxn {
  return {
    id: entry.id,
    date: lagosDate.format(new Date(entry.created_at)),
    label: liveLabel[entry.kind],
    amountKobo: entry.amount_minor,
    kind: liveKind[entry.kind],
    status: "completed",
  };
}

function Receipt({ txn, sample, onClose }: { txn: WalletTxn; sample: boolean; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Receipt" className="fixed inset-0 z-50 grid place-items-end bg-black/40 p-0 sm:place-items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-surface p-6 sm:rounded-3xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between"><p className="font-semibold text-brand-900">Receipt</p><button type="button" aria-label="Close" onClick={onClose} className="grid size-8 place-items-center rounded-full hover:bg-surface-muted"><XIcon className="size-4" /></button></div>
        <p className="mt-6 text-center text-3xl font-semibold text-brand-900">{moneyLabel(Math.abs(txn.amountKobo))}</p>
        <p className="text-center text-sm text-text-muted">{txn.label}</p>
        <dl className="mt-6 space-y-2 border-t border-dashed border-border pt-4 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-text-muted">Reference</dt><dd className="truncate font-mono text-xs">{txn.id.toUpperCase()}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Date</dt><dd>{dayParts(txn.date).long}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Type</dt><dd>{kindName[txn.kind]}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Status</dt><dd className="capitalize">{txn.status}</dd></div>
        </dl>
        <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-xs text-amber-800">
          {sample ? "Sample receipt. Real receipts and invoices are issued by the payments module." : "Payment confirmation, not a tax invoice. PDF receipts are coming soon."}
        </p>
        <button type="button" disabled className={`${secondaryButton} mt-4 w-full opacity-60`}><DownloadIcon className="size-4" />Download PDF</button>
      </div>
    </div>
  );
}

interface WalletViewProps {
  txns: WalletTxn[];
  balance: number;
  /** Demo only: pending refunds shown in the sample data. */
  pending: number;
  frozen: boolean;
  sample: boolean;
  receipt: string | null;
  onTopUp: (amountKobo: number) => Promise<void>;
  onRefresh?: () => void;
  topUpError?: string;
}

function WalletView({ txns, balance, pending, frozen, sample, receipt, onTopUp, onRefresh, topUpError }: WalletViewProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [topping, setTopping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState(String(amounts[1]));
  const [open, setOpen] = useState<WalletTxn | null>(null);
  const credits = txns.filter((item) => item.kind === "credit").reduce((sum, item) => sum + item.amountKobo, 0);
  const visible = txns.filter((item) => filter === "all" || item.kind === filter);

  async function topUp() {
    setBusy(true);
    try {
      await onTopUp(Number(amount));
      setTopping(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen wide>
      <ScreenHeader title="Wallet" backHref="/settings" />
      <Body>
        {receipt && <Alert tone="info" title={`Receipt for ${receipt}`}>Order receipts appear in your transactions below.</Alert>}
        {frozen && <Alert tone="warning" title="Wallet on hold">Your wallet is paused while our team checks a payment. Your balance is safe. Contact support if you need help.</Alert>}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 p-6 text-white">
            <p className="flex items-center gap-2 text-sm text-white/80"><WalletIcon className="size-4" />Health Aid wallet</p>
            <p className="mt-3 text-4xl font-semibold">{moneyLabel(Math.max(balance, 0))}</p>
            <p className="mt-1 text-sm text-white/70">Available balance{pending ? ` · ${moneyLabel(pending)} refund pending` : ""}</p>
            <div className="relative mt-6 flex flex-wrap gap-2">
              <button type="button" disabled={frozen} onClick={() => setTopping((value) => !value)} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-800 disabled:opacity-60"><PlusIcon className="size-4" />Top up</button>
              <button type="button" disabled className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-2.5 text-sm font-semibold opacity-70"><DownloadIcon className="size-4" />Statement</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Panel><p className="text-xs text-text-muted">Promotional credits</p><p className="mt-1 text-xl font-semibold text-violet-700">{moneyLabel(credits)}</p><p className="mt-1 text-[11px] text-text-muted">Included in your balance</p></Panel>
            <Panel><p className="text-xs text-text-muted">Refunds pending</p><p className="mt-1 text-xl font-semibold text-success-700">{moneyLabel(pending)}</p><p className="mt-1 text-[11px] text-text-muted">Per partner refund policy</p></Panel>
          </div>
        </div>

        {topping && (
          <Panel title="Top up your wallet">
            <ChoiceChips name="amount" value={amount} onChange={setAmount} options={amounts.map((value) => ({ value: String(value), label: moneyLabel(value) }))} />
            <p className="mt-3 text-xs text-text-muted">
              {sample ? "Pay by card, bank transfer or mobile money. Wallet top-ups may need identity verification." : "You'll pay by card, bank transfer or USSD on a secure Paystack page, then come back here."}
            </p>
            {topUpError && <div className="mt-3"><Alert tone="danger">{topUpError}</Alert></div>}
            <button type="button" disabled={busy} onClick={() => void topUp()} className={`${smallPrimary} mt-4 disabled:opacity-50`}>
              {busy ? "Starting…" : `Top up ${moneyLabel(Number(amount))}${sample ? " (preview)" : ""}`}
            </button>
          </Panel>
        )}

        <Panel
          title="Transactions"
          action={onRefresh ? <button type="button" aria-label="Refresh" onClick={onRefresh} className="grid size-8 place-items-center rounded-full hover:bg-surface-muted"><RefreshIcon className="size-4 text-text-muted" /></button> : <RefreshIcon className="size-4 text-text-muted" />}
        >
          <Segmented label="Filter" items={[{ value: "all", label: "All" }, { value: "payment", label: "Payments" }, { value: "refund", label: "Refunds" }, { value: "topup", label: "Top-ups" }]} value={filter} onChange={setFilter} className="mb-3" />
          {visible.length === 0 ? (
            <p className="py-8 text-center text-sm text-text-muted">No transactions yet. Top-ups, payments and refunds will appear here.</p>
          ) : (
            <ul className="divide-y divide-border">
              {visible.map((txn) => (
                <li key={txn.id}>
                  <button type="button" onClick={() => setOpen(txn)} className="flex w-full items-center gap-3 py-3 text-left">
                    <span className="grid size-10 place-items-center rounded-2xl bg-surface-muted text-brand-600"><FileIcon className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{txn.label}</span>
                      <span className="flex items-center gap-2 text-xs text-text-muted">{dayParts(txn.date).medium}<Badge tone={txn.status === "pending" ? "warning" : kindTone[txn.kind]} >{txn.status === "pending" ? "Pending" : kindName[txn.kind]}</Badge></span>
                    </span>
                    <span className={cn("text-sm font-semibold", txn.amountKobo < 0 ? "text-text" : "text-success-700")}>{signed(txn.amountKobo)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {sample && <p className="text-center text-xs text-text-muted">Sample wallet. No real money moves in the preview.</p>}
      </Body>
      {open && <Receipt txn={open} sample={sample} onClose={() => setOpen(null)} />}
    </Screen>
  );
}

function DemoWallet({ receipt }: { receipt: string | null }) {
  const { wallet: txns, topUp } = useStore();
  const balance = txns.filter((item) => item.status === "completed").reduce((sum, item) => sum + item.amountKobo, 0);
  const pending = txns.filter((item) => item.status === "pending").reduce((sum, item) => sum + item.amountKobo, 0);
  return <WalletView txns={txns} balance={balance} pending={pending} frozen={false} sample receipt={receipt} onTopUp={async (amount) => topUp(amount)} />;
}

type LiveState = { status: "loading" } | { status: "error" } | { status: "ready"; txns: WalletTxn[]; balance: number; frozen: boolean };

/** Every page of the patient's wallet history (up to 500 entries) with the current balance. */
async function loadWallet(): Promise<LiveState> {
  const entries: WalletEntry[] = [];
  let balance = 0;
  let frozen = false;
  for (let offset = 0; offset < 500; offset += 50) {
    const page = await wallet.history(offset);
    balance = page.balanceMinor;
    frozen = page.frozen;
    entries.push(...page.items);
    if (page.items.length < 50) break;
  }
  const txns = entries.map(fromEntry).sort((a, b) => b.date.localeCompare(a.date));
  return { status: "ready", txns, balance, frozen };
}

function LiveWallet({ receipt }: { receipt: string | null }) {
  const { session } = useSession();
  const signedIn = session.status === "authenticated";
  const [state, setState] = useState<LiveState>({ status: "loading" });
  const [topUpError, setTopUpError] = useState<string>();

  const refresh = useCallback(() => {
    loadWallet().then(setState, () => setState({ status: "error" }));
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    loadWallet().then(
      (next) => !cancelled && setState(next),
      () => !cancelled && setState({ status: "error" }),
    );
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  async function topUp(amountKobo: number) {
    setTopUpError(undefined);
    try {
      const topup = await wallet.topup({ requestKey: crypto.randomUUID(), amountMinor: amountKobo });
      if (!topup.checkout_url) throw new Error("No payment page");
      // Credit happens only after the server verifies the payment with Paystack.
      window.location.assign(topup.checkout_url);
      await new Promise(() => undefined);
    } catch (error) {
      setTopUpError(walletErrorMessage(error));
    }
  }

  if (state.status === "loading") {
    return (
      <Screen wide>
        <ScreenHeader title="Wallet" backHref="/settings" />
        <Body><div className="flex justify-center py-16"><Spinner label="Loading your wallet" /></div></Body>
      </Screen>
    );
  }
  if (state.status === "error") {
    return (
      <Screen wide>
        <ScreenHeader title="Wallet" backHref="/settings" />
        <Body>
          <Alert tone="danger" title="Couldn't load your wallet">
            Check your connection.{" "}
            <button type="button" onClick={refresh} className="font-semibold underline">Try again</button>
          </Alert>
        </Body>
      </Screen>
    );
  }
  return (
    <WalletView
      txns={state.txns}
      balance={state.balance}
      pending={0}
      frozen={state.frozen}
      sample={false}
      receipt={receipt}
      onTopUp={topUp}
      onRefresh={refresh}
      topUpError={topUpError}
    />
  );
}

export function WalletScreen({ receipt }: { receipt: string | null }) {
  return env.demoMode ? <DemoWallet receipt={receipt} /> : <LiveWallet receipt={receipt} />;
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { walletApi, type WalletEntry } from "@health-aid/types";
import { Alert, cn, formatNaira, Spinner } from "@health-aid/ui";
import { ArrowUpRight, ChevronLeft, DownloadIcon, PlusIcon, RefreshIcon, SparklesIcon, WalletIcon, XIcon } from "@/components/app/icons";
import { secondaryButton } from "@/components/app/kit";
import { useSession } from "@/features/auth";
import { dayParts, moneyLabel } from "@/features/providers/format";
import { apiClient } from "@/lib/api";
import { walletErrorMessage } from "./wallet-errors";

type Filter = "all" | "refund" | "payment" | "topup";
interface WalletTxn { id: string; date: string; label: string; amountKobo: number; kind: "topup" | "payment" | "refund" | "credit"; status: "completed" | "pending" }
const kindName = { topup: "Top-up", payment: "Payment", refund: "Refund", credit: "Credit" } as const;
const amounts = [500000, 1000000, 2000000, 5000000];
const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "payment", label: "Payments" },
  { value: "refund", label: "Refunds" },
  { value: "topup", label: "Top-ups" },
];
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

function Receipt({ txn, onClose }: { txn: WalletTxn; onClose: () => void }) {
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
          Payment confirmation, not a tax invoice. PDF receipts are coming soon.
        </p>
        <button type="button" disabled className={`${secondaryButton} mt-4 w-full opacity-60`}><DownloadIcon className="size-4" />Download PDF</button>
      </div>
    </div>
  );
}

interface WalletViewProps {
  txns: WalletTxn[];
  balance: number;
  frozen: boolean;
  receipt: string | null;
  onTopUp: (amountKobo: number) => Promise<void>;
  onRefresh?: () => void;
  topUpError?: string;
}

/** Naira and kobo split, so the kobo can be drawn smaller: "₦23,590" + ".73". */
function splitMoney(kobo: number) {
  const [whole, fraction = "00"] = formatNaira(Math.max(kobo, 0)).split(".");
  return { whole: whole ?? "", fraction };
}

/** One palette colour per kind of money, used on its button, filter, icon tile and amount. */
const kindColour: Record<WalletTxn["kind"], { tile: string; text: string }> = {
  topup: { tile: "bg-accent-400", text: "text-accent-300" },
  payment: { tile: "bg-peach-200", text: "text-peach-200" },
  refund: { tile: "bg-olive-200", text: "text-olive-200" },
  credit: { tile: "bg-cream", text: "text-cream" },
};
const filterColour: Record<Filter, string> = {
  all: "bg-white text-brand-950",
  topup: "bg-accent-400 text-brand-950",
  payment: "bg-peach-200 text-brand-950",
  refund: "bg-olive-200 text-brand-950",
};

/** Arrow for each kind of entry: money in points down-left, money out points up-right. */
function EntryIcon({ kind }: { kind: WalletTxn["kind"] }) {
  if (kind === "credit") return <SparklesIcon className="size-5 text-brand-950" />;
  return <ArrowUpRight className={cn("size-5 text-brand-950", kind !== "payment" && "rotate-180")} />;
}

function ActionButton({ label, tile, onClick, active, disabled, children }: { label: string; tile: string; onClick?: () => void; active?: boolean; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={active} className="group flex flex-col items-center gap-2 disabled:opacity-50">
      <span
        className={cn(
          "grid size-14 place-items-center rounded-2xl text-brand-950 transition-transform group-hover:-translate-y-0.5 group-disabled:group-hover:translate-y-0",
          tile,
          active && "ring-4 ring-white/70",
        )}
      >
        {children}
      </span>
      <span className="text-xs font-semibold text-white">{label}</span>
    </button>
  );
}

export function WalletView({ txns, balance, frozen, receipt, onTopUp, onRefresh, topUpError }: WalletViewProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [topping, setTopping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [amount, setAmount] = useState(String(amounts[1]));
  const [open, setOpen] = useState<WalletTxn | null>(null);
  const credits = txns.filter((item) => item.kind === "credit").reduce((sum, item) => sum + item.amountKobo, 0);
  const visible = txns.filter((item) => filter === "all" || item.kind === filter);
  const money = splitMoney(balance);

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
    <div className="relative isolate min-h-dvh overflow-hidden bg-brand-950 pb-6 text-white lg:min-h-full lg:pb-12">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 -z-10 size-72 rounded-full bg-peach-200/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -left-28 top-64 -z-10 size-72 rounded-full bg-olive-200/20 blur-3xl" />
      <div className="mx-auto w-full max-w-3xl px-4 pt-4 lg:px-10 lg:pt-10">
        <header className="flex items-center justify-between gap-3">
          <Link href="/settings" aria-label="Back to profile" className="grid size-11 place-items-center rounded-2xl bg-white/10 transition-colors hover:bg-white/15">
            <ChevronLeft className="size-5" />
          </Link>
          <h1 className="text-2xl font-medium">Wallet</h1>
          {onRefresh ? (
            <button type="button" aria-label="Refresh" onClick={onRefresh} className="grid size-11 place-items-center rounded-2xl bg-white/10 transition-colors hover:bg-white/15">
              <RefreshIcon className="size-5" />
            </button>
          ) : (
            <span className="size-11" />
          )}
        </header>

        {/* Balance card */}
        <section aria-label="Balance" className="mt-5 rounded-[30px] bg-gradient-to-br from-peach-200 via-olive-200 to-accent-400 p-5 text-brand-950 shadow-[0_24px_48px_-24px_rgba(245,216,186,0.55)] sm:p-6">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-medium"><WalletIcon className="size-4" />Health Aid wallet</p>
            <button type="button" onClick={() => setHidden((value) => !value)} aria-pressed={hidden} className="rounded-full bg-brand-950/10 px-3 py-1 text-xs font-semibold hover:bg-brand-950/15">
              {hidden ? "Show" : "Hide"}
            </button>
          </div>
          <p className="mt-4 text-[13px] font-medium text-brand-950/70">Available balance</p>
          <p className="mt-1 flex items-baseline text-[44px] font-bold leading-none tracking-tight sm:text-6xl">
            {hidden ? (
              <span aria-label="Balance hidden">₦ ••••••</span>
            ) : (
              <>
                {money.whole}
                <span className="text-2xl font-semibold text-brand-950/60 sm:text-3xl">.{money.fraction}</span>
              </>
            )}
          </p>
          {credits > 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-950 px-3 py-1 text-xs font-semibold text-peach-200">
              <SparklesIcon className="size-3.5" />Includes {moneyLabel(credits)} promotional credit
            </p>
          )}

          <div className="mt-6 grid grid-cols-4 gap-2 rounded-3xl bg-brand-950 p-3 shadow-inner">
            <ActionButton label="Top up" tile="bg-accent-400" onClick={() => setTopping((value) => !value)} active={topping} disabled={frozen}>
              <PlusIcon className="size-6" />
            </ActionButton>
            <ActionButton label="Payments" tile="bg-peach-200" onClick={() => setFilter(filter === "payment" ? "all" : "payment")} active={filter === "payment"}>
              <ArrowUpRight className="size-6" />
            </ActionButton>
            <ActionButton label="Refunds" tile="bg-olive-200" onClick={() => setFilter(filter === "refund" ? "all" : "refund")} active={filter === "refund"}>
              <ArrowUpRight className="size-6 rotate-180" />
            </ActionButton>
            <ActionButton label="Statement" tile="bg-cream" disabled>
              <DownloadIcon className="size-6" />
            </ActionButton>
          </div>
        </section>

        <div className="mt-5 space-y-4">
          {receipt && <Alert tone="info" title={`Receipt for ${receipt}`}>Order receipts appear in your transactions below.</Alert>}
          {frozen && (
            <div role="status" className="rounded-3xl bg-peach-200 p-4 text-sm text-brand-950">
              <p className="font-semibold">Wallet on hold</p>
              <p className="mt-1">Your wallet is paused while our team checks a payment. Your balance is safe. Contact support if you need help.</p>
            </div>
          )}

          {topping && (
            <section aria-labelledby="topup-title" className="rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10">
              <h2 id="topup-title" className="flex items-center gap-2.5 text-xl font-medium">
                <span className="grid size-9 place-items-center rounded-xl bg-accent-400 text-brand-950"><PlusIcon className="size-5" /></span>
                Top up your wallet
              </h2>
              <div role="radiogroup" aria-label="Amount" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {amounts.map((value) => {
                  const selected = String(value) === amount;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setAmount(String(value))}
                      className={cn(
                        "rounded-2xl px-3 py-3 text-sm font-semibold tabular-nums transition-colors",
                        selected ? "bg-peach-200 text-brand-950" : "bg-white/10 text-white hover:bg-white/15",
                      )}
                    >
                      {moneyLabel(value)}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-white/70">
                You&apos;ll pay on a secure payment page, then come back here. Your balance updates once the payment is confirmed, usually within a couple of minutes.
              </p>
              {topUpError && <div className="mt-3"><Alert tone="danger">{topUpError}</Alert></div>}
              <button type="button" disabled={busy} onClick={() => void topUp()} className="mt-4 w-full rounded-full bg-accent-400 py-3.5 text-sm font-semibold text-brand-950 transition-colors hover:bg-accent-300 disabled:opacity-50">
                {busy ? "Starting…" : `Top up ${moneyLabel(Number(amount))}`}
              </button>
            </section>
          )}

          <section aria-labelledby="txns-title" className="pt-2">
            <div className="flex items-center justify-between gap-3">
              <h2 id="txns-title" className="text-2xl font-medium">Transactions</h2>
            </div>
            <div role="radiogroup" aria-label="Filter" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {filters.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={cn(
                    "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                    filter === item.value ? filterColour[item.value] : "bg-white/10 text-white/80 hover:bg-white/15",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {visible.length === 0 ? (
              <p className="mt-4 rounded-3xl bg-white/[0.06] px-6 py-10 text-center text-sm text-white/70">No transactions yet. Top-ups, payments and refunds will appear here.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {visible.map((txn) => (
                  <li key={txn.id}>
                    <button type="button" onClick={() => setOpen(txn)} className="flex w-full items-center gap-3 rounded-2xl bg-white/[0.06] p-3 text-left ring-1 ring-white/5 transition-colors hover:bg-white/10">
                      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", kindColour[txn.kind].tile)}>
                        <EntryIcon kind={txn.kind} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{txn.label}</span>
                        <span className="block truncate text-xs text-white/60">
                          {dayParts(txn.date).medium} · {txn.status === "pending" ? "Pending" : kindName[txn.kind]}
                        </span>
                      </span>
                      <span className={cn("shrink-0 text-sm font-semibold tabular-nums", kindColour[txn.kind].text)}>
                        {hidden ? "••••" : signed(txn.amountKobo)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
      {open && <Receipt txn={open} onClose={() => setOpen(null)} />}
    </div>
  );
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
      // Credit happens only after the server verifies the payment with the payment provider.
      window.location.assign(topup.checkout_url);
      await new Promise(() => undefined);
    } catch (error) {
      setTopUpError(walletErrorMessage(error));
    }
  }

  if (state.status === "loading") {
    return (
      <div className="grid min-h-dvh place-items-center bg-brand-950 text-white lg:min-h-full">
        <Spinner label="Loading your wallet" />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="min-h-dvh bg-brand-950 px-4 pt-6 text-white lg:min-h-full lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-3xl">
          <Alert tone="danger" title="Couldn't load your wallet">
            Check your connection.{" "}
            <button type="button" onClick={refresh} className="font-semibold underline">Try again</button>
          </Alert>
        </div>
      </div>
    );
  }
  return (
    <WalletView
      txns={state.txns}
      balance={state.balance}
      frozen={state.frozen}
      receipt={receipt}
      onTopUp={topUp}
      onRefresh={refresh}
      topUpError={topUpError}
    />
  );
}

export function WalletScreen({ receipt }: { receipt: string | null }) {
  return <LiveWallet receipt={receipt} />;
}

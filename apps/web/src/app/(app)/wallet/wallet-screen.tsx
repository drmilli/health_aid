"use client";

import { useState } from "react";
import { Alert, cn } from "@health-aid/ui";
import { DownloadIcon, FileIcon, PlusIcon, RefreshIcon, WalletIcon, XIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Panel, Screen, Segmented, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useStore, type WalletTxn } from "@/features/commerce/store-provider";
import { dayParts, moneyLabel } from "@/features/providers/format";

type Filter = "all" | "refund" | "payment" | "topup";
const kindTone = { topup: "brand", payment: "muted", refund: "success", credit: "violet" } as const;
const amounts = [500000, 1000000, 2000000, 5000000];

function signed(kobo: number) {
  return `${kobo < 0 ? "−" : "+"}${moneyLabel(Math.abs(kobo))}`;
}

function Receipt({ txn, onClose }: { txn: WalletTxn; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Receipt" className="fixed inset-0 z-50 grid place-items-end bg-black/40 p-0 sm:place-items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-surface p-6 sm:rounded-3xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between"><p className="font-semibold text-brand-900">Receipt</p><button type="button" aria-label="Close" onClick={onClose} className="grid size-8 place-items-center rounded-full hover:bg-surface-muted"><XIcon className="size-4" /></button></div>
        <p className="mt-6 text-center text-3xl font-semibold text-brand-900">{moneyLabel(Math.abs(txn.amountKobo))}</p>
        <p className="text-center text-sm text-text-muted">{txn.label}</p>
        <dl className="mt-6 space-y-2 border-t border-dashed border-border pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-text-muted">Reference</dt><dd className="font-mono">{txn.id.toUpperCase()}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Date</dt><dd>{dayParts(txn.date).long}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Type</dt><dd className="capitalize">{txn.kind}</dd></div>
          <div className="flex justify-between"><dt className="text-text-muted">Status</dt><dd className="capitalize">{txn.status}</dd></div>
        </dl>
        <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-xs text-amber-800">Sample receipt. Real receipts and invoices are issued by the payments module.</p>
        <button type="button" disabled className={`${secondaryButton} mt-4 w-full opacity-60`}><DownloadIcon className="size-4" />Download PDF</button>
      </div>
    </div>
  );
}

export function WalletScreen({ receipt }: { receipt: string | null }) {
  const { wallet, topUp } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [topping, setTopping] = useState(false);
  const [amount, setAmount] = useState(String(amounts[1]));
  const [open, setOpen] = useState<WalletTxn | null>(null);
  const balance = wallet.filter((item) => item.status === "completed").reduce((sum, item) => sum + item.amountKobo, 0);
  const pending = wallet.filter((item) => item.status === "pending").reduce((sum, item) => sum + item.amountKobo, 0);
  const credits = wallet.filter((item) => item.kind === "credit").reduce((sum, item) => sum + item.amountKobo, 0);
  const visible = wallet.filter((item) => filter === "all" || item.kind === filter);

  return (
    <Screen wide>
      <ScreenHeader title="Wallet" backHref="/settings" />
      <Body>
        {receipt && <Alert tone="info" title={`Receipt for ${receipt}`}>Order receipts appear in your transactions below.</Alert>}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 p-6 text-white">
            <p className="flex items-center gap-2 text-sm text-white/80"><WalletIcon className="size-4" />Health Aid wallet</p>
            <p className="mt-3 text-4xl font-semibold">{moneyLabel(Math.max(balance, 0))}</p>
            <p className="mt-1 text-sm text-white/70">Available balance{pending ? ` · ${moneyLabel(pending)} refund pending` : ""}</p>
            <div className="relative mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={() => setTopping((value) => !value)} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-800"><PlusIcon className="size-4" />Top up</button>
              <button type="button" disabled className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-2.5 text-sm font-semibold opacity-70"><DownloadIcon className="size-4" />Statement</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Panel><p className="text-xs text-text-muted">Promotional credits</p><p className="mt-1 text-xl font-semibold text-violet-700">{moneyLabel(credits)}</p><p className="mt-1 text-[11px] text-text-muted">Used automatically at checkout</p></Panel>
            <Panel><p className="text-xs text-text-muted">Refunds pending</p><p className="mt-1 text-xl font-semibold text-success-700">{moneyLabel(pending)}</p><p className="mt-1 text-[11px] text-text-muted">Per partner refund policy</p></Panel>
          </div>
        </div>

        {topping && (
          <Panel title="Top up your wallet">
            <ChoiceChips name="amount" value={amount} onChange={setAmount} options={amounts.map((value) => ({ value: String(value), label: moneyLabel(value) }))} />
            <p className="mt-3 text-xs text-text-muted">Pay by card, bank transfer or mobile money. Wallet top-ups may need identity verification.</p>
            <button type="button" onClick={() => { topUp(Number(amount)); setTopping(false); }} className={`${smallPrimary} mt-4`}>Top up {moneyLabel(Number(amount))} (preview)</button>
          </Panel>
        )}

        <Panel title="Transactions" action={<RefreshIcon className="size-4 text-text-muted" />}>
          <Segmented label="Filter" items={[{ value: "all", label: "All" }, { value: "payment", label: "Payments" }, { value: "refund", label: "Refunds" }, { value: "topup", label: "Top-ups" }]} value={filter} onChange={setFilter} className="mb-3" />
          <ul className="divide-y divide-border">
            {visible.map((txn) => (
              <li key={txn.id}>
                <button type="button" onClick={() => setOpen(txn)} className="flex w-full items-center gap-3 py-3 text-left">
                  <span className="grid size-10 place-items-center rounded-2xl bg-surface-muted text-brand-600"><FileIcon className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{txn.label}</span>
                    <span className="flex items-center gap-2 text-xs text-text-muted">{dayParts(txn.date).medium}<Badge tone={txn.status === "pending" ? "warning" : kindTone[txn.kind]} className="capitalize">{txn.status === "pending" ? "Pending" : txn.kind}</Badge></span>
                  </span>
                  <span className={cn("text-sm font-semibold", txn.amountKobo < 0 ? "text-text" : "text-success-700")}>{signed(txn.amountKobo)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <p className="text-center text-xs text-text-muted">Sample wallet. No real money moves in the preview.</p>
      </Body>
      {open && <Receipt txn={open} onClose={() => setOpen(null)} />}
    </Screen>
  );
}

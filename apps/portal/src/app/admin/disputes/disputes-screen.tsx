"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { DisputeCase, FinancePaymentSummary, FlaggedPayment, RefundCase } from "@health-aid/types";
import { Alert, Button, cn, EmptyState, PageHeader, Spinner, TextField, formatDate, formatDateTime, formatNaira } from "@health-aid/ui";
import { adminError, caseHint, chip } from "@/features/admin/admin";
import { useStaffSession } from "@/features/auth/staff-session";
import { api } from "@/lib/api";

type Tab = "refunds" | "disputes" | "flagged";
const tabs: { id: Tab; title: string }[] = [
  { id: "refunds", title: "Refunds" },
  { id: "disputes", title: "Card disputes" },
  { id: "flagged", title: "Flagged payments" },
];
const purposeLabel: Record<FinancePaymentSummary["purpose"], string> = { booking: "Appointment", pharmacy: "Pharmacy order", equipment: "Equipment order" };
const providerLabel: Record<FinancePaymentSummary["provider"], string> = { paystack: "Paystack", whop: "Whop", wallet: "Health Aid wallet" };
const refundLabel: Record<RefundCase["status"], string> = {
  requested: "Waiting for a decision",
  approved: "Approved, not sent yet",
  processing: "Sent, waiting for Paystack",
  completed: "Refunded",
  rejected: "Rejected",
  failed: "Paystack refused it",
};
const refundTone: Record<RefundCase["status"], string> = {
  requested: "bg-warning-50 text-warning-700",
  approved: "bg-info-50 text-info-700",
  processing: "bg-info-50 text-info-700",
  completed: "bg-success-50 text-success-700",
  rejected: "bg-surface-muted text-text-muted",
  failed: "bg-danger-50 text-danger-600",
};
const disputeLabel: Record<DisputeCase["status"], string> = { open: "Open", won: "Won", lost: "Lost" };
const disputeTone: Record<DisputeCase["status"], string> = { open: "bg-warning-50 text-warning-700", won: "bg-success-50 text-success-700", lost: "bg-danger-50 text-danger-600" };
const payoutLabel: Record<string, string> = { held: "Payout held", approved: "Payout approved", paid: "Payout already paid", blocked: "Payout blocked" };
const eventLabel: Record<string, string> = {
  "charge.success": "Payment succeeded",
  "payment.succeeded": "Payment succeeded",
  "charge.dispute.create": "Dispute opened",
  "dispute.created": "Dispute opened",
  "refund.processed": "Refund processed",
  "refund.created": "Refund created",
};
const financeError = (caught: unknown) =>
  adminError(caught) === "This record changed in the meantime. It has been reloaded; please check and try again."
    ? "This can't be done now. It may have changed in the meantime, the payout may already be paid, or a card dispute is open. The list has been reloaded."
    : adminError(caught);

function daysLeft(iso: string, now: number) {
  const days = Math.ceil((new Date(iso).getTime() - now) / 86_400_000);
  return days < 0 ? "Deadline passed" : days === 0 ? "Due today" : `${days} day${days === 1 ? "" : "s"} left`;
}

function Summary({ item, extra }: { item: FinancePaymentSummary; extra?: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="font-semibold tabular-nums text-text">{formatNaira(item.amountMinor)} <span className="font-normal text-text-muted">· {purposeLabel[item.purpose]}</span></p>
      <p className="truncate text-sm text-text-muted">
        {item.organizationName} · {providerLabel[item.provider]}{item.paidAt && ` · paid ${formatDate(item.paidAt)}`}
        {item.settlementStatus && ` · ${payoutLabel[item.settlementStatus]}`}
      </p>
      {extra}
    </div>
  );
}

/** Refund requests, card disputes (chargebacks) and payments the system flagged for a person to check. */
export function DisputesScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const tab: Tab = (["disputes", "flagged"] as const).find((value) => value === params.get("tab")) ?? "refunds";
  const { session } = useStaffSession();
  const me = session.status === "authenticated" ? session.me.userId : null;
  const [refunds, setRefunds] = useState<RefundCase[] | null>(null);
  const [disputes, setDisputes] = useState<DisputeCase[] | null>(null);
  const [flagged, setFlagged] = useState<FlaggedPayment[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [external, setExternal] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const reload = () =>
    Promise.all([api.finance.refunds(), api.finance.disputes(), api.finance.flagged()]).then(
      ([r, d, f]) => { setRefunds(r.items); setDisputes(d.items); setFlagged(f.items); setNow(Date.now()); },
      (caught) => setError(adminError(caught)),
    );
  useEffect(() => {
    let live = true;
    Promise.all([api.finance.refunds(), api.finance.disputes(), api.finance.flagged()]).then(
      ([r, d, f]) => { if (live) { setRefunds(r.items); setDisputes(d.items); setFlagged(f.items); } },
      (caught) => { if (live) setError(adminError(caught)); },
    );
    return () => { live = false; };
  }, []);

  async function act(key: string, work: () => Promise<unknown>, done: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await work();
      setNotice(done);
      setOpen(null);
      setReference("");
      setExternal("");
    } catch (caught) {
      setError(financeError(caught));
    } finally {
      setBusy(null);
      await reload();
    }
  }

  const toggle = (id: string) => { setOpen(open === id ? null : id); setReference(""); setExternal(""); setNotice(null); };
  const select = (next: Tab) => { setOpen(null); router.replace(next === "refunds" ? "/admin/disputes" : `/admin/disputes?tab=${next}`); };
  const counts: Record<Tab, number> = {
    refunds: refunds?.filter((item) => ["requested", "approved", "processing", "failed"].includes(item.status)).length ?? 0,
    disputes: disputes?.filter((item) => item.status === "open").length ?? 0,
    flagged: flagged?.length ?? 0,
  };
  const loading = !refunds || !disputes || !flagged;
  const caseField = <TextField label="Case reference" hint={caseHint} value={reference} maxLength={200} onChange={(event) => setReference(event.target.value)} />;
  const hasCase = reference.trim().length >= 3;

  function refundActions(item: RefundCase) {
    const approver = item.reviewedBy === me;
    if (item.status === "requested")
      return (
        <div className="space-y-3">
          <p className="text-sm text-text-muted">Check the patient&apos;s request against the cancellation policy and the order&apos;s status. After approval, a different administrator sends the money.</p>
          {caseField}
          <div className="flex flex-wrap gap-2">
            <Button loading={busy === `approve-${item.id}`} disabled={!hasCase || busy !== null} onClick={() => void act(`approve-${item.id}`, () => api.finance.reviewRefund(item.id, { status: "approved", evidenceReference: reference.trim(), externalReference: "not-yet" }), "Refund approved. Another administrator can now send it.")}>Approve</Button>
            <Button variant="secondary" loading={busy === `reject-${item.id}`} disabled={!hasCase || busy !== null} onClick={() => void act(`reject-${item.id}`, () => api.finance.reviewRefund(item.id, { status: "rejected", evidenceReference: reference.trim(), externalReference: "not-yet" }), "Refund rejected. The partner's payout is released again if nothing else holds it.", "Reject this refund?")}>Reject</Button>
          </div>
        </div>
      );
    if (item.status === "approved" || item.status === "failed") {
      if (approver) return <p className="text-sm text-text-muted">You approved this refund, so another administrator must send it.</p>;
      if (item.provider === "paystack")
        return (
          <div className="space-y-3">
            {item.status === "failed" && <Alert tone="warning">Paystack refused the last attempt. Check the transaction in the Paystack dashboard before trying again.</Alert>}
            <p className="text-sm text-text">Sends {formatNaira(item.amountMinor)} back to the patient&apos;s card or account through Paystack. Paystack&apos;s fee for the original payment isn&apos;t returned to Health Aid.</p>
            <Button loading={busy === `send-${item.id}`} disabled={busy !== null} onClick={() => void act(`send-${item.id}`, () => api.finance.sendRefund(item.id, item.version), "Sent to Paystack. It usually takes a few days to reach the patient; use Check status to update it.", `Send ${formatNaira(item.amountMinor)} back to the patient through Paystack?`)}>Send refund through Paystack</Button>
          </div>
        );
      if (item.provider === "wallet") return <p className="text-sm text-text-muted">Approved. The patient moves this back into their Health Aid wallet from the app.</p>;
      return (
        <div className="space-y-3">
          <p className="text-sm text-text-muted">Refund it in the {providerLabel[item.provider]} dashboard, then record it here.</p>
          <TextField label={`${providerLabel[item.provider]} refund ID`} value={external} maxLength={150} onChange={(event) => setExternal(event.target.value)} />
          <Button loading={busy === `done-${item.id}`} disabled={external.trim().length < 3 || busy !== null} onClick={() => void act(`done-${item.id}`, () => api.finance.reviewRefund(item.id, { status: "completed", evidenceReference: "recorded-in-portal", externalReference: external.trim() }), "Recorded as refunded.")}>Mark as refunded</Button>
        </div>
      );
    }
    if (item.status === "processing")
      return (
        <div className="space-y-3">
          <p className="text-sm text-text-muted">Paystack is processing this refund{item.providerRefundId ? ` (refund ${item.providerRefundId})` : ""}. It updates by itself when Paystack tells us it has gone through.</p>
          <Button variant="secondary" loading={busy === `check-${item.id}`} disabled={busy !== null || !item.providerRefundId} onClick={() => void act(`check-${item.id}`, () => api.finance.checkRefund(item.id), "Status updated.")}>Check status</Button>
        </div>
      );
    return (
      <p className="text-sm text-text-muted">
        {item.status === "completed" ? `Refunded${item.externalReference ? ` (${item.externalReference})` : ""}.` : "Rejected."} Case {item.evidenceReference ?? "–"}. Last change {formatDateTime(item.updatedAt)}.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Disputes & refunds" description="Refund requests from patients, card disputes raised with their banks, and payments that need a person to check. While any of these is open, the partner's payout for that payment is blocked." />
      <div role="tablist" className="inline-flex flex-wrap rounded-xl bg-surface p-1 ring-1 ring-border">
        {tabs.map(({ id, title }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => select(id)} className={cn("rounded-lg px-4 py-2 text-sm font-medium", tab === id ? "bg-brand-50 text-brand-800" : "text-text-muted hover:text-text")}>
            {title}{counts[id] > 0 && <span className="ml-1.5 rounded-full bg-warning-50 px-1.5 py-0.5 text-xs text-warning-700">{counts[id]}</span>}
          </button>
        ))}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {loading && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading" /></div>
      ) : tab === "refunds" && refunds ? (
        refunds.length === 0 ? <EmptyState title="No refund requests" description="Patients' refund requests appear here." /> : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {refunds.map((item) => (
              <li key={item.id} className="p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <Summary item={item} extra={<p className="text-xs text-text-muted">Requested {formatDateTime(item.createdAt)}</p>} />
                  <span className={cn(chip, refundTone[item.status])}>{refundLabel[item.status]}</span>
                  <Button size="sm" variant="secondary" onClick={() => toggle(item.id)}>{open === item.id ? "Close" : ["requested", "approved", "failed", "processing"].includes(item.status) ? "Handle" : "Details"}</Button>
                </div>
                {open === item.id && <div className="mt-4 max-w-xl">{refundActions(item)}</div>}
              </li>
            ))}
          </ul>
        )
      ) : tab === "disputes" && disputes ? (
        disputes.length === 0 ? <EmptyState title="No card disputes" description="When a patient's bank disputes a payment, Paystack tells us and it appears here." /> : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {disputes.map((item) => (
              <li key={item.id} className="p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <Summary
                    item={item}
                    extra={<p className="text-xs text-text-muted">{item.category ? `Reason: ${item.category} · ` : ""}{item.status === "open" && item.dueAt ? `Respond by ${formatDateTime(item.dueAt)} (${daysLeft(item.dueAt, now)})` : item.resolvedAt ? `Resolved ${formatDateTime(item.resolvedAt)}` : `Opened ${formatDateTime(item.createdAt)}`}</p>}
                  />
                  <span className={cn(chip, disputeTone[item.status])}>{disputeLabel[item.status]}</span>
                  {item.status === "open" && <Button size="sm" variant="secondary" onClick={() => toggle(item.id)}>{open === item.id ? "Close" : "Record outcome"}</Button>}
                </div>
                {open === item.id && item.status === "open" && (
                  <div className="mt-4 max-w-xl space-y-3">
                    <Alert tone="info">Answer the dispute in the {providerLabel[item.provider]} dashboard{item.dueAt ? ` before ${formatDateTime(item.dueAt)}` : ""}, with proof the service was given (for example, that the visit took place). Record the bank&apos;s decision here once you have it.</Alert>
                    {caseField}
                    <div className="flex flex-wrap gap-2">
                      <Button loading={busy === `won-${item.id}`} disabled={!hasCase || busy !== null} onClick={() => void act(`won-${item.id}`, () => api.finance.resolveDispute(item.id, { version: item.version, outcome: "won", evidenceReference: reference.trim() }), "Recorded as won. The payment counts as paid again.")}>The bank sided with us</Button>
                      <Button variant="danger" loading={busy === `lost-${item.id}`} disabled={!hasCase || busy !== null} onClick={() => void act(`lost-${item.id}`, () => api.finance.resolveDispute(item.id, { version: item.version, outcome: "lost", evidenceReference: reference.trim() }), "Recorded as lost. The partner's payout stays blocked.", "Record this dispute as lost? The partner's payout for it stays blocked.")}>The patient got the money back</Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )
      ) : tab === "flagged" && flagged ? (
        flagged.length === 0 ? <EmptyState title="Nothing flagged" description="Payments whose amount, currency or status didn't match what we expected appear here." /> : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {flagged.map((item) => (
              <li key={item.paymentId} className="flex flex-wrap items-center gap-4 p-4">
                <Summary item={item} extra={<p className="text-xs text-text-muted">What the provider told us: {item.events.map((event) => eventLabel[event] ?? event).join(", ") || "nothing yet"}</p>} />
                <Button size="sm" variant="secondary" loading={busy === `re-${item.paymentId}`} disabled={busy !== null} onClick={() => void act(`re-${item.paymentId}`, () => api.finance.reconcile(item.paymentId), "Asked the provider again. The result arrives in a minute or two.")}>Ask the provider again</Button>
              </li>
            ))}
          </ul>
        )
      ) : null}
      <p className="text-xs text-text-muted">Amounts are shown in naira. Patient names and health details aren&apos;t shown here; look up the payment in the provider&apos;s dashboard if you need them.</p>
    </div>
  );
}

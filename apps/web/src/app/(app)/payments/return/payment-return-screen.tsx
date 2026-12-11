"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { isApiError, paymentsApi, walletApi, type Payment, type WalletTopup } from "@health-aid/types";
import { Alert, Spinner } from "@health-aid/ui";
import { Body, Screen, primaryButton, secondaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { useBookings } from "@/features/bookings/bookings-provider";
import { readPending } from "@/features/labs/labs";
import { feeLabel, moneyLabel } from "@/features/providers/format";
import { apiClient } from "@/lib/api";

const payments = paymentsApi(apiClient);
const wallet = walletApi(apiClient);
const REFERENCE = /^[A-Za-z0-9_-]{1,150}$/;
const ATTEMPTS = 20;
const INTERVAL_MS = 3000;

type View =
  | { state: "checking" }
  | { state: "done"; payment: Payment }
  | { state: "topup"; topup: WalletTopup }
  | { state: "slow"; payment: Payment | null; topup?: boolean }
  | { state: "error" };

/**
 * Where the payment page sends the patient back. Arriving here proves nothing: the server confirms
 * the booking only after verifying the payment with the provider (webhook and reconciliation), so
 * this screen reads the payment status until the server reports an outcome.
 */
export function PaymentReturnScreen() {
  const params = useSearchParams();
  const raw = params.get("reference") ?? params.get("trxref") ?? "";
  const reference = REFERENCE.test(raw) ? raw : "";
  const { session } = useSession();
  const { reload } = useBookings();
  const signedIn = session.status === "authenticated";
  const [view, setView] = useState<View>(reference ? { state: "checking" } : { state: "error" });
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!reference || !signedIn) return;
    let cancelled = false;
    let timer: number | undefined;
    let last: Payment | null = null;
    // Booking payments and wallet top-ups share this return page; the reference tells them apart.
    let kind: "payment" | "topup" | null = null;
    let topup: WalletTopup | null = null;
    const readTopup = async () => {
      try {
        // Asks the server to verify the top-up with the payment provider now; it refuses until the payment clears.
        return await wallet.reconcile(reference);
      } catch {
        return wallet.readTopup(reference);
      }
    };
    const check = async (attempt: number) => {
      if (kind !== "topup") {
        try {
          last = await payments.read(reference);
          kind = "payment";
        } catch (error) {
          last = null;
          if (kind === null && isApiError(error) && error.code === "NOT_FOUND") kind = "topup";
        }
      }
      if (kind === "topup") {
        try {
          topup = await readTopup();
        } catch {
          topup = null;
        }
      }
      if (cancelled) return;
      if (topup && topup.status !== "pending") {
        setView({ state: "topup", topup });
        return;
      }
      if (last && last.status !== "pending") {
        setView({ state: "done", payment: last });
        void reload();
        return;
      }
      if (attempt + 1 >= ATTEMPTS) {
        setView(topup ? { state: "slow", payment: null, topup: true } : last ? { state: "slow", payment: last } : { state: "error" });
        return;
      }
      timer = window.setTimeout(() => void check(attempt + 1), INTERVAL_MS);
    };
    void check(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [reference, signedIn, reload, round]);

  function again() {
    setView({ state: "checking" });
    setRound((value) => value + 1);
  }

  return (
    <Screen>
      <ScreenHeader title="Payment" backHref="/bookings" />
      <Body>
        {view.state === "checking" ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface px-6 py-12 text-center ring-1 ring-border">
            <Spinner label="Checking your payment" />
            <div>
              <p className="font-semibold text-text">Checking your payment</p>
              <p className="mt-1 text-sm text-text-muted">This usually takes a few seconds. Please keep this page open.</p>
            </div>
          </div>
        ) : view.state === "done" ? (
          <Outcome payment={view.payment} />
        ) : view.state === "topup" ? (
          <TopupOutcome topup={view.topup} />
        ) : view.state === "slow" ? (
          <div className="space-y-4">
            <Alert tone="info" title="Still confirming your payment">
              We haven&apos;t received confirmation from the payment provider yet. If you paid, your {view.topup ? "wallet" : view.payment?.pharmacy_order_id ? "order" : "booking"} will update automatically, usually within a few minutes. You won&apos;t be charged twice.
            </Alert>
            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={again} className={primaryButton}>Check again</button>
              {view.topup ? (
                <Link href="/wallet" className={secondaryButton}>Go to wallet</Link>
              ) : view.payment?.pharmacy_order_id ? (
                <Link href={`/orders/${view.payment.pharmacy_order_id}`} className={secondaryButton}>Go to your order</Link>
              ) : (
                <Link href="/bookings" className={secondaryButton}>Go to bookings</Link>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Alert tone="danger" title="We couldn't find this payment">
              If you were charged, contact support with the time of payment and we&apos;ll sort it out.
            </Alert>
            <div className="grid gap-2 sm:grid-cols-2">
              <Link href="/bookings" className={primaryButton}>Go to bookings</Link>
              <Link href="/support" className={secondaryButton}>Contact support</Link>
            </div>
          </div>
        )}
      </Body>
    </Screen>
  );
}

function Outcome({ payment }: { payment: Payment }) {
  const amount = feeLabel(payment.amount_minor);
  if (payment.pharmacy_order_id) return <OrderOutcome payment={payment} amount={amount} />;
  if (payment.status === "paid") {
    return (
      <div className="space-y-4">
        <Alert tone="success" title="Payment received">Your booking is confirmed. We received {amount}.</Alert>
        {payment.booking_id && readPending(payment.booking_id) ? (
          <Link href="/labs" className={primaryButton}>Finish your lab order</Link>
        ) : (
          <Link href={payment.booking_id ? `/bookings?confirmed=${payment.booking_id}` : "/bookings"} className={primaryButton}>View your booking</Link>
        )}
      </div>
    );
  }
  if (payment.status === "paid_unallocated") {
    return (
      <div className="space-y-4">
        <Alert tone="warning" title="Payment received, but the time was no longer held">
          Your payment of {amount} arrived after the reserved time ran out, so the booking wasn&apos;t confirmed. Our team will review it for a refund. You can book another time now.
        </Alert>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link href="/search" className={primaryButton}>Book another time</Link>
          <Link href="/support" className={secondaryButton}>Contact support</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <Alert tone="warning" title="We're checking this payment">
        Something about this payment needs a manual check, so the booking isn&apos;t confirmed yet. Our team will review it. You won&apos;t be charged twice.
      </Alert>
      <Link href="/support" className={secondaryButton}>Contact support</Link>
    </div>
  );
}

function TopupOutcome({ topup }: { topup: WalletTopup }) {
  if (topup.status === "credited") {
    return (
      <div className="space-y-4">
        <Alert tone="success" title="Wallet topped up">We added {moneyLabel(topup.amount_minor)} to your wallet.</Alert>
        <Link href="/wallet" className={primaryButton}>Go to wallet</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <Alert tone="warning" title="We're checking this top-up">
        Something about this payment needs a manual check, so your wallet is paused for now. Your money is safe and our team will review it.
      </Alert>
      <Link href="/support" className={secondaryButton}>Contact support</Link>
    </div>
  );
}

/** Pharmacy orders are paid after a pharmacist has checked them. */
function OrderOutcome({ payment, amount }: { payment: Payment; amount: string }) {
  const orderHref = `/orders/${payment.pharmacy_order_id}`;
  if (payment.status === "paid") {
    return (
      <div className="space-y-4">
        <Alert tone="success" title="Payment received">Your order is paid. We received {amount}, and the pharmacy will now prepare it.</Alert>
        <Link href={orderHref} className={primaryButton}>Track your order</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <Alert tone="warning" title="We're checking this payment">
        {payment.status === "paid_unallocated"
          ? `Your payment of ${amount} arrived after the order could no longer be paid for. Our team will review it for a refund.`
          : "Something about this payment needs a manual check, so the order isn't marked as paid yet. Our team will review it. You won't be charged twice."}
      </Alert>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link href={orderHref} className={primaryButton}>View your order</Link>
        <Link href="/support" className={secondaryButton}>Contact support</Link>
      </div>
    </div>
  );
}

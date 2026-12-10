"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { walletApi, type CareOffering } from "@health-aid/types";
import { Alert, cn, EmptyState, Spinner } from "@health-aid/ui";
import { FlaskIcon, MapPinIcon } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, PriceRows, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { bookingErrorMessage, useBookings, WalletBalanceError, type PayMethod } from "@/features/bookings/bookings-provider";
import { allTests, attendance, createLabOrder, labErrorMessage, newPending, savePending, sharingOptions, testKind, type SharingDays } from "@/features/labs/labs";
import { serviceSlots } from "@/features/providers/api";
import { dayParts, feeLabel, moneyLabel, timeLabel } from "@/features/providers/format";
import type { DaySlots } from "@/features/providers/types";
import { apiClient } from "@/lib/api";

const wallet = walletApi(apiClient);

export function LabBookScreen({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const { addBooking } = useBookings();
  const [test, setTest] = useState<CareOffering | null | undefined>(undefined);
  const [days, setDays] = useState<DaySlots[] | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [sharing, setSharing] = useState<SharingDays>("90");
  const [pay, setPay] = useState<PayMethod>("paystack");
  const [balance, setBalance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    allTests().then(
      (tests) => { if (live) setTest(tests.find((item) => item.id === serviceId) ?? null); },
      () => { if (live) setTest(null); },
    );
    serviceSlots(serviceId).then(
      (next) => {
        if (!live) return;
        setDays(next);
        setDate(next.find((day) => day.times.length)?.date ?? null);
      },
      () => { if (live) setDays([]); },
    );
    wallet.history(0).then(
      (history) => { if (live) setBalance(history.frozen ? 0 : history.balanceMinor); },
      () => { if (live) setBalance(0); },
    );
    return () => { live = false; };
  }, [serviceId]);

  if (test === undefined || days === null) return <Screen><ScreenHeader title="Book a test" backHref="/labs" /><Body><div className="grid place-items-center py-16"><Spinner label="Loading this test" /></div></Body></Screen>;
  if (test === null)
    return (
      <Screen>
        <ScreenHeader title="Book a test" backHref="/labs" />
        <Body><EmptyState title="This test isn't available" description="It may have been removed by the lab." action={<Link href="/labs" className={primaryButton}>See all tests</Link>} /></Body>
      </Screen>
    );

  const home = test.attendance_mode === "home";
  const day = days.find((item) => item.date === date);
  const slot = day?.times.find((item) => item.time === time);
  const price = test.price_minor;
  const walletShort = pay === "wallet" && balance !== null && balance < price;
  const ready = Boolean(slot?.slotId) && (!home || (address.trim().length >= 5 && area.trim().length > 0)) && !walletShort;

  async function book() {
    if (!test || !slot?.slotId || !date || !time) return;
    setBusy(true);
    setError(null);
    const pending = newPending(sharing, home ? address : undefined, home ? area : undefined);
    try {
      const result = await addBooking(
        { providerId: "", provider: { name: test.name, specialtyLabel: testKind[test.kind] ?? "Lab test", photo: null }, date, time, format: "in_person", slotId: slot.slotId },
        price > 0 ? pay : "paystack",
      );
      if (result.checkoutUrl) {
        // Finished on the Labs screen once the payment is confirmed.
        savePending(result.booking.id, pending);
        window.location.assign(result.checkoutUrl);
        return;
      }
      try {
        const order = await createLabOrder(result.booking.id, pending);
        router.push(`/labs?ordered=${order.id}`);
      } catch (caught) {
        // The booking is confirmed; the patient can finish the order from the Labs screen.
        savePending(result.booking.id, pending);
        setError(`Your test is booked, but we couldn't finish the lab order: ${labErrorMessage(caught)} You can finish it from the Labs screen.`);
        setBusy(false);
      }
    } catch (caught) {
      setError(caught instanceof WalletBalanceError ? "Your wallet couldn't pay for this test. Check your balance, or pay by card or transfer." : bookingErrorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <Screen wide>
      <ScreenHeader title="Book a test" backHref="/labs" />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-5 pb-28 lg:pb-0">
          <div className="rounded-3xl bg-surface p-5 ring-1 ring-border">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><FlaskIcon className="size-5" /></span>
              <div>
                <h2 className="text-lg font-semibold text-brand-900">{test.name}</h2>
                <p className="text-sm text-text-muted">{[test.partner_name, test.city].filter(Boolean).join(" · ")}</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-text-muted"><MapPinIcon className="size-4" />{attendance[test.attendance_mode]}</p>
              </div>
            </div>
            {(test.preparation || test.instructions) && (
              <div className="mt-4 space-y-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-medium">Before your test</p>
                {test.preparation && <p className="whitespace-pre-wrap">{test.preparation}</p>}
                {test.instructions && <p className="whitespace-pre-wrap">{test.instructions}</p>}
              </div>
            )}
          </div>

          <Panel title="Choose a date and time">
            {days.length === 0 ? (
              <p className="text-sm text-text-muted">No times are open in the next two weeks. Please check again later.</p>
            ) : (
              <>
                <div role="radiogroup" aria-label="Choose a date" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
                  {days.map((item) => {
                    const parts = dayParts(item.date);
                    const selected = item.date === date;
                    return (
                      <button key={item.date} type="button" role="radio" aria-checked={selected} aria-label={parts.long} onClick={() => { setDate(item.date); setTime(null); }}
                        className={cn("flex w-14 shrink-0 flex-col items-center rounded-2xl border py-2.5 text-sm transition", selected ? "border-brand-900 bg-brand-900 text-white" : "border-border text-text hover:border-brand-300")}>
                        <span className="font-semibold">{parts.day}</span>
                        <span className={cn("text-xs", selected ? "text-white/80" : "text-text-muted")}>{parts.weekday}</span>
                      </button>
                    );
                  })}
                </div>
                <div role="radiogroup" aria-label="Choose a time" className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {day?.times.map((item) => (
                    <button key={item.time} type="button" role="radio" aria-checked={item.time === time} onClick={() => setTime(item.time)}
                      className={cn("rounded-full border py-2 text-sm transition", item.time === time ? "border-brand-600 bg-brand-600 font-medium text-white" : "border-brand-200 text-brand-700 hover:border-brand-400")}>
                      {timeLabel(item.time)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </Panel>

          {home && (
            <Panel title="Where should we collect your sample?">
              <div className="space-y-4">
                <Field label="Address" hint="Include landmarks to help the lab find you.">
                  <textarea value={address} maxLength={1000} onChange={(event) => setAddress(event.target.value)} rows={3} className={`${inputClass} h-auto py-3`} />
                </Field>
                <Field label="Area" hint="For example Ikeja, Yaba or Lekki.">
                  <input value={area} maxLength={100} onChange={(event) => setArea(event.target.value)} className={inputClass} />
                </Field>
              </div>
            </Panel>
          )}

          <Panel title="Who can see this test">
            <p className="mb-3 text-sm text-text-muted">The lab can see this order and add your results for:</p>
            <ChoiceChips name="sharing" value={sharing} onChange={setSharing} options={[...sharingOptions]} />
            <p className="mt-3 text-xs text-text-muted">You can stop sharing at any time from the Labs screen. Results already added stay in your record.</p>
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Summary">
            <div className="space-y-4">
              <PriceRows rows={[{ label: test.name, value: feeLabel(price) }, ...(date && time ? [{ label: "When", value: `${dayParts(date).medium}, ${timeLabel(time)}` }] : [])]} total={feeLabel(price)} />
              {price > 0 && (
                <ChoiceChips name="pay" value={pay} onChange={setPay} options={[{ value: "paystack", label: "Card, transfer or USSD" }, { value: "wallet", label: balance === null ? "Wallet" : `Wallet (${moneyLabel(balance)})` }]} />
              )}
              {walletShort && <p className="text-xs text-amber-800">Your wallet balance is too low. <Link href="/wallet" className="underline">Top up</Link> or pay another way.</p>}
              {error && <Alert tone="danger">{error}</Alert>}
            </div>
          </Panel>
          <StickyAction>
            <button type="button" disabled={!ready || busy} onClick={() => void book()} className={primaryButton}>
              {busy ? "Booking…" : price === 0 ? "Book test" : pay === "wallet" ? `Pay ${feeLabel(price)} from wallet` : `Continue to pay ${feeLabel(price)}`}
            </button>
          </StickyAction>
        </aside>
      </Body>
    </Screen>
  );
}

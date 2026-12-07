"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, cn } from "@health-aid/ui";
import { AlertIcon, CalendarIcon, CameraIcon, ClockIcon, EyeOffIcon, LockIcon, ShieldCheck } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, PriceRows, Screen, StickyAction, Toggle, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { walletApi } from "@health-aid/types";
import { bookingErrorMessage, useBookings, type PayMethod } from "@/features/bookings/bookings-provider";
import { apiClient } from "@/lib/api";
import { specialtyBySlug } from "@/features/catalog/specialties";
import { SERVICE_FEE_KOBO } from "@/features/commerce/pricing";
import { useStore } from "@/features/commerce/store-provider";
import { EMERGENCY_TEXT } from "@/features/assistant/engine";
import { dayParts, feeLabel, formatLabels, moneyLabel, timeLabel } from "@/features/providers/format";
import type { ConsultFormat, Provider } from "@/features/providers/types";
import { env } from "@/lib/env";

/** Specialties that take photos for assessment (PRD TEL-9). */
const PHOTO_SPECIALTIES = new Set(["dental", "eye-care", "ent", "dermatology"]);
/** Specialties with mental health risk screening (PRD TEL-7). */
const SCREENED_SPECIALTIES = new Set(["counselling", "psychiatry"]);

type Pay = "card" | "transfer" | "mobile_money" | "wallet";

const wallet = walletApi(apiClient);

export function CheckoutScreen({ provider, date, time, slotId }: { provider: Provider; date: string; time: string; slotId?: string }) {
  const live = !env.demoMode;
  const fee = provider.feeKobo ?? 0;
  // Live prices come from the server, which doesn't add a separate service fee.
  const serviceFee = live ? 0 : SERVICE_FEE_KOBO;
  const total = fee + serviceFee;
  const paid = total > 0;
  const router = useRouter();
  const { session } = useSession();
  const { addBooking } = useBookings();
  const { dependants } = useStore();
  const profile = session.status === "authenticated" ? session.user.profile : null;
  const selfName = profile ? `${profile.firstName} ${profile.lastName}` : "Myself";
  const specialty = specialtyBySlug(provider.specialty);
  const takesPhotos = PHOTO_SPECIALTIES.has(provider.specialty);
  const screened = SCREENED_SPECIALTIES.has(provider.specialty);

  const [format, setFormat] = useState<ConsultFormat>(provider.formats[0] ?? "video");
  const [forWho, setForWho] = useState("self");
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState("days");
  const [photos, setPhotos] = useState<File[]>([]);
  const [risk, setRisk] = useState<"" | "no" | "yes">("");
  const [shareProfile, setShareProfile] = useState(true);
  const [consent, setConsent] = useState(false);
  const [pay, setPay] = useState<Pay>("card");
  // Live: the hosted payment page (card, transfer, USSD) or the wallet balance.
  const [livePay, setLivePay] = useState<PayMethod>("paystack");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  useEffect(() => {
    if (!live || !paid) return;
    let cancelled = false;
    wallet.history(0).then(
      (history) => !cancelled && setWalletBalance(history.frozen ? 0 : history.balanceMinor),
      () => !cancelled && setWalletBalance(0),
    );
    return () => {
      cancelled = true;
    };
  }, [live, paid]);
  const walletCovers = walletBalance !== null && walletBalance >= total;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const day = dayParts(date);

  const forName = forWho === "self" ? selfName : (dependants.find((item) => item.id === forWho)?.name ?? selfName);
  const ready = reason.trim().length >= 3 && consent && (!screened || risk !== "") && !submitting && !(live && livePay === "wallet" && !walletCovers);

  async function confirm() {
    setSubmitting(true);
    setError(undefined);
    try {
      const { booking, checkoutUrl } = await addBooking({
        providerId: provider.id,
        provider: { name: provider.name, specialtyLabel: provider.specialtyLabel, photo: provider.photo },
        date,
        time,
        format,
        forName,
        reason: reason.trim(),
        slotId,
      }, livePay);
      if (checkoutUrl) {
        // The payment page returns to /payments/return; the booking is confirmed only after
        // the server verifies the payment with the provider, never because of the redirect.
        window.location.assign(checkoutUrl);
        return;
      }
      router.push(`/bookings?confirmed=${booking.id}`);
    } catch (caught) {
      setError(bookingErrorMessage(caught));
      setSubmitting(false);
    }
  }

  const label = !consent
    ? "Complete the form to continue"
    : !paid
      ? "Confirm booking · Free"
      : live && livePay === "paystack"
        ? `Continue to payment · ${feeLabel(total)}`
        : `Pay & confirm · ${feeLabel(total)}`;
  const action = (
    <button type="button" onClick={confirm} disabled={!ready} className={primaryButton}>
      {label}
    </button>
  );

  return (
    <Screen wide className="pb-36">
      <ScreenHeader title="Confirm booking" backHref={`/providers/${provider.id}`} />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-4">
          <section className="flex items-center gap-4 rounded-3xl bg-surface p-3 ring-1 ring-border">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-brand-50">
              {provider.photo && <Image src={provider.photo} alt="" fill sizes="80px" className="object-cover object-top" />}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-brand-900">{provider.name}</p>
              <p className="text-sm text-text-muted">{provider.specialtyLabel}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-text">
                <span className="inline-flex items-center gap-1"><CalendarIcon className="size-3.5 text-brand-500" />{day.medium}</span>
                <span className="inline-flex items-center gap-1"><ClockIcon className="size-3.5 text-brand-500" />{timeLabel(time)} (Lagos)</span>
              </div>
            </div>
          </section>

          {specialty?.enhancedPrivacy && (
            <p className="flex items-start gap-2 rounded-2xl bg-violet-50 px-4 py-3 text-sm text-violet-800">
              <EyeOffIcon className="mt-0.5 size-4 shrink-0" />
              Private consultation. Records are visible only to you and your clinician, and notifications won&apos;t mention the specialty.
            </p>
          )}

          <Panel title="Consultation">
            <p className="mb-2 text-sm font-medium text-text">Who is this for?</p>
            <ChoiceChips name="for" value={forWho} onChange={setForWho} options={[{ value: "self", label: `Me (${profile?.firstName ?? "you"})` }, ...dependants.filter((item) => item.canBook).map((item) => ({ value: item.id, label: `${item.name.split(" ")[0]} · ${item.relationship}` }))]} />
            <p className="mb-2 mt-5 text-sm font-medium text-text">How would you like to consult?</p>
            <ChoiceChips name="format" value={format} onChange={setFormat} options={provider.formats.map((value) => ({ value, label: formatLabels[value] }))} />
            {format === "video" && <p className="mt-2 text-xs text-text-muted">If your connection is weak, you can switch to audio during the call.</p>}
          </Panel>

          <Panel title="Before your consultation">
            <div className="space-y-4">
              <Field label="What would you like help with?" hint="Your clinician reads this before the call.">
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className={`${inputClass} h-auto py-3`} placeholder="Describe your main concern in your own words" />
              </Field>
              <div>
                <p className="mb-2 text-sm font-medium text-text">How long has this been going on?</p>
                <ChoiceChips name="duration" value={duration} onChange={setDuration} options={[{ value: "today", label: "Today" }, { value: "days", label: "A few days" }, { value: "weeks", label: "Weeks" }, { value: "months", label: "Months or longer" }]} />
              </div>

              {takesPhotos && (
                <div>
                  <p className="mb-2 text-sm font-medium text-text">Photos (optional)</p>
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-brand-200 p-4 hover:bg-brand-50/50">
                    <CameraIcon className="size-[22px] shrink-0 text-brand-700" />
                    <span className="text-sm">
                      <span className="block font-medium text-brand-900">{photos.length ? `${photos.length} photo${photos.length > 1 ? "s" : ""} added` : "Add clear, well-lit photos"}</span>
                      <span className="block text-xs text-text-muted">Only your clinician can see them</span>
                    </span>
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => setPhotos(Array.from(event.target.files ?? []))} />
                  </label>
                </div>
              )}

              {screened && (
                <fieldset>
                  <legend className="mb-2 text-sm font-medium text-text">Right now, are you having thoughts of harming yourself or someone else?</legend>
                  <ChoiceChips name="risk" value={risk} onChange={setRisk} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} />
                  {risk === "yes" && (
                    <div role="alert" className="mt-3 flex gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">
                      <AlertIcon className="mt-0.5 size-5 shrink-0" />
                      <p>{EMERGENCY_TEXT}</p>
                    </div>
                  )}
                </fieldset>
              )}
            </div>
          </Panel>

          <Panel title="Privacy & consent">
            <div className="divide-y divide-border">
              <Toggle checked={shareProfile} onChange={setShareProfile} label="Share my health profile with this clinician" description="Allergies, ongoing conditions and age, for this consultation only" />
              <div className="flex items-start gap-3 py-3 text-sm">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success-700" />
                <span><span className="font-medium">Session recording is off.</span> <span className="text-text-muted">Consultations are never recorded without your explicit consent.</span></span>
              </div>
              <label className="flex cursor-pointer items-start gap-3 pt-3 text-sm">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
                <span>
                  I consent to a telehealth consultation.
                  <span className="block text-xs text-text-muted">Preview: the approved telehealth consent text will be shown here before launch.</span>
                </span>
              </label>
            </div>
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Payment">
            {!live ? (
              <ChoiceChips name="pay" value={pay} onChange={setPay} options={[{ value: "card", label: "Card" }, { value: "transfer", label: "Bank transfer" }, { value: "mobile_money", label: "Mobile money" }, { value: "wallet", label: "Wallet" }]} />
            ) : paid ? (
              <>
                <ChoiceChips
                  name="pay"
                  value={livePay}
                  onChange={setLivePay}
                  options={[
                    { value: "paystack", label: "Card, transfer or USSD" },
                    { value: "wallet", label: walletBalance === null ? "Wallet" : `Wallet · ${moneyLabel(walletBalance)}` },
                  ]}
                />
                {livePay === "wallet" && walletBalance !== null && !walletCovers && (
                  <p className="mt-2 text-xs text-text-muted">Your wallet balance doesn&apos;t cover this visit. Top up in Wallet, or pay by card, transfer or USSD.</p>
                )}
                {livePay === "paystack" && <p className="mt-2 text-xs text-text-muted">You&apos;ll pay on a secure Paystack page. We hold this time for you for a few minutes while you pay.</p>}
              </>
            ) : null}
            <div className="mt-5">
              <PriceRows rows={[{ label: "Consultation fee", value: feeLabel(fee) }, ...(serviceFee ? [{ label: "Service fee", value: feeLabel(serviceFee) }] : []), { label: "Taxes", value: "Included where applicable" }]} total={feeLabel(total)} />
            </div>
            <p className="mt-3 text-xs text-text-muted">Free cancellation up to 24 hours before. Refunds follow the provider&apos;s policy.</p>
            <p className={cn("mt-2 flex items-center gap-1.5 text-xs text-text-muted")}><LockIcon className="size-3.5" />Processed by a certified payment gateway.</p>
            {error && <div className="mt-4"><Alert tone="danger">{error}</Alert></div>}
            <div className="mt-5 hidden lg:block">{action}</div>
          </Panel>
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-800">Health Aid is not an emergency service. In an emergency, contact local emergency services or go to the nearest hospital.</p>
          {!live && <Alert tone="warning" title="Preview">Payments and real bookings aren&apos;t connected yet. Confirming adds a sample booking to this session only.</Alert>}
        </aside>
      </Body>
      <StickyAction mobileOnly>{action}</StickyAction>
    </Screen>
  );
}

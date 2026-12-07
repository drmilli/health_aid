"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarIcon, FileIcon, FlaskIcon, MapPinIcon, PillIcon, StarIcon } from "@/components/app/icons";
import { Badge, Body, Panel, Screen, SampleTag, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useBookings } from "@/features/bookings/bookings-provider";
import { useStore } from "@/features/commerce/store-provider";
import { sampleProviders } from "@/features/providers/api";
import { dayParts } from "@/features/providers/format";

/**
 * Post-consult summary (PRD TEL-5/TEL-6). Content here is placeholder text: in the live product it is
 * written by the clinician in the provider workspace and delivered to the patient's records.
 */
export function SummaryScreen({ id }: { id: string }) {
  const router = useRouter();
  const { bookings } = useBookings();
  const { addToCart } = useStore();
  const booking = bookings.find((item) => item.id === id);
  const sample = sampleProviders[0];
  const provider = booking ? { ...booking.provider, id: booking.providerId } : sample && { name: sample.name, id: sample.id };

  function orderMedicine() {
    addToCart("m1");
    router.push("/cart");
  }

  return (
    <Screen wide>
      <ScreenHeader title="Consultation summary" backHref="/bookings" />
      <Body>
        <div className="rounded-3xl bg-success-50 p-6 ring-1 ring-border">
          <div className="flex items-center gap-2"><Badge tone="success">Completed</Badge><SampleTag /></div>
          <h2 className="mt-3 text-xl font-semibold text-brand-900">Your consultation with {provider?.name}</h2>
          <p className="text-sm text-text-muted">{booking ? `${dayParts(booking.date).long}${booking.forName ? ` · for ${booking.forName}` : ""}` : "Sample consultation"}. A copy is saved in your records.</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Clinician's notes" action={<FileIcon className="size-5 text-brand-500" />}>
            <p className="text-sm leading-relaxed text-text">Sample notes. Your clinician&apos;s summary of the consultation, written in plain language, appears here.</p>
            <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-text-muted">Care plan</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text">
              <li>Sample step: follow the prescription instructions.</li>
              <li>Sample step: complete the requested test.</li>
              <li>Sample step: book a follow-up in two weeks.</li>
            </ul>
          </Panel>

          <Panel title="E-prescription" action={<PillIcon className="size-5 text-brand-500" />}>
            <div className="rounded-2xl bg-surface-muted p-4">
              <p className="font-medium text-brand-900">Sample medicine</p>
              <p className="text-sm text-text-muted">As directed by your clinician</p>
            </div>
            <p className="mt-3 text-xs text-text-muted">Prescriptions follow your clinician&apos;s licence and local prescribing rules.</p>
            <button type="button" onClick={orderMedicine} className={`${smallPrimary} mt-4 w-full`}>Order from a pharmacy</button>
          </Panel>

          <Panel title="Tests requested" action={<FlaskIcon className="size-5 text-brand-500" />}>
            <p className="text-sm text-text">Full blood count (sample)</p>
            <Link href="/services/s1" className={`${secondaryButton} mt-4 w-full`}>Book the test</Link>
          </Panel>

          <Panel title="Referral" action={<MapPinIcon className="size-5 text-brand-500" />}>
            <p className="text-sm text-text">Referred to <span className="font-medium">Demo Eye &amp; Dental Clinic</span> for an in-person examination (sample).</p>
            <Link href="/facilities/f6" className={`${secondaryButton} mt-4 w-full`}>View facility & book</Link>
          </Panel>
        </div>

        <Panel title="Follow-up">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <CalendarIcon className="size-[22px] shrink-0 text-brand-700" />
            <p className="flex-1 text-sm text-text">Your clinician suggested a follow-up in about two weeks.</p>
            {provider?.id && <Link href={`/providers/${provider.id}`} className={smallPrimary}>Book follow-up</Link>}
          </div>
        </Panel>

        {booking && (
          <Link href={`/bookings/${booking.id}/review`} className="flex items-center gap-3 rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200 hover:bg-amber-100/60">
            <StarIcon className="size-6 text-amber-500" />
            <span className="flex-1"><span className="block font-semibold text-amber-900">How was your consultation?</span><span className="block text-sm text-amber-800">Your verified review helps others choose care.</span></span>
          </Link>
        )}
      </Body>
    </Screen>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ServiceListing } from "@health-aid/types";
import { Alert, EmptyState, Spinner } from "@health-aid/ui";
import { Body, Screen } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useBookings } from "@/features/bookings/bookings-provider";
import { OPENS_BEFORE_MS, service } from "@/features/consult/consult";
import { ConsultFlow } from "@/features/consult/consult-flow";
import { apiErrorMessage } from "@/lib/api-errors";

const opensAt = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/** The online visit for one booking. */
export function ConsultScreen({ bookingId }: { bookingId: string }) {
  const { bookings, loading } = useBookings();
  const booking = bookings.find((item) => item.id === bookingId);
  const [now, setNow] = useState(() => Date.now());
  const [listing, setListing] = useState<ServiceListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const serviceId = booking?.live?.serviceId;
  const start = booking?.live?.startsAt ? new Date(booking.live.startsAt).getTime() : NaN;
  const end = booking?.live?.endsAt ? new Date(booking.live.endsAt).getTime() : NaN;
  const notYet = now < start - OPENS_BEFORE_MS;

  // Open the visit by itself when its time comes.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!serviceId) return;
    let alive = true;
    service(serviceId).then((next) => { if (alive) setListing(next); }, (caught) => { if (alive) setError(apiErrorMessage(caught)); });
    return () => { alive = false; };
  }, [serviceId]);

  let content;
  if (loading) content = <div className="grid place-items-center py-16"><Spinner label="Loading your booking" /></div>;
  else if (!booking || !booking.live) content = <EmptyState title="Booking not found" description="It may have been cancelled, or it belongs to another account." action={<Link href="/bookings" className="font-semibold text-brand-600">Your bookings</Link>} />;
  else if (booking.format === "in_person") content = <EmptyState title="This is an in-person visit" description="Please go to the clinic at your booked time." action={<Link href="/bookings" className="font-semibold text-brand-600">Your bookings</Link>} />;
  else if (booking.status === "cancelled") content = <EmptyState title="This booking was cancelled" action={<Link href="/search" className="font-semibold text-brand-600">Find care</Link>} />;
  else if (booking.awaitingPayment || !booking.live.confirmed) content = <EmptyState title="Finish paying first" description="Your visit opens once your booking is paid for and confirmed." action={<Link href="/bookings" className="font-semibold text-brand-600">Your bookings</Link>} />;
  else if (notYet) content = <EmptyState title="Your visit isn't open yet" description={`You can join from 30 minutes before it starts: ${opensAt.format(new Date(start - OPENS_BEFORE_MS))}. This page opens it automatically.`} action={<Link href="/bookings" className="font-semibold text-brand-600">Your bookings</Link>} />;
  else if (error) content = <Alert tone="danger">{error}</Alert>;
  else if (!listing) content = <div className="grid place-items-center py-16"><Spinner label="Opening your visit" /></div>;
  else content = <ConsultFlow listing={listing} bookingId={booking.id} canStart={now < end} />;

  return (
    <Screen wide>
      <ScreenHeader title={booking ? `Visit with ${booking.provider.name}` : "Online visit"} backHref="/bookings" />
      <Body>{content}</Body>
    </Screen>
  );
}

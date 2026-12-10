"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Consultation, IntakeForm, ServiceListing } from "@health-aid/types";
import { Alert, EmptyState, Spinner } from "@health-aid/ui";
import { useSession } from "@/features/auth";
import { apiErrorMessage } from "@/lib/api-errors";
import { findVisit, intakeForm } from "./consult";
import { PreVisit } from "./pre-visit";
import { VisitRoom } from "./visit-room";

type Loaded = { visit: Consultation | null; form: IntakeForm | null };

/**
 * One visit for a service (and booking, if booked): the existing visit's room if there is one,
 * otherwise the questions and consent that start it.
 */
export function ConsultFlow({ listing, bookingId, canStart }: { listing: ServiceListing; bookingId?: string; canStart: boolean }) {
  const { session } = useSession();
  const userId = session.status === "authenticated" ? session.user.id : "";
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    findVisit({ bookingId, serviceId: listing.id })
      .then(async (visit) => ({ visit, form: visit ? null : await intakeForm(listing) }))
      .then((next) => { if (alive) setLoaded(next); }, (caught) => { if (alive) setError(apiErrorMessage(caught)); });
    return () => { alive = false; };
  }, [listing, bookingId]);

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!loaded) return <div className="grid place-items-center py-16"><Spinner label="Opening your visit" /></div>;
  if (loaded.visit) return <VisitRoom initial={loaded.visit} clinicianName={listing.provider_name} userId={userId} />;
  if (!canStart)
    return <EmptyState title="This visit isn't open" description="It may have ended already. If you still need care, you can book another visit." action={<Link href="/search" className="font-semibold text-brand-600">Find care</Link>} />;
  if (!loaded.form)
    return <Alert tone="warning">This clinician isn&apos;t ready for online visits yet. Please try again later or choose another clinician.</Alert>;
  return <PreVisit listing={listing} form={loaded.form} bookingId={bookingId} onJoined={(visit) => setLoaded({ visit, form: null })} />;
}

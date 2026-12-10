"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ServiceListing } from "@health-aid/types";
import { Alert, EmptyState, Spinner } from "@health-aid/ui";
import { VideoIcon } from "@/components/app/icons";
import { Body, Screen, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { specialtyFromApi } from "@/features/catalog/specialties";
import { freeOnlineServices, service } from "@/features/consult/consult";
import { ConsultFlow } from "@/features/consult/consult-flow";
import { apiErrorMessage } from "@/lib/api-errors";

function ServiceList() {
  const [items, setItems] = useState<ServiceListing[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    freeOnlineServices().then((next) => { if (alive) setItems(next); }, (caught) => { if (alive) setError(apiErrorMessage(caught)); });
    return () => { alive = false; };
  }, []);

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!items) return <div className="grid place-items-center py-16"><Spinner label="Finding clinicians" /></div>;
  if (items.length === 0)
    return <EmptyState title="No one is available right now" description="You can book an online visit for a time that suits you instead." action={<Link href="/search" className="font-semibold text-brand-600">Book a visit</Link>} />;
  return (
    <>
      <p className="text-sm text-text-muted">Talk to a clinician online today, without booking. These visits are free.</p>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 rounded-3xl bg-surface p-4 ring-1 ring-border">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><VideoIcon className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-brand-900">{item.provider_name}</p>
              <p className="truncate text-sm text-text-muted">{specialtyFromApi(item.specialty)?.name ?? item.specialty}</p>
            </div>
            <Link href={`/consult/now?service=${encodeURIComponent(item.id)}`} className={smallPrimary}>Start</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function StartVisit({ serviceId }: { serviceId: string }) {
  const [listing, setListing] = useState<ServiceListing | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    service(serviceId).then((next) => { if (alive) setListing(next); }, (caught) => { if (alive) setError(apiErrorMessage(caught)); });
    return () => { alive = false; };
  }, [serviceId]);

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!listing) return <div className="grid place-items-center py-16"><Spinner label="Opening your visit" /></div>;
  if (listing.price_minor > 0 || listing.mode !== "telehealth")
    return <EmptyState title="This visit needs a booking" description="Choose a time and pay first, then join from your bookings." action={<Link href={`/providers/${listing.provider_id}`} className="font-semibold text-brand-600">Book a time</Link>} />;
  return <ConsultFlow listing={listing} canStart />;
}

export function ConsultNowScreen() {
  const serviceId = useSearchParams().get("service");
  return (
    <Screen wide={Boolean(serviceId)}>
      <ScreenHeader title="See a clinician now" backHref={serviceId ? "/consult/now" : "/dashboard"} />
      <Body>{serviceId ? <StartVisit serviceId={serviceId} /> : <ServiceList />}</Body>
    </Screen>
  );
}

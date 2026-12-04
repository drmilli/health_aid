import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuildingIcon, ClockIcon, MapPinIcon, ShieldCheck, WalletIcon } from "@/components/app/icons";
import { Badge, Body, Panel, Screen, SectionTitle } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { facilityById, facilityKindLabel, services } from "@/features/commerce/catalog";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { ServiceGrid } from "@/features/commerce/service-card";
import { Rating } from "@/features/commerce/visuals";
import { sampleProviders } from "@/features/providers/api";
import { ProviderCard } from "@/features/providers/provider-card";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Facility" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const facility = env.demoMode ? facilityById(id) : undefined;
  if (env.demoMode && !facility) notFound();
  const offered = facility ? services.filter((item) => item.facilityId === facility.id) : [];
  const specialists = facility ? sampleProviders.filter((item) => item.facility === facility.name) : [];
  return (
    <PreviewGate title="Facility" icon={BuildingIcon} backHref="/dashboard" description="Facility profiles with services, specialists, hours and payment methods are coming soon.">
      {facility && (
        <Screen wide>
          <ScreenHeader title={facilityKindLabel[facility.kind]} backHref="/facilities" />
          <Body>
            <div className="relative overflow-hidden rounded-3xl bg-brand-900 p-6 text-white">
              <Badge tone="success" className="bg-white/15 text-white"><ShieldCheck className="size-3" />Verified partner</Badge>
              <h2 className="mt-3 text-2xl font-semibold">{facility.name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-white/80"><MapPinIcon className="size-4" />{facility.area}, {facility.city} · {facility.distanceKm.toFixed(1)} km away</p>
              <div className="mt-3 [&_span]:text-white/90"><Rating rating={facility.rating} count={facility.reviewCount} /></div>
              <BuildingIcon aria-hidden="true" className="absolute -bottom-6 -right-4 size-40 text-white/10" />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <Panel title="Hours"><p className="flex items-center gap-2 text-sm"><ClockIcon className="size-4 text-brand-500" />{facility.hours}</p></Panel>
              <Panel title="Payment methods"><p className="flex items-center gap-2 text-sm"><WalletIcon className="size-4 text-brand-500" />{facility.payments.join(" · ")}</p></Panel>
              <Panel title="Services"><div className="flex flex-wrap gap-1.5">{facility.services.map((item) => <Badge key={item}>{item}</Badge>)}</div></Panel>
            </div>
            <Panel title="About"><p className="text-sm text-text">{facility.about}</p></Panel>
            {offered.length > 0 && (<section><SectionTitle title="Book here" /><ServiceGrid items={offered} /></section>)}
            {specialists.length > 0 && (
              <section>
                <SectionTitle title="Specialists" />
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{specialists.map((provider) => <li key={provider.id}><ProviderCard provider={provider} /></li>)}</ul>
              </section>
            )}
          </Body>
        </Screen>
      )}
    </PreviewGate>
  );
}

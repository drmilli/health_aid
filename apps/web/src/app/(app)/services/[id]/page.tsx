import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarIcon } from "@/components/app/icons";
import { facilityById, serviceById } from "@/features/commerce/catalog";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { sampleSlots } from "@/features/commerce/slots";
import { env } from "@/lib/env";
import { ServiceScreen } from "./service-screen";

export const metadata: Metadata = { title: "Book a service" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const service = env.demoMode ? serviceById(id) : undefined;
  if (env.demoMode && !service) notFound();
  const facility = service ? facilityById(service.facilityId) : undefined;
  return (
    <PreviewGate title="Book a service" icon={CalendarIcon} backHref="/dashboard" description="Service pages with prices, preparation instructions, reviews and real-time slots are coming soon.">
      {service && facility && <ServiceScreen service={service} facility={facility} slots={sampleSlots(service.id)} />}
    </PreviewGate>
  );
}

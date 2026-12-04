import Link from "next/link";
import { ChevronRight, HomeIcon, VideoIcon } from "@/components/app/icons";
import { Badge } from "@/components/app/kit";
import { feeLabel } from "@/features/providers/format";
import { facilityById, type Service } from "./catalog";
import { Rating, ServiceArt } from "./visuals";

export function ServiceCard({ service }: { service: Service }) {
  const facility = facilityById(service.facilityId);
  return (
    <Link href={`/services/${service.id}`} className="group flex items-center gap-4 rounded-3xl bg-surface p-3 ring-1 ring-border transition hover:ring-brand-200">
      <ServiceArt kind={service.kind} className="size-16 shrink-0 rounded-2xl" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-brand-900">{service.name}</p>
        <p className="truncate text-xs text-text-muted">{facility?.name}{service.turnaround ? ` · ${service.turnaround}` : ""}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-brand-700">{feeLabel(service.priceKobo)}</span>
          <Rating rating={service.rating} />
          {service.modes.includes("home") && <Badge tone="success"><HomeIcon className="size-3" />Home</Badge>}
          {service.modes.includes("video") && <Badge tone="violet"><VideoIcon className="size-3" />Video</Badge>}
        </div>
      </div>
      <ChevronRight className="size-5 shrink-0 text-text-muted transition group-hover:translate-x-0.5" />
    </Link>
  );
}

export function ServiceGrid({ items }: { items: Service[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((service) => (
        <li key={service.id}><ServiceCard service={service} /></li>
      ))}
    </ul>
  );
}

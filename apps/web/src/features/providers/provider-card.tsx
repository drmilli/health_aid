import Image from "next/image";
import Link from "next/link";
import { cn } from "@health-aid/ui";
import { InitialsAvatar } from "@/components/app/avatar";
import { ArrowUpRight, ShieldCheck, StarIcon } from "@/components/app/icons";
import { feeLabel } from "./format";
import type { Provider } from "./types";

export function RatingBadge({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-medium text-text shadow-sm", className)}>
      <StarIcon className="size-3.5 text-amber-400" />
      {rating.toFixed(1)}
      <span className="sr-only"> out of 5 (sample)</span>
    </span>
  );
}

export function ProviderCard({ provider, className }: { provider: Provider; className?: string }) {
  return (
    <Link
      href={`/providers/${provider.id}`}
      className={cn(
        "group flex flex-col rounded-3xl bg-surface p-2 ring-1 ring-border transition hover:ring-brand-300",
        className,
      )}
    >
      <div className="relative aspect-[4/3.6] overflow-hidden rounded-2xl bg-brand-50">
        {provider.photo ? (
          <Image
            src={provider.photo}
            alt=""
            fill
            sizes="(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 50vw"
            className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center bg-surface-muted">
            <InitialsAvatar name={provider.name.replace(/^Dr\.?\s+/i, "")} className="size-20 text-2xl" />
          </div>
        )}
        {provider.rating !== null && <RatingBadge rating={provider.rating} className="absolute left-2 top-2" />}
      </div>
      <div className="flex items-end gap-2 px-2 pb-1.5 pt-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-sm font-semibold text-brand-900">
            <span className="truncate">{provider.name}</span>
            {provider.verified && <ShieldCheck className="size-4 shrink-0 text-brand-500" aria-label="Verified" />}
          </p>
          <p className="truncate text-xs text-text-muted">{provider.specialtyLabel}</p>
          {provider.feeKobo !== null && <p className="mt-1 text-xs font-medium text-brand-700">{feeLabel(provider.feeKobo)}</p>}
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 text-white transition-transform group-hover:rotate-45">
          <ArrowUpRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}

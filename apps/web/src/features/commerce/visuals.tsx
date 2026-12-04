import Link from "next/link";
import { cn } from "@health-aid/ui";
import { CartIcon, FlaskIcon, HeartIcon, PackageIcon, PillIcon, StarIcon, StethoscopeIcon, SyringeIcon } from "@/components/app/icons";
import { Badge } from "@/components/app/kit";
import { feeLabel } from "@/features/providers/format";
import type { Product, ProductCategory, ServiceKind } from "./catalog";

const productIcon: Record<ProductCategory, typeof PillIcon> = {
  medicine: PillIcon,
  equipment: StethoscopeIcon,
  consumable: PackageIcon,
  hygiene: HeartIcon,
};

const serviceIcon: Record<ServiceKind, typeof PillIcon> = {
  lab: FlaskIcon,
  package: FlaskIcon,
  imaging: StethoscopeIcon,
  preventive: SyringeIcon,
  nursing: HeartIcon,
  physio: HeartIcon,
  wellness: HeartIcon,
};

/** Neutral placeholder until partners upload product photos: one quiet icon, no colour coding. */
export function ProductArt({ category, className }: { category: ProductCategory; className?: string }) {
  const Icon = productIcon[category];
  return (
    <div className={cn("grid place-items-center bg-[#eef3f6] text-brand-800/60", className)}>
      <Icon className="size-1/4 max-h-11 max-w-11" strokeWidth={1.4} />
    </div>
  );
}

export function ServiceArt({ kind, className }: { kind: ServiceKind; className?: string }) {
  const Icon = serviceIcon[kind];
  return (
    <div className={cn("grid place-items-center bg-[#eef3f6] text-brand-700", className)}>
      <Icon className="size-[40%] max-h-7 max-w-7" strokeWidth={1.6} />
    </div>
  );
}

export function Rating({ rating, count }: { rating: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-text-muted">
      <StarIcon className="size-3.5 text-amber-400" />
      <span className="font-medium text-text">{rating.toFixed(1)}</span>
      {count !== undefined && <span>({count})</span>}
    </span>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.id}`} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-surface p-2 ring-1 ring-border transition hover:ring-brand-200">
      <div className="relative">
        <ProductArt category={product.category} className="aspect-[4/3] rounded-2xl" />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {product.prescriptionOnly && <Badge tone="danger">Rx only</Badge>}
          {product.coldChain && <Badge tone="brand">Cold chain</Badge>}
          {product.rentalPerMonthKobo && <Badge tone="violet">Rent or buy</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-3">
        <p className="line-clamp-2 text-sm font-medium text-text">{product.name}</p>
        <p className="mt-0.5 text-xs text-text-muted">{product.pack}</p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <span className="font-semibold text-text">{feeLabel(product.priceKobo)}</span>
          <Rating rating={product.rating} />
        </div>
      </div>
    </Link>
  );
}

export function CartButton({ count }: { count: number }) {
  return (
    <Link href="/cart" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`} className="relative grid size-10 place-items-center rounded-full bg-surface text-text ring-1 ring-border hover:bg-surface-muted">
      <CartIcon className="size-5" />
      {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-brand-600 text-[10px] font-semibold text-white">{count}</span>}
    </Link>
  );
}

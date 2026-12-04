import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn } from "@health-aid/ui";
import { ChevronRight } from "./icons";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** Standard page frame for in-app screens: phone padding, desktop max width. */
export function Screen({ children, wide, className }: { children: ReactNode; wide?: boolean; className?: string }) {
  return <div className={cn("mx-auto w-full pb-6 lg:px-10 lg:pb-12 lg:pt-10", wide ? "max-w-6xl" : "max-w-3xl", className)}>{children}</div>;
}

export function Body({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("space-y-5 px-4 lg:px-0", className)}>{children}</div>;
}

export function Panel({ children, className, title, action, id }: { children: ReactNode; className?: string; title?: string; action?: ReactNode; id?: string }) {
  return (
    <section aria-labelledby={title && id ? id : undefined} className={cn("rounded-3xl bg-surface p-5 ring-1 ring-border", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 id={id} className="font-semibold text-brand-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Segmented tabs driven by links (server friendly) or buttons (client state). */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  hrefFor,
  label,
  className,
}: {
  items: { value: T; label: string; count?: number }[];
  value: T;
  onChange?: (value: T) => void;
  hrefFor?: (value: T) => string;
  label: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0", className)}>
      {items.map((item) => {
        const active = item.value === value;
        const cls = cn(
          "shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition",
          active ? "bg-brand-900 text-white" : "bg-surface text-text ring-1 ring-border hover:ring-brand-300",
        );
        const content = (
          <>
            {item.label}
            {item.count !== undefined && <span className={cn("ml-1.5 text-xs", active ? "text-white/80" : "text-text-muted")}>{item.count}</span>}
          </>
        );
        return hrefFor ? (
          <Link key={item.value} role="tab" aria-selected={active} href={hrefFor(item.value)} className={cls} scroll={false}>
            {content}
          </Link>
        ) : (
          <button key={item.value} type="button" role="tab" aria-selected={active} onClick={() => onChange?.(item.value)} className={cls}>
            {content}
          </button>
        );
      })}
    </div>
  );
}

const tones = {
  brand: "bg-brand-50 text-brand-700",
  success: "bg-success-50 text-success-700",
  warning: "bg-amber-50 text-amber-800",
  danger: "bg-red-50 text-red-700",
  muted: "bg-surface-muted text-text-muted",
  violet: "bg-violet-50 text-violet-700",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ children, tone = "brand", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}

/** Tile with an icon chip; used for category grids and menus. */
export function IconTile({ href, icon: TileIcon, title, subtitle, tone = "text-brand-700" }: { href: string; icon: Icon; title: string; subtitle?: string; tone?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-3xl bg-surface p-4 ring-1 ring-border transition hover:ring-brand-200">
      <TileIcon className={cn("size-[22px] shrink-0", tone)} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium text-text">{title}</span>
        {subtitle && <span className="block truncate text-[13px] text-text-muted">{subtitle}</span>}
      </span>
      <ChevronRight className="size-4 text-text-muted transition group-hover:translate-x-0.5" />
    </Link>
  );
}

export function SectionTitle({ title, href, linkLabel = "See all" }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-semibold text-brand-900">{title}</h2>
      {href && <Link href={href} className="text-sm font-medium text-brand-600">{linkLabel}</Link>}
    </div>
  );
}

export function PriceRows({ rows, total }: { rows: { label: string; value: string }[]; total: string }) {
  return (
    <dl className="space-y-2 text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-4">
          <dt className="text-text-muted">{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
      <div className="flex justify-between border-t border-border pt-2 font-semibold text-brand-900">
        <dt>Total</dt>
        <dd>{total}</dd>
      </div>
    </dl>
  );
}

/** Sticky bottom action on phones; inline on desktop. */
export function StickyAction({ children, mobileOnly }: { children: ReactNode; mobileOnly?: boolean }) {
  return (
    <div className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0", mobileOnly && "lg:hidden")}>
      {children}
    </div>
  );
}

export const primaryButton =
  "block w-full rounded-full bg-brand-600 py-4 text-center font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full border border-brand-200 bg-surface px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50";
export const smallPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50";

/** Radio chips (consult type, delivery method…). */
export function ChoiceChips<T extends string>({ name, options, value, onChange }: { name: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "cursor-pointer rounded-full border px-4 py-2 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-400",
            value === option.value ? "border-brand-900 bg-brand-900 font-medium text-white" : "border-border bg-surface text-text hover:border-brand-300",
          )}
        >
          <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
          {option.label}
        </label>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium text-text">{label}</span>
        {description && <span className="block text-xs text-text-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-border transition peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export const inputClass =
  "h-12 w-full rounded-2xl border border-border bg-surface px-4 text-base outline-none placeholder:text-text-muted focus:border-brand-400 focus:ring-2 focus:ring-brand-100";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-text">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-text-muted">{hint}</span>}
    </label>
  );
}

/** Small "sample" marker for synthetic demo content. */
export function SampleTag() {
  return <Badge tone="warning">Sample</Badge>;
}

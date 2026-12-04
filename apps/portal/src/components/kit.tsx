import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn, PlaceholderPage } from "@health-aid/ui";
import { env } from "@/lib/env";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Workspace screens use synthetic sample data, so they render only in demo mode. Otherwise the
 * page keeps its placeholder until staff sign-in and the matching API module exist.
 */
export function DemoGate({ title, description, todo, children }: { title: string; description: string; todo: string; children: ReactNode }) {
  if (!env.demoMode) return <PlaceholderPage title={title} description={description} todo={todo} />;
  return <>{children}</>;
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight text-text">{title}</h1>
        {description && <p className="mt-1 text-sm text-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ title, action, children, className, padded = true }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cn("rounded-2xl bg-surface ring-1 ring-border", padded && "p-5", className)}>
      {(title || action) && (
        <div className={cn("mb-4 flex items-center justify-between gap-3", !padded && "px-5 pt-5")}>
          {title && <h2 className="text-[15px] font-semibold text-text">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, delta, icon: StatIcon, hint }: { label: string; value: string; delta?: { value: string; good: boolean }; icon?: Icon; hint?: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-surface p-4 ring-1 ring-border sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[13px] text-text-muted">{label}</p>
        {StatIcon && <StatIcon className="hidden size-4 shrink-0 text-text-muted sm:block" />}
      </div>
      <p className="mt-3 truncate text-xl font-semibold leading-none tracking-tight tabular-nums text-text min-[400px]:text-2xl sm:text-[28px]">{value}</p>
      {(delta || hint) && (
        <p className="mt-2 text-xs text-text-muted">
          {delta && <span className={cn("font-medium", delta.good ? "text-success-700" : "text-danger-600")}>{delta.value} </span>}
          {hint}
        </p>
      )}
    </div>
  );
}

const tones = {
  brand: "bg-brand-50 text-brand-700",
  success: "bg-success-50 text-success-700",
  warning: "bg-warning-50 text-warning-700",
  danger: "bg-danger-50 text-danger-600",
  muted: "bg-surface-muted text-text-muted",
  violet: "bg-violet-50 text-violet-700",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ tone = "brand", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}

/** Responsive table: horizontal scroll on narrow screens. */
export function Table({ head, children, caption }: { head: ReactNode[]; children: ReactNode; caption?: string }) {
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-y border-border bg-surface-muted/60 text-xs text-text-muted">
            {head.map((cell, index) => <th key={index} scope="col" className="whitespace-nowrap px-5 py-2.5 font-medium">{cell}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn("whitespace-nowrap px-5 py-3", className)}>{children}</td>;
}

export const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50";
export const btnSecondary = "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-text hover:bg-surface-muted disabled:opacity-50";
export const btnGhost = "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50";
export const btnDanger = "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50";
export const input = "h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-text">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-text-muted">{hint}</span>}
    </label>
  );
}

export function SampleNote() {
  return <p className="mt-6 text-center text-xs text-text-muted">Sample data for the demo. Not real patients, partners or transactions.</p>;
}

export function LinkCard({ href, title, subtitle, icon: CardIcon }: { href: string; title: string; subtitle: string; icon: Icon }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-border hover:ring-brand-300">
      <CardIcon className="size-5 shrink-0 text-brand-700" />
      <span><span className="block text-sm font-medium text-text">{title}</span><span className="block text-xs text-text-muted">{subtitle}</span></span>
    </Link>
  );
}

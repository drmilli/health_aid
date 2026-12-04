"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn, Logo } from "@health-aid/ui";
import * as Icons from "@health-aid/ui/icons";
import { BellIcon, CheckIcon, ChevronDown, LogoutIcon, SearchIcon } from "@health-aid/ui/icons";

/** Icon names, so server layouts can describe nav items without passing functions. */
export type PortalIconName = { [K in keyof typeof Icons]: K extends `${string}Icon` | "ShieldCheck" ? K : never }[keyof typeof Icons];
import { env } from "@/lib/env";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: PortalIconName;
  badge?: string;
}

const workspaces = [
  { href: "/partner", label: "Partner" },
  { href: "/provider", label: "Provider" },
  { href: "/admin", label: "Admin" },
];

const isActive = (pathname: string, href: string, root: string) =>
  href === root ? pathname === root : pathname === href || pathname.startsWith(`${href}/`);

function initials(text: string) {
  return text.split(/\s+/).filter((part) => /^[A-Za-z]/.test(part)).map((part) => part[0]!.toUpperCase()).slice(0, 2).join("");
}

/** Organisation card at the top of the sidebar; in demo mode it opens a workspace switcher. */
function WorkspaceCard({ workspace, org, root }: { workspace: string; org: string; root: string }) {
  const card = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-900 text-[11px] font-semibold text-white">{initials(org)}</span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-semibold text-text">{org}</span>
        <span className="block text-xs text-text-muted">{workspace} workspace</span>
      </span>
    </>
  );
  if (!env.demoMode) return <div className="flex items-center gap-2.5 rounded-xl p-2 ring-1 ring-border">{card}</div>;
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-xl p-2 ring-1 ring-border hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
        {card}
        <ChevronDown className="size-4 shrink-0 text-text-muted transition group-open:rotate-180" />
      </summary>
      <div className="absolute inset-x-0 top-full z-20 mt-1.5 rounded-xl bg-surface p-1.5 shadow-[0_12px_32px_-12px_rgba(20,38,53,0.35)] ring-1 ring-border">
        <p className="px-2 pb-1 pt-1.5 text-xs font-medium text-text-muted">Switch workspace (demo)</p>
        {workspaces.map((item) => (
          <Link key={item.href} href={item.href} className={cn("flex items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-surface-muted", item.href === root ? "font-medium text-text" : "text-text/80")}>
            {item.label}
            {item.href === root && <CheckIcon className="size-4 text-brand-700" />}
          </Link>
        ))}
      </div>
    </details>
  );
}

/**
 * Layout for each portal workspace. Navigation is presentation only: the API
 * enforces roles, organization scope and patient consent on every request.
 */
export function PortalShell({ workspace, root, org, items, children }: { workspace: string; root: string; org: string; items: PortalNavItem[]; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-dvh bg-surface-muted">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="px-4 pb-3 pt-6">
          <Link href={root} className="inline-block px-1.5"><Logo /></Link>
          <div className="mt-6"><WorkspaceCard workspace={workspace} org={org} root={root} /></div>
        </div>
        <nav aria-label={workspace} className="no-scrollbar flex-1 overflow-y-auto px-3 py-2">
          <ul className="space-y-px">
            {items.map((item) => {
              const active = isActive(pathname, item.href, root);
              const Icon = Icons[item.icon] as ComponentType<SVGProps<SVGSVGElement>>;
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined}
                    className={cn("group flex h-9 items-center gap-3 rounded-lg px-3 text-[14px] transition-colors", active ? "bg-brand-50 font-medium text-brand-900" : "text-text/80 hover:bg-surface-muted hover:text-text")}>
                    <Icon className={cn("size-[18px] shrink-0", active ? "text-brand-700" : "text-text-muted group-hover:text-text")} strokeWidth={active ? 2 : 1.75} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && env.demoMode && <span className="min-w-5 rounded-md bg-surface-muted px-1.5 text-center text-[11px] font-semibold tabular-nums text-text-muted ring-1 ring-border">{item.badge}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-t border-border p-3">
          <Link href="/sign-in" className="flex items-center gap-3 rounded-xl p-2 text-sm hover:bg-surface-muted">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800" aria-hidden="true">{workspace.slice(0, 2).toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-text">{env.demoMode ? "Demo staff" : "Staff account"}</span>
              <span className="block text-xs text-text-muted">{env.demoMode ? "Exit demo" : "Sign out"}</span>
            </span>
            <LogoutIcon className="size-4 shrink-0 text-text-muted" />
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {env.demoMode && <p className="bg-warning-50 px-4 py-1.5 text-center text-[11px] font-medium text-warning-700">Demo workspace · sample data only. Staff sign-in with MFA isn&apos;t built yet.</p>}
        <header className="sticky top-0 z-30 border-b border-border bg-surface">
          <div className="flex h-14 items-center gap-3 px-4 lg:px-8">
            <Link href={root} className="lg:hidden"><Logo /></Link>
            <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-medium text-text-muted ring-1 ring-border lg:hidden">{workspace}</span>
            <label className="hidden h-9 w-80 items-center gap-2 rounded-lg bg-surface px-3 text-sm text-text-muted ring-1 ring-border focus-within:ring-2 focus-within:ring-brand-500 md:flex">
              <SearchIcon className="size-4 shrink-0" />
              <span className="sr-only">Search</span>
              <input type="search" placeholder="Search patients, orders, bookings" className="w-full bg-transparent text-text outline-none placeholder:text-text-muted" />
            </label>
            <button type="button" aria-label="Notifications" className="relative ml-auto grid size-9 place-items-center rounded-lg text-text-muted ring-1 ring-border hover:bg-surface-muted hover:text-text">
              <BellIcon className="size-[18px]" />
              {env.demoMode && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-danger-600" />}
            </button>
          </div>
          <nav aria-label={`${workspace} (mobile)`} className="no-scrollbar overflow-x-auto border-t border-border lg:hidden">
            <ul className="flex gap-1.5 px-3 py-2">
              {items.map((item) => {
                const active = isActive(pathname, item.href, root);
                return (
                  <li key={item.href}>
                    <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("block whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm", active ? "bg-brand-900 font-medium text-white" : "text-text-muted ring-1 ring-border")}>{item.label}</Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

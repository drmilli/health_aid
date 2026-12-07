"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn, Logo } from "@health-aid/ui";
import { useSession } from "@/features/auth";
import { env } from "@/lib/env";
import { InitialsAvatar } from "./avatar";
import { ChevronRight, PlusIcon } from "./icons";
import { immersivePrefixes, isActive, sidebarGroups, tabItems } from "./nav-items";

function Sidebar() {
  const pathname = usePathname();
  const { session } = useSession();
  const user = session.status === "authenticated" ? session.user : null;
  const name = user?.profile ? `${user.profile.firstName} ${user.profile.lastName}` : (user?.email ?? "");
  const accountActive = isActive(pathname, "/settings");
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-border bg-surface lg:flex">
      <div className="px-5 pb-4 pt-6">
        <Link href="/dashboard" aria-label="Health Aid home" className="inline-block px-1">
          <Logo />
        </Link>
        <Link href="/search" className="mt-6 flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white hover:bg-brand-700">
          <PlusIcon className="size-4" />Book a visit
        </Link>
      </div>

      <nav aria-label="Patient" className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        {sidebarGroups.map((group, index) => (
          <div key={group.label ?? index} className={cn(index > 0 && "mt-6")}>
            {group.label && <p className="mb-1 px-3 text-xs font-medium text-text-muted">{group.label}</p>}
            <ul className="space-y-px">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex h-9 items-center gap-3 rounded-lg px-3 text-[14px] transition-colors",
                        active ? "bg-brand-50 font-medium text-brand-900" : "text-text/80 hover:bg-surface-muted hover:text-text",
                      )}
                    >
                      <Icon className={cn("size-[18px] shrink-0", active ? "text-brand-700" : "text-text-muted group-hover:text-text")} strokeWidth={active ? 2 : 1.75} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {user && (
        <div className="border-t border-border p-3">
          <Link
            href="/settings"
            aria-current={accountActive ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl p-2 hover:bg-surface-muted", accountActive && "bg-brand-50")}
          >
            <InitialsAvatar name={name} className="size-9 text-xs" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-text">{name}</span>
              <span className="block truncate text-xs text-text-muted">View profile</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-text-muted" />
          </Link>
        </div>
      )}
    </aside>
  );
}

function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Patient" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
      <ul className="pointer-events-auto mx-auto flex h-16 max-w-md items-center justify-between rounded-full bg-brand-900 px-2 shadow-[0_10px_30px_-8px_rgba(21,63,89,0.55)]">
        {tabItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-12 items-center justify-center rounded-full transition-all duration-300 ease-out",
                  active ? "gap-2 bg-white pl-3.5 pr-4 text-brand-900" : "w-12 text-white/60 hover:text-white",
                )}
              >
                <Icon className="size-[22px] shrink-0" strokeWidth={active ? 2 : 1.75} />
                <span className={cn("text-[13px] font-semibold", !active && "sr-only")}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Notice shown while screens run on synthetic sample data instead of real APIs. */
function PreviewBanner() {
  const { isDemo } = useSession();
  return (
    <p className="bg-warning-50 px-4 py-1.5 text-center text-[11px] font-medium text-warning-700">
      {isDemo ? "Demo mode · " : ""}Preview: providers and bookings are sample data. Nothing is booked or charged.
    </p>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const immersive = immersivePrefixes.some((prefix) => (prefix.endsWith("/") ? pathname.startsWith(prefix) : isActive(pathname, prefix)));
  return (
    <div className="flex min-h-dvh bg-surface-muted">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {env.demoMode && <PreviewBanner />}
        <main id="main" className={cn("flex-1", !immersive && "pb-28 lg:pb-0")}>
          {children}
        </main>
      </div>
      {!immersive && <BottomTabs />}
    </div>
  );
}

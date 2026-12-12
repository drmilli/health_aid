"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn, Logo } from "@health-aid/ui";
import { useSession } from "@/features/auth";
import { ProfileAvatar } from "./avatar";
import { ChevronRight, PlusIcon } from "./icons";
import { immersivePrefixes, isActive, sidebarGroups, tabItems } from "./nav-items";

function Sidebar() {
  const pathname = usePathname();
  const { session } = useSession();
  const user = session.status === "authenticated" ? session.user : null;
  const name = user?.profile ? `${user.profile.firstName} ${user.profile.lastName}` : (user?.email ?? "");
  const accountActive = isActive(pathname, "/settings");
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col bg-brand-950 text-white lg:flex">
      <div className="px-5 pb-4 pt-6">
        <Link href="/dashboard" aria-label="Health Aid home" className="inline-block px-1">
          <Logo variant="light" />
        </Link>
        <Link href="/search" className="mt-6 flex h-10 items-center justify-center gap-2 rounded-full bg-accent-400 text-sm font-semibold text-brand-950 transition-colors hover:bg-accent-300">
          <PlusIcon className="size-4" />Book a visit
        </Link>
      </div>

      <nav aria-label="Patient" className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        {sidebarGroups.map((group, index) => (
          <div key={group.label ?? index} className={cn(index > 0 && "mt-6")}>
            {group.label && <p className="mb-1 px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-accent-400/80">{group.label}</p>}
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
                        active ? "bg-accent-400 font-medium text-brand-950" : "text-white/75 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <Icon className={cn("size-[18px] shrink-0", active ? "text-brand-950" : "text-white/60 group-hover:text-white")} strokeWidth={active ? 2 : 1.75} />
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
        <div className="border-t border-white/10 p-3">
          <Link
            href="/settings"
            aria-current={accountActive ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl p-2 hover:bg-white/10", accountActive && "bg-white/10")}
          >
            <ProfileAvatar gender={user.profile?.gender} className="size-9 text-xl ring-0" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-white">{name}</span>
              <span className="block truncate text-xs text-white/60">View profile</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-white/60" />
          </Link>
        </div>
      )}
    </aside>
  );
}

/** One colour from the brand palette per tab: the icon is tinted with it, and the current tab fills with it. */
const tabColours: Record<string, { icon: string; pill: string }> = {
  "/dashboard": { icon: "text-accent-400", pill: "bg-accent-400" },
  "/search": { icon: "text-peach-200", pill: "bg-peach-200" },
  "/assistant": { icon: "text-olive-200", pill: "bg-olive-200" },
  "/bookings": { icon: "text-brand-200", pill: "bg-brand-200" },
  "/settings": { icon: "text-cream", pill: "bg-cream" },
};

function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Patient" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))] sm:px-4 lg:hidden">
      <ul className="pointer-events-auto mx-auto grid max-w-lg grid-cols-5 gap-1 rounded-[28px] bg-brand-950 p-1.5 shadow-[0_10px_30px_-8px_rgba(28,46,28,0.6)]">
        {tabItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          const colour = tabColours[item.href] ?? { icon: "text-accent-400", pill: "bg-accent-400" };
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-1 rounded-[22px] px-1 transition-colors duration-200",
                  active ? cn(colour.pill, "text-brand-950") : "text-white/70 hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon className={cn("size-[22px] shrink-0", !active && colour.icon)} strokeWidth={active ? 2.2 : 1.75} />
                <span className={cn("max-w-full truncate text-[11px] leading-none", active ? "font-semibold" : "font-medium")}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const immersive = immersivePrefixes.some((prefix) => (prefix.endsWith("/") ? pathname.startsWith(prefix) : isActive(pathname, prefix)));
  return (
    <div className="flex min-h-dvh bg-surface-muted">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <main id="main" className={cn("flex-1", !immersive && "pb-28 lg:pb-0")}>
          {children}
        </main>
      </div>
      {!immersive && <BottomTabs />}
    </div>
  );
}

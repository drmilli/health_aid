"use client";

import Link from "next/link";
import { useMemo } from "react";
import { EmptyState } from "@health-aid/ui";
import { InitialsAvatar } from "@/components/app/avatar";
import { BellIcon, SearchIcon } from "@/components/app/icons";
import { useSession } from "@/features/auth";
import { useBookings } from "@/features/bookings/bookings-provider";
import { ProviderCard } from "@/features/providers/provider-card";
import type { Provider } from "@/features/providers/types";
import { env } from "@/lib/env";
import { AssistantPrompt, CareRoutes, HealthSnapshot, MoreServices, NextAppointment, ScheduleList, SectionHeading, SetupCard, seeAll } from "./dashboard-widgets";

function greeting(): { hello: string; date: string } {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-NG", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(now));
  return {
    hello: hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening",
    date: new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" }).format(now),
  };
}

export function DashboardScreen({ providers, providersFailed }: { providers: Provider[]; providersFailed: boolean }) {
  const { session } = useSession();
  const user = session.status === "authenticated" ? session.user : null;
  const profile = user?.profile ?? null;
  const firstName = profile?.firstName;
  const fullName = profile ? `${profile.firstName} ${profile.lastName}` : (user?.email ?? "");
  const { hello, date } = useMemo(() => greeting(), []);
  const { bookings } = useBookings();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-5 sm:px-6 lg:px-10 lg:pt-10">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-text-muted">{date}</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-text lg:text-[32px]">
            {hello}{firstName ? `, ${firstName}` : ""}
          </h1>
        </div>
        <Link href="/notifications" aria-label="Notifications" className="relative grid size-11 shrink-0 place-items-center rounded-full bg-surface text-text ring-1 ring-border hover:bg-surface-muted">
          <BellIcon className="size-5" />
          {env.demoMode && <span className="absolute right-3 top-3 size-2 rounded-full bg-danger-600 ring-2 ring-surface" />}
        </Link>
        <Link href="/settings" aria-label="Profile" className="shrink-0 lg:hidden">
          <InitialsAvatar name={fullName} />
        </Link>
      </header>

      <form action="/search" role="search" className="mt-5">
        <label className="flex h-12 items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-border focus-within:ring-2 focus-within:ring-brand-500">
          <SearchIcon className="size-5 shrink-0 text-text-muted" />
          <span className="sr-only">Search doctors, specialties, tests or medicines</span>
          <input name="q" type="search" placeholder="Doctors, specialties, tests, medicines" className="h-full w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-text-muted" />
        </label>
      </form>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="min-w-0 space-y-8">
          <div className="lg:hidden"><NextAppointment bookings={bookings} /></div>
          <CareRoutes />
          <MoreServices />
          <ScheduleList bookings={bookings} />

          <section aria-labelledby="providers-heading">
            <SectionHeading id="providers-heading" title="Doctors on Health Aid" action={seeAll("/search")} />
            {providers.length ? (
              <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:gap-4">
                {providers.map((provider) => (
                  <li key={provider.id} className="w-[44%] shrink-0 snap-start sm:w-auto sm:[&:nth-child(n+4)]:hidden">
                    <ProviderCard provider={provider} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title={providersFailed ? "Couldn't load doctors" : "No doctors yet"}
                description={providersFailed ? "Check your connection and try again." : "Verified doctors will appear here as they join."}
              />
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <div className="hidden lg:block"><NextAppointment bookings={bookings} /></div>
          <AssistantPrompt />
          <SetupCard profile={profile} bookings={bookings} />
          <HealthSnapshot profile={profile} />
        </aside>
      </div>
    </div>
  );
}

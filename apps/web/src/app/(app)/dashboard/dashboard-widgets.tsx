"use client";

import Image from "next/image";
import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn } from "@health-aid/ui";
import type { UserProfile } from "@health-aid/types";
import {
  ArrowRight,
  BuildingIcon,
  CartIcon,
  AssistantIcon,
  CheckIcon,
  ChevronRight,
  EyeOffIcon,
  HeartIcon,
  PillIcon,
  VideoIcon,
} from "@/components/app/icons";
import type { Booking } from "@/features/bookings/bookings-provider";
import { sampleProviders } from "@/features/providers/api";
import { dayParts, formatLabels, timeLabel } from "@/features/providers/format";
import { env } from "@/lib/env";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;

const providerFor = (booking: Booking) => sampleProviders.find((item) => item.id === booking.providerId);
export const byDateTime = (a: Booking, b: Booking) => (a.date + a.time).localeCompare(b.date + b.time);

/** Today's date in Lagos as YYYY-MM-DD. */
function lagosToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

function relativeDay(isoDate: string): string {
  const days = Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${lagosToday()}T00:00:00Z`)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;
  return dayParts(isoDate).medium;
}

export function SectionHeading({ id, title, action }: { id: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 id={id} className="text-[17px] font-semibold tracking-tight text-text">{title}</h2>
      {action}
    </div>
  );
}

export const seeAll = (href: string, label = "See all") => (
  <Link href={href} className="text-sm font-medium text-brand-600 hover:text-brand-700">{label}</Link>
);

/* ------------------------------------------------------------ next appointment */

export function NextAppointment({ bookings }: { bookings: Booking[] }) {
  const next = bookings.filter((item) => item.status === "upcoming").sort(byDateTime)[0];
  const provider = next && providerFor(next);

  if (!next || !provider) {
    return (
      <section aria-labelledby="next-heading" className="rounded-[28px] bg-brand-900 p-5 text-white sm:p-6">
        <p id="next-heading" className="text-[13px] font-medium text-white/60">No upcoming visits</p>
        <p className="mt-1 text-xl font-semibold tracking-tight">Speak to a verified doctor</p>
        <p className="mt-1 text-sm text-white/70">Video, voice or chat, usually the same day.</p>
        <Link href="/search" className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand-900 hover:bg-brand-50">
          Book a consultation <ArrowRight className="size-4" />
        </Link>
      </section>
    );
  }

  const day = dayParts(next.date);
  return (
    <section aria-labelledby="next-heading" className="rounded-[28px] bg-brand-900 p-5 text-white sm:p-6">
      <div className="flex items-center justify-between text-[13px]">
        <p id="next-heading" className="font-medium text-white/60">Next appointment</p>
        <span className="rounded-full bg-white/10 px-2.5 py-1 font-medium text-white/90">{relativeDay(next.date)}</span>
      </div>

      <div className="mt-4 flex items-center gap-3.5">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-white/10 ring-2 ring-white/15">
          {provider.photo && <Image src={provider.photo} alt="" fill sizes="56px" className="object-cover object-top" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold tracking-tight">{provider.name}</p>
          <p className="truncate text-sm text-white/65">{provider.specialtyLabel}{next.forName ? ` · for ${next.forName.split(" ")[0]}` : ""}</p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-3 divide-x divide-white/10 rounded-2xl bg-white/[0.06] py-3 text-center">
        <div><dt className="text-[11px] text-white/50">Date</dt><dd className="mt-0.5 text-sm font-medium">{day.weekday} {day.day}</dd></div>
        <div><dt className="text-[11px] text-white/50">Time</dt><dd className="mt-0.5 text-sm font-medium">{timeLabel(next.time)}</dd></div>
        <div><dt className="text-[11px] text-white/50">Format</dt><dd className="mt-0.5 text-sm font-medium">{formatLabels[next.format]}</dd></div>
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Link href="/bookings" className="inline-flex h-11 items-center justify-center rounded-full text-sm font-medium text-white ring-1 ring-white/25 hover:bg-white/10">
          Manage
        </Link>
        <Link href={`/consult/${next.id}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-brand-900 hover:bg-brand-50">
          <VideoIcon className="size-4" />Join
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ care routes */

type PhotoRoute = { href: string; title: string; sub: string; image: string; position?: string; preview?: boolean };

const photoRoutes: PhotoRoute[] = [
  { href: "/search", title: "Talk to a doctor", sub: "Video, voice or chat", image: "/images/landing/service-telehealth.jpg", position: "object-[50%_60%]" },
  { href: "/labs", title: "Lab tests", sub: "Home or lab", image: "/images/landing/service-diagnostics.jpg", position: "object-[50%_25%]", preview: true },
  { href: "/facilities", title: "Clinics & hospitals", sub: "Verified, near you", image: "/images/landing/values-care.jpg", preview: true },
];

function PhotoCard({ route, large }: { route: PhotoRoute; large?: boolean }) {
  return (
    <Link
      href={route.href}
      className={cn(
        "group relative block overflow-hidden rounded-3xl bg-brand-100",
        large ? "aspect-[16/10] sm:aspect-auto sm:h-full sm:min-h-64" : "aspect-[4/5] sm:aspect-auto sm:h-full sm:min-h-64",
      )}
    >
      <Image src={route.image} alt="" fill sizes="(min-width: 1024px) 300px, 50vw" className={cn("object-cover transition duration-500 group-hover:scale-[1.03]", route.position)} />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
        <span>
          <span className={cn("block font-semibold leading-tight text-white", large ? "text-lg" : "text-[15px]")}>{route.title}</span>
          <span className="mt-0.5 block text-xs text-white/80">{route.sub}</span>
        </span>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/95 text-brand-900 transition group-hover:translate-x-0.5">
          <ArrowRight className="size-4" />
        </span>
      </span>
    </Link>
  );
}

export function CareRoutes() {
  const routes = photoRoutes.filter((route) => env.demoMode || !route.preview);
  const [first, ...rest] = routes;
  if (!first) return null;
  return (
    <section aria-labelledby="care-heading">
      <SectionHeading id="care-heading" title="Get care" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="col-span-2 sm:col-span-1"><PhotoCard route={first} large /></div>
        {rest.map((route) => <PhotoCard key={route.href} route={route} />)}
      </div>
    </section>
  );
}

type ListRoute = { href: string; title: string; sub: string; icon: Icon; preview?: boolean };

const listRoutes: ListRoute[] = [
  { href: "/consult/now", title: "See a doctor now", sub: "Join the next available queue", icon: VideoIcon, preview: true },
  { href: "/pharmacy", title: "Pharmacy", sub: "Medicines delivered or for pickup", icon: PillIcon, preview: true },
  { href: "/wellness", title: "Preventive & wellness", sub: "Screenings, vaccines, physio", icon: HeartIcon, preview: true },
  { href: "/shop", title: "Equipment", sub: "Monitors, mobility, supplies", icon: CartIcon, preview: true },
  { href: "/private-care", title: "Private care", sub: "Sexual and mental health, discreetly", icon: EyeOffIcon },
  { href: "/facilities", title: "Find a facility", sub: "Hospitals, labs and pharmacies", icon: BuildingIcon, preview: true },
];

export function MoreServices() {
  const routes = listRoutes.filter((route) => env.demoMode || !route.preview);
  return (
    <section aria-labelledby="more-heading">
      <SectionHeading id="more-heading" title="More services" />
      <ul className="overflow-hidden rounded-3xl bg-surface ring-1 ring-border sm:grid sm:grid-cols-2 sm:gap-px sm:bg-border">
        {routes.map(({ href, title, sub, icon: RouteIcon }, index) => (
          <li key={href} className={cn("bg-surface", index > 0 && "border-t border-border sm:border-0")}>
            <Link href={href} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface-muted">
              <RouteIcon className="size-[22px] shrink-0 text-brand-700" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium text-text">{title}</span>
                <span className="block truncate text-[13px] text-text-muted">{sub}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-text-muted/70" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------ assistant */

export function AssistantPrompt() {
  return (
    <section aria-labelledby="assistant-heading" className="rounded-3xl bg-surface p-5 ring-1 ring-border">
      <div className="flex items-start gap-3">
        <AssistantIcon className="mt-0.5 size-[22px] shrink-0 text-brand-700" />
        <div>
          <h2 id="assistant-heading" className="font-semibold text-text">Not sure where to start?</h2>
          <p className="mt-0.5 text-sm text-text-muted">Describe what&apos;s going on and we&apos;ll suggest the right kind of care.</p>
        </div>
      </div>
      <Link href="/assistant" className="mt-4 flex h-12 items-center justify-between gap-3 truncate rounded-2xl bg-surface-muted px-4 text-sm text-text-muted ring-1 ring-border hover:ring-brand-300">
        e.g. “Headache for three days”
        <ArrowRight className="size-4 text-brand-600" />
      </Link>
      <p className="mt-2.5 text-xs text-text-muted">Guidance only, not a diagnosis. In an emergency, go to the nearest hospital.</p>
    </section>
  );
}

/* ------------------------------------------------------------ schedule */

export function ScheduleList({ bookings }: { bookings: Booking[] }) {
  const upcoming = bookings.filter((item) => item.status === "upcoming").sort(byDateTime).slice(1, 4);
  const recent = bookings.filter((item) => item.status !== "upcoming").sort(byDateTime).reverse().slice(0, 3);
  if (!upcoming.length && !recent.length) return null;

  const row = (booking: Booking, muted: boolean) => {
    const provider = providerFor(booking);
    const day = dayParts(booking.date);
    return (
      <li key={booking.id}>
        <Link href={booking.status === "completed" ? `/consult/${booking.id}/summary` : "/bookings"} className="flex items-center gap-3.5 px-4 py-3 hover:bg-surface-muted">
          <span className={cn("w-11 shrink-0 text-center", muted && "opacity-60")}>
            <span className="block text-[11px] font-medium uppercase tracking-wide text-text-muted">{day.weekday}</span>
            <span className="block text-lg font-semibold leading-tight text-text">{day.day}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium text-text">{provider?.name ?? "Consultation"}</span>
            <span className="block truncate text-[13px] text-text-muted">
              {booking.status === "cancelled" ? "Cancelled" : booking.status === "completed" ? "Completed · view summary" : `${timeLabel(booking.time)} · ${formatLabels[booking.format]}`}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-text-muted/70" />
        </Link>
      </li>
    );
  };

  return (
    <section aria-labelledby="schedule-heading">
      <SectionHeading id="schedule-heading" title="Visits" action={seeAll("/bookings", "All bookings")} />
      <div className="overflow-hidden rounded-3xl bg-surface ring-1 ring-border">
        {upcoming.length > 0 && (
          <>
            <p className="px-4 pt-3 text-xs font-medium text-text-muted">Also coming up</p>
            <ul className="divide-y divide-border">{upcoming.map((item) => row(item, false))}</ul>
          </>
        )}
        {recent.length > 0 && (
          <>
            <p className={cn("px-4 pt-3 text-xs font-medium text-text-muted", upcoming.length > 0 && "border-t border-border")}>Recent</p>
            <ul className="divide-y divide-border">{recent.map((item) => row(item, true))}</ul>
          </>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ health snapshot */

function ageFrom(dateOfBirth: string): number | null {
  const birth = new Date(`${dateOfBirth}T00:00:00Z`);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  if (now.getUTCMonth() < birth.getUTCMonth() || (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())) age--;
  return age;
}

function Facts({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-sm text-text-muted">{label}</dt>
      {/* Empty means nothing recorded, not that the patient has none. */}
      <dd className="text-right text-sm font-medium text-text">{items.length ? items.join(", ") : <span className="font-normal text-text-muted">None recorded</span>}</dd>
    </div>
  );
}

export function HealthSnapshot({ profile }: { profile: UserProfile | null }) {
  const age = profile?.dateOfBirth ? ageFrom(profile.dateOfBirth) : null;
  return (
    <section aria-labelledby="health-heading" className="rounded-3xl bg-surface p-5 ring-1 ring-border">
      <div className="flex items-center justify-between">
        <h2 id="health-heading" className="font-semibold text-text">Health profile</h2>
        <Link href="/settings/personal" className="text-sm font-medium text-brand-600">Edit</Link>
      </div>
      <dl className="mt-2 divide-y divide-border">
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-sm text-text-muted">Age · City</dt>
          <dd className="text-sm font-medium text-text">{age ?? "—"} · {profile?.city ?? "—"}</dd>
        </div>
        <Facts label="Allergies" items={profile?.allergies ?? []} />
        <Facts label="Conditions" items={profile?.chronicConditions ?? []} />
      </dl>
      <p className="mt-2 text-xs text-text-muted">Self-reported. Shared with a doctor only for a visit you book.</p>
    </section>
  );
}

/* ------------------------------------------------------------ setup */

export function SetupCard({ profile, bookings }: { profile: UserProfile | null; bookings: Booking[] }) {
  const steps = [
    { label: "Add your date of birth and city", done: Boolean(profile?.dateOfBirth && profile?.city), href: "/settings/personal" },
    { label: "Verify your phone number", done: Boolean(profile?.phoneVerified), href: "/settings/personal" },
    { label: "Book your first consultation", done: bookings.length > 0, href: "/search" },
    { label: "Add a family member", done: false, href: "/family" },
  ];
  const doneCount = steps.filter((step) => step.done).length;
  if (doneCount === steps.length) return null;

  return (
    <section aria-labelledby="setup-heading" className="rounded-3xl bg-surface p-5 ring-1 ring-border">
      <div className="flex items-center justify-between">
        <h2 id="setup-heading" className="font-semibold text-text">Finish setting up</h2>
        <span className="text-sm tabular-nums text-text-muted">{doneCount} of {steps.length}</span>
      </div>
      <div className="mt-3 flex gap-1" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={steps.length} aria-label="Setup progress">
        {steps.map((step) => <span key={step.label} className={cn("h-1 flex-1 rounded-full", step.done ? "bg-brand-600" : "bg-border")} />)}
      </div>
      <ul className="mt-3">
        {steps.map((step) => (
          <li key={step.label}>
            <Link href={step.href} className="flex items-center gap-3 py-2 text-sm">
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", step.done ? "bg-brand-600 text-white" : "ring-[1.5px] ring-inset ring-border")}>
                {step.done && <CheckIcon className="size-3" />}
              </span>
              <span className={cn("flex-1", step.done ? "text-text-muted line-through decoration-text-muted/40" : "text-text")}>{step.label}</span>
              {!step.done && <ChevronRight className="size-4 text-text-muted/70" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

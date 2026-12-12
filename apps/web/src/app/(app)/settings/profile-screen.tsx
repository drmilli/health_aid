"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ComponentType, type SVGProps } from "react";
import { walletApi } from "@health-aid/types";
import { formatNaira } from "@health-aid/ui";
import { ProfileAvatar } from "@/components/app/avatar";
import {
  ArrowUpRight,
  BellIcon,
  BookIcon,
  CartIcon,
  ChevronRight,
  FlaskIcon,
  FolderIcon,
  GlobeIcon,
  HelpIcon,
  LockIcon,
  LogoutIcon,
  MapPinIcon,
  PackageIcon,
  PhoneIcon,
  PillIcon,
  ReceiptIcon,
  ShieldCheck,
  SparklesIcon,
  StethoscopeIcon,
  UserIcon,
  UsersIcon,
} from "@/components/app/icons";
import { isAvailable } from "@/components/app/nav-items";
import { useSession } from "@/features/auth";
import { useBookings } from "@/features/bookings/bookings-provider";
import { apiClient } from "@/lib/api";

type Row = { href: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; tint: string };

const allGroups: { title: string; rows: Row[] }[] = [
  {
    title: "Account",
    rows: [
      { href: "/settings/personal", label: "Personal & health information", icon: UserIcon, tint: "bg-accent-300" },
      { href: "/records", label: "Health records", icon: FolderIcon, tint: "bg-olive-200" },
      { href: "/family", label: "Family & dependants", icon: UsersIcon, tint: "bg-peach-200" },
      { href: "/wallet", label: "Wallet, payments & receipts", icon: ReceiptIcon, tint: "bg-brand-100" },
      { href: "/orders", label: "Orders", icon: PackageIcon, tint: "bg-olive-100" },
    ],
  },
  {
    title: "Services",
    rows: [
      { href: "/pharmacy", label: "Pharmacy", icon: PillIcon, tint: "bg-peach-200" },
      { href: "/labs", label: "Labs & imaging", icon: FlaskIcon, tint: "bg-sky-100" },
      { href: "/equipment", label: "Medical equipment & supplies", icon: CartIcon, tint: "bg-olive-200" },
      { href: "/hygiene", label: "Fumigation & hygiene", icon: SparklesIcon, tint: "bg-accent-300" },
    ],
  },
  {
    title: "Preferences",
    rows: [
      { href: "/notifications", label: "Notifications", icon: BellIcon, tint: "bg-peach-200" },
      { href: "/settings/privacy", label: "Privacy & consent", icon: LockIcon, tint: "bg-accent-300" },
      { href: "/settings/language", label: "Language & accessibility", icon: GlobeIcon, tint: "bg-olive-200" },
    ],
  },
  {
    title: "Help",
    rows: [
      { href: "/support", label: "Help & support", icon: HelpIcon, tint: "bg-brand-100" },
      { href: "/learn", label: "Guides", icon: BookIcon, tint: "bg-peach-200" },
    ],
  },
];

const groups = allGroups
  .map((group) => ({ ...group, rows: group.rows.filter((row) => isAvailable(row.href)) }))
  .filter((group) => group.rows.length > 0);

const wallet = walletApi(apiClient);

/** "+2348012345678" → "+234 801 234 5678"; anything else is shown as typed. */
export function formatPhone(raw: string): string {
  const compact = raw.replace(/[\s-]/g, "");
  const ng = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(compact);
  if (ng) return `+234 ${ng[1]} ${ng[2]} ${ng[3]}`;
  const local = /^0(\d{3})(\d{3})(\d{4})$/.exec(compact);
  if (local) return `0${local[1]} ${local[2]} ${local[3]}`;
  return raw.trim();
}

/** Short naira amount for a small tile: ₦950, ₦23.6k, ₦1.2m. */
function compactNaira(kobo: number): string {
  const naira = kobo / 100;
  if (naira < 10_000) return formatNaira(Math.round(naira) * 100).replace(/\.00$/, "");
  if (naira < 1_000_000) return `₦${(naira / 1000).toFixed(naira < 100_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `₦${(naira / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

function useWalletBalance(): number | null | "error" {
  const [balance, setBalance] = useState<number | null | "error">(null);
  useEffect(() => {
    let active = true;
    wallet
      .history(0)
      .then((page) => active && setBalance(page.balanceMinor))
      .catch(() => active && setBalance("error"));
    return () => {
      active = false;
    };
  }, []);
  return balance;
}

function Stat({ value, label, href }: { value: string; label: string; href: string }) {
  return (
    <Link
      href={href}
      className="flex min-w-0 flex-col items-center rounded-3xl bg-white px-2 py-3.5 text-center shadow-[0_1px_0_rgba(31,45,29,0.04),0_8px_20px_-12px_rgba(31,45,29,0.25)] ring-1 ring-border/70 transition hover:-translate-y-0.5"
    >
      <span className="w-full truncate font-display text-[26px] font-semibold leading-none text-text">{value}</span>
      <span className="mt-1.5 text-xs text-text-muted">{label}</span>
    </Link>
  );
}

export function ProfileScreen() {
  const { session, signOut } = useSession();
  const { bookings, loading } = useBookings();
  const balance = useWalletBalance();
  const router = useRouter();
  if (session.status !== "authenticated") return null;
  const { user } = session;
  const profile = user.profile;
  const name = profile ? `${profile.firstName} ${profile.lastName}`.trim() : user.email;

  const upcoming = bookings.filter((b) => b.status === "upcoming").length;
  const completed = bookings.filter((b) => b.status === "completed").length;
  const walletValue = balance === null ? "…" : balance === "error" ? "–" : compactNaira(balance);

  async function handleSignOut() {
    await signOut();
    router.replace("/sign-in");
  }

  return (
    <div className="min-h-full bg-gradient-to-b from-brand-50 via-surface-muted to-surface-muted">
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-4 lg:px-10 lg:pt-10">
        <header className="flex items-center justify-between">
          <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-text lg:text-[40px]">Profile</h1>
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="grid size-12 place-items-center rounded-full bg-white text-text shadow-[0_6px_18px_-10px_rgba(31,45,29,0.45)] ring-1 ring-border/70 hover:bg-brand-50"
          >
            <BellIcon className="size-[22px]" />
          </Link>
        </header>

        {/* Avatar sits on the card's top edge. */}
        <div className="relative z-10 mt-4 flex justify-center">
          <div className="rounded-full bg-white/60 p-2 ring-1 ring-white shadow-[0_0_0_10px_rgba(255,255,255,0.35)]">
            <ProfileAvatar gender={profile?.gender} className="size-24 text-[52px] ring-4 ring-white" />
          </div>
        </div>

        <section className="-mt-12 rounded-[32px] bg-white/80 px-5 pb-5 pt-16 shadow-[0_20px_50px_-30px_rgba(31,45,29,0.45)] ring-1 ring-white backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xl font-semibold text-text">{name}</p>
              <p className="truncate text-sm text-text-muted">{user.email}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-950 px-3 py-1.5 text-xs font-semibold text-white">
              <ShieldCheck className="size-3.5 text-accent-300" /> Patient
            </span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <Stat value={loading ? "…" : String(upcoming)} label="Upcoming" href="/bookings" />
            <Stat value={loading ? "…" : String(completed)} label="Visits" href="/bookings" />
            <Stat value={walletValue} label="Wallet" href="/wallet" />
          </div>

          <Link
            href="/search"
            className="group mt-4 flex items-center gap-3 rounded-3xl bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 p-3.5 pl-4 text-white"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/10">
              <StethoscopeIcon className="size-5 text-accent-300" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">See a clinician</span>
              <span className="block truncate text-xs text-white/70">Book in a few taps.</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-400 px-4 py-2 text-sm font-semibold text-brand-950 transition group-hover:bg-accent-300">
              Book <ArrowUpRight className="size-4" />
            </span>
          </Link>

          {profile && (
            <dl className="mt-4 divide-y divide-border/70 rounded-3xl bg-surface-muted/80 ring-1 ring-border/60">
              <div className="flex items-center gap-3 px-4 py-3">
                <PhoneIcon className="size-5 shrink-0 text-brand-700" />
                <dt className="sr-only">Phone</dt>
                <dd className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium tabular-nums text-text">
                    {profile.phoneNumber ? formatPhone(profile.phoneNumber) : "No phone number"}
                  </span>
                </dd>
                {profile.phoneNumber && !profile.phoneVerified && (
                  <span className="shrink-0 rounded-full bg-peach-200 px-2.5 py-0.5 text-[11px] font-medium text-sun-800">Not verified</span>
                )}
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <MapPinIcon className="size-5 shrink-0 text-brand-700" />
                <dt className="sr-only">City</dt>
                <dd className="min-w-0 flex-1 truncate text-[15px] font-medium text-text">{profile.city ?? "City not set"}</dd>
                <Link href="/settings/personal" className="shrink-0 text-xs font-semibold text-brand-700 hover:underline">
                  Edit
                </Link>
              </div>
            </dl>
          )}
        </section>

        <div className="mt-5 space-y-5">
          {groups.map((group) => (
            <section key={group.title}>
              <h2 className="mb-2 px-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">{group.title}</h2>
              <ul className="divide-y divide-border/70 overflow-hidden rounded-[28px] bg-white/80 shadow-[0_16px_40px_-30px_rgba(31,45,29,0.45)] ring-1 ring-white backdrop-blur-xl">
                {group.rows.map((row) => {
                  const Icon = row.icon;
                  return (
                    <li key={row.label}>
                      <Link href={row.href} className="flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-brand-50/70">
                        <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${row.tint}`}>
                          <Icon className="size-5 text-brand-900" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-text">{row.label}</span>
                        <ChevronRight className="size-5 shrink-0 text-text" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex w-full items-center justify-center gap-2 rounded-[28px] bg-white/80 py-4 text-sm font-semibold text-danger-600 ring-1 ring-white hover:bg-danger-50"
          >
            <LogoutIcon className="size-5" /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

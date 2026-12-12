"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { ProfileAvatar } from "@/components/app/avatar";
import { BellIcon, BookIcon, ChevronRight, FolderIcon, GlobeIcon, HelpIcon, LockIcon, LogoutIcon, PackageIcon, ReceiptIcon, UserIcon, UsersIcon } from "@/components/app/icons";
import { isAvailable } from "@/components/app/nav-items";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";

type Row = { href: string; label: string; detail?: string; icon: ComponentType<SVGProps<SVGSVGElement>> };

const allGroups: { title: string; rows: Row[] }[] = [
  {
    title: "Account",
    rows: [
      { href: "/settings/personal", label: "Personal & health information", icon: UserIcon },
      { href: "/records", label: "Health records", icon: FolderIcon },
      { href: "/family", label: "Family & dependants", icon: UsersIcon },
      { href: "/wallet", label: "Wallet, payments & receipts", icon: ReceiptIcon },
      { href: "/orders", label: "Orders", icon: PackageIcon },
    ],
  },
  {
    title: "Preferences",
    rows: [
      { href: "/notifications", label: "Notifications", icon: BellIcon },
      { href: "/settings/privacy", label: "Privacy & consent", icon: LockIcon },
      { href: "/settings/language", label: "Language & accessibility", icon: GlobeIcon },
    ],
  },
  {
    title: "Help",
    rows: [
      { href: "/support", label: "Help & support", icon: HelpIcon },
      { href: "/learn", label: "Guides", icon: BookIcon },
    ],
  },
];

const groups = allGroups.map((group) => ({ ...group, rows: group.rows.filter((row) => isAvailable(row.href)) }));

export function ProfileScreen() {
  const { session, signOut } = useSession();
  const router = useRouter();
  if (session.status !== "authenticated") return null;
  const { user } = session;
  const profile = user.profile;
  const name = profile ? `${profile.firstName} ${profile.lastName}` : user.email;

  async function handleSignOut() {
    await signOut();
    router.replace("/sign-in");
  }

  return (
    <div className="mx-auto w-full max-w-3xl lg:px-10 lg:pt-10">
      <ScreenHeader title="Profile" />
      <div className="space-y-5 px-4 lg:px-0">
        <section className="relative overflow-hidden rounded-3xl bg-brand-900 p-6 text-white">
          <div className="relative flex items-center gap-4">
            <ProfileAvatar gender={profile?.gender} className="size-16 text-4xl ring-4 ring-white/20" />
            <div className="min-w-0">
              <p className="truncate text-xl font-semibold">{name}</p>
              <p className="truncate text-sm text-white/80">{user.email}</p>
            </div>
          </div>
          {profile && (
            <dl className="relative mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-white/10 p-3">
                <dt className="text-xs text-white/70">Phone</dt>
                <dd className="mt-0.5 font-medium">{profile.phoneNumber}</dd>
                {!profile.phoneVerified && <dd className="text-[11px] text-white/60">Not verified</dd>}
              </div>
              <div className="rounded-2xl bg-white/10 p-3">
                <dt className="text-xs text-white/70">City</dt>
                <dd className="mt-0.5 font-medium">{profile.city ?? "Not set"}</dd>
              </div>
            </dl>
          )}
        </section>

        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-text-muted">{group.title}</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-surface ring-1 ring-border">
              {group.rows.map((row) => {
                const Icon = row.icon;
                return (
                  <li key={row.label}>
                    <Link href={row.href} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface-muted">
                      <Icon className="size-[22px] shrink-0 text-brand-700" />
                      <span className="flex-1 text-[15px] text-text">{row.label}</span>
                      {row.detail && <span className="text-xs text-text-muted">{row.detail}</span>}
                      <ChevronRight className="size-4 text-text-muted" />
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
          className="flex w-full items-center justify-center gap-2 rounded-3xl bg-surface py-4 text-sm font-semibold text-danger-600 ring-1 ring-border hover:bg-danger-50"
        >
          <LogoutIcon className="size-5" /> Sign out
        </button>
      </div>
    </div>
  );
}

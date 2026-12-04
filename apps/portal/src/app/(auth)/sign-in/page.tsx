import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@health-aid/ui";
import { ArrowRight, BuildingIcon, CheckIcon, InfoIcon, LockIcon, ShieldCheck, StethoscopeIcon } from "@health-aid/ui/icons";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Staff sign in" };

const demos = [
  { href: "/partner", label: "Partner", detail: "Hospitals, labs, pharmacies and vendors", icon: BuildingIcon },
  { href: "/provider", label: "Provider", detail: "Doctors, counsellors, nurses and therapists", icon: StethoscopeIcon },
  { href: "/admin", label: "Admin", detail: "Verification, finance, moderation and audit", icon: LockIcon },
];

const promises = [
  "Every partner and clinician is verified before going live",
  "Patient records open only with the patient's consent",
  "Every staff action is written to the audit log",
];

const field = "h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-text outline-none placeholder:text-text-muted/70 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-surface-muted";

export default function StaffSignInPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Form side */}
      <div className="flex flex-col px-6 py-8 sm:px-10 lg:px-16">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-medium text-text-muted ring-1 ring-border">Portal</span>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <h1 className="text-[28px] font-semibold tracking-tight text-text">Sign in to your workspace</h1>
          <p className="mt-2 text-sm text-text-muted">For verified partners, clinicians and Health Aid staff. Patients sign in on the Health Aid app.</p>

          <div className="mt-6 flex gap-2.5 rounded-xl bg-info-50 px-3.5 py-3 text-sm text-info-700">
            <InfoIcon className="mt-0.5 size-4 shrink-0" />
            <p><span className="font-medium">Not available yet.</span> Staff sign-in with multi-factor authentication is still being built.</p>
          </div>

          <form aria-describedby="signin-status" className="mt-6">
            <fieldset disabled className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-text">Work email</span>
                <input type="email" name="email" autoComplete="username" placeholder="you@organisation.com" className={field} />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-text">Password<span className="font-normal text-text-muted">Forgot password?</span></span>
                <input type="password" name="password" autoComplete="current-password" placeholder="••••••••" className={field} />
              </label>
              <button type="submit" className="flex h-11 w-full items-center justify-center rounded-xl bg-brand-900 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
                Continue
              </button>
              <p id="signin-status" className="flex items-center justify-center gap-1.5 text-xs text-text-muted">
                <ShieldCheck className="size-3.5" />You&apos;ll confirm with a one-time code on every sign-in.
              </p>
            </fieldset>
          </form>

          {env.demoMode && (
            <section aria-labelledby="demo-heading" className="mt-10">
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <h2 id="demo-heading" className="text-xs font-medium text-text-muted">Or explore a demo workspace</h2>
                <span className="h-px flex-1 bg-border" />
              </div>
              <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                {demos.map(({ href, label, detail, icon: Icon }) => (
                  <li key={href}>
                    <Link href={href} className="group flex h-full items-center gap-3 rounded-xl p-3 ring-1 ring-border transition hover:bg-surface-muted hover:ring-brand-300 sm:flex-col sm:items-start sm:gap-2">
                      <Icon className="size-5 shrink-0 text-brand-700" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 text-sm font-semibold text-text">{label}<ArrowRight className="size-3.5 text-text-muted transition group-hover:translate-x-0.5" /></span>
                        <span className="mt-0.5 block text-xs leading-snug text-text-muted">{detail}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-center text-xs text-text-muted">Sample data only. Nothing you do in a demo is saved.</p>
            </section>
          )}
        </div>

        <p className="text-xs text-text-muted">Health Aid is not an emergency service.</p>
      </div>

      {/* Brand side */}
      <aside className="relative hidden overflow-hidden bg-brand-900 lg:block">
        <Image src="/images/sign-in.jpg" alt="" fill priority sizes="50vw" className="object-cover opacity-80" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/55 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white xl:p-16">
          <p className="text-sm font-medium text-white/70">Health Aid Portal</p>
          <p className="mt-3 max-w-md text-[32px] font-semibold leading-[1.15] tracking-tight">One place to run verified care, from bookings to results.</p>
          <ul className="mt-8 space-y-3">
            {promises.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white/15"><CheckIcon className="size-3" /></span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

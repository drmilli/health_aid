import type { Metadata } from "next";
import Image from "next/image";
import { Logo } from "@health-aid/ui";
import { CheckIcon } from "@health-aid/ui/icons";
import { StaffSignIn } from "./staff-sign-in";

export const metadata: Metadata = { title: "Staff sign in" };

const promises = [
  "Every partner and clinician is verified before going live",
  "Patient records open only with the patient's consent",
  "Every staff action is written to the audit log",
];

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

          <StaffSignIn />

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

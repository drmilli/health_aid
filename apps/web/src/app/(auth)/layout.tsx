import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@health-aid/ui";
import { CheckIcon } from "@/components/app/icons";

/** Signed-in and sign-in pages stay out of search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

const benefits = ["Verified doctors, hospitals and labs", "Video, voice or chat consultations", "Records that stay private unless you share them"];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-16 lg:py-8">
        <Link href="/" aria-label="Health Aid home" className="w-fit">
          <Logo />
        </Link>
        <main id="main" className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          {children}
        </main>
        <p className="text-center text-xs text-text-muted lg:text-left">Health Aid is not an emergency service. In an emergency, go to the nearest hospital.</p>
      </div>

      <aside className="relative hidden lg:block">
        <div className="sticky top-0 h-dvh p-4">
          <div className="relative h-full overflow-hidden rounded-[28px] bg-brand-900">
            <Image src="/images/landing/hero.jpg" alt="" fill priority sizes="50vw" className="object-cover object-[62%_30%]" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-10 text-white xl:p-14">
              <p className="max-w-md font-[family-name:var(--font-display)] text-5xl font-medium leading-[1.05]">Care you can <em className="font-normal italic text-accent-400">trust</em>, wherever you are.</p>
              <ul className="mt-7 space-y-3">
                {benefits.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-white/90">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent-400 text-brand-950"><CheckIcon className="size-3" /></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@health-aid/ui";
import { LandingImage } from "@/features/marketing/landing-image";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-2">
      {/* Phones: photo header like a native welcome screen. Desktop: left half. */}
      <LandingImage
        file="hero.jpg"
        alt="A father and his young son laughing together outdoors"
        tone="sky"
        position="62% 30%"
        priority
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="h-[34dvh] min-h-[240px] rounded-b-[36px] lg:sticky lg:top-0 lg:m-4 lg:h-[calc(100dvh-2rem)] lg:rounded-[32px]"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/85 via-brand-900/30 to-brand-900/20" />
        <div className="relative flex h-full flex-col justify-between p-6 lg:p-10">
          <Link href="/" aria-label="Health Aid home" className="w-fit">
            <Logo variant="light" />
          </Link>
          <div className="text-white">
            <p className="max-w-md text-2xl font-semibold leading-tight sm:text-3xl lg:text-5xl">Find verified hospitals &amp; doctors near you</p>
            <p className="mt-3 hidden max-w-md text-white/80 lg:block">
              Book, consult and keep your health records together, in one trusted place.
            </p>
          </div>
        </div>
      </LandingImage>
      <main id="main" className="flex justify-center px-5 pb-10 pt-8 lg:items-center lg:px-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}

import Link from "next/link";
import { hero } from "./content";
import { ArrowRight, Check, Shield } from "./icons";
import { LandingImage } from "./landing-image";
import { SiteHeader } from "./site-header";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="px-3 pt-3 sm:px-4 sm:pt-4">
      <LandingImage
        file="hero.jpg"
        alt="A father and his young son laughing together outdoors"
        tone="sky"
        position="62% 35%"
        priority
        hintClassName="bottom-3 left-1/2 -translate-x-1/2"
        className="min-h-[640px] rounded-[28px] lg:min-h-[720px]"
      >
        {/* Legibility wash over the photo. */}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-900/70 via-brand-900/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-brand-900/60 to-transparent" />

        <div className="relative flex min-h-[640px] flex-col lg:min-h-[720px]">
          <SiteHeader variant="overlay" />

          <div className="flex flex-1 flex-col justify-between gap-10 px-5 pb-8 pt-10 sm:px-8 lg:pt-16">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/15 py-1.5 pl-1.5 pr-4 text-xs font-medium text-white backdrop-blur-md">
                <span className="grid size-6 place-items-center rounded-full bg-white text-brand-600">
                  <Shield className="size-3.5" />
                </span>
                {hero.badge}
              </p>
              <h1 id="hero-title" className="mt-6 text-4xl font-medium leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {hero.title}
              </h1>
              <Link
                href={hero.cta.href}
                className="group mt-8 inline-flex items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-sm font-medium text-brand-900 shadow-sm transition hover:bg-brand-50"
              >
                {hero.cta.label}
                <span className="grid size-8 place-items-center rounded-full bg-brand-600 text-white transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="size-4" />
                </span>
              </Link>
            </div>

            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-sm text-white">
                <h2 className="text-lg font-medium">{hero.blurbTitle}</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{hero.blurb}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:w-[460px]">
                <div className="rounded-3xl border border-white/30 bg-white/15 p-5 text-white backdrop-blur-md">
                  <p className="text-xs text-white/80">{hero.stat.label}</p>
                  <p className="mt-6 text-5xl font-medium tracking-tight">{hero.stat.value}</p>
                  <p className="mt-3 text-xs leading-relaxed text-white/80">{hero.stat.detail}</p>
                </div>
                <ul className="grid grid-cols-2 gap-2 rounded-3xl border border-white/30 bg-white/15 p-3 backdrop-blur-md">
                  {hero.pills.map((pill, index) => (
                    <li
                      key={pill}
                      className={
                        index === 1
                          ? "flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-xs font-medium text-brand-700 shadow-sm"
                          : "flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/30 py-3 text-xs text-white"
                      }
                    >
                      <Check className="size-4" />
                      {pill}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </LandingImage>
    </section>
  );
}

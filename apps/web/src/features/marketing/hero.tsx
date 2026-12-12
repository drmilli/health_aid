import { hero } from "./content";
import { Headline } from "./headline";
import { Check, Shield } from "./icons";
import { LandingImage } from "./landing-image";
import { PillLink } from "./pill-link";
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
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/75 via-brand-950/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-brand-950/70 to-transparent" />

        <div className="relative flex min-h-[640px] flex-col lg:min-h-[720px]">
          <SiteHeader variant="overlay" />

          <div className="flex flex-1 flex-col justify-between gap-10 px-5 pb-8 pt-10 sm:px-8 lg:pt-16">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-brand-950/60 py-1.5 pl-1.5 pr-4 font-mono text-xs uppercase tracking-[0.08em] text-accent-400 ring-1 ring-accent-400/30 backdrop-blur">
                <span className="grid size-6 place-items-center rounded-full bg-accent-400 text-brand-950">
                  <Shield className="size-3.5" />
                </span>
                {hero.badge}
              </p>
              <h1 id="hero-title" className="mt-6 text-5xl font-medium leading-[1.02] text-white sm:text-6xl lg:text-7xl">
                <Headline text={hero.title} accentClassName="text-accent-400" />
              </h1>
              <PillLink href={hero.cta.href} className="mt-8">{hero.cta.label}</PillLink>
            </div>

            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-sm text-white">
                <h2 className="text-2xl font-medium">{hero.blurbTitle}</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{hero.blurb}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:w-[460px]">
                <div className="rounded-2xl bg-brand-950/70 p-5 text-white ring-1 ring-white/15 backdrop-blur">
                  <p className="font-mono text-xs uppercase tracking-[0.08em] text-white/80">{hero.stat.label}</p>
                  <p className="mt-6 font-[family-name:var(--font-display)] text-6xl font-medium text-accent-400">{hero.stat.value}</p>
                  <p className="mt-3 text-xs leading-relaxed text-white/80">{hero.stat.detail}</p>
                </div>
                <ul className="grid grid-cols-2 gap-2 rounded-2xl bg-brand-950/70 p-3 ring-1 ring-white/15 backdrop-blur">
                  {hero.pills.map((pill, index) => (
                    <li
                      key={pill}
                      className={
                        index === 1
                          ? "flex flex-col items-center justify-center gap-1.5 rounded-xl bg-accent-400 py-3 text-xs font-medium text-brand-950"
                          : "flex flex-col items-center justify-center gap-1.5 rounded-xl py-3 text-xs text-white ring-1 ring-white/20"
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

import { about } from "./content";
import { Eyebrow } from "./eyebrow";
import { Heart, Shield } from "./icons";
import { LandingImage } from "./landing-image";

const icons = { heart: Heart, shield: Shield };

/** Soft dotted field standing in for the decorative particle graphic. */
function DotField() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute -left-10 top-0 h-[420px] w-[520px] text-brand-300 opacity-60" viewBox="0 0 520 420">
      <defs>
        <pattern id="about-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="currentColor" />
        </pattern>
        <radialGradient id="about-fade" cx="0.55" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="about-mask">
          <rect width="520" height="420" fill="url(#about-fade)" />
        </mask>
      </defs>
      <rect width="520" height="420" fill="url(#about-dots)" mask="url(#about-mask)" />
    </svg>
  );
}

export function AboutSection() {
  return (
    <section aria-labelledby="about-title" className="relative mx-auto max-w-7xl overflow-hidden px-4 py-24 sm:px-6">
      <DotField />
      <div className="relative grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Eyebrow>{about.eyebrow}</Eyebrow>
        </div>
        <LandingImage
          file="about-portrait.jpg"
          alt="A smiling doctor in a white coat"
          tone="soft"
          position="50% 15%"
          sizes="(min-width: 1024px) 200px, 50vw"
          className="aspect-[4/5] w-44 rounded-2xl shadow-lg lg:col-span-2 lg:w-full"
        />
        <h2 id="about-title" className="text-2xl font-normal leading-snug tracking-tight text-text sm:text-3xl lg:col-span-7">
          {about.statement}
        </h2>
      </div>

      <div className="relative mt-14 grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <p className="inline-block rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text">Our reach</p>
          <p className="mt-6 text-5xl font-medium tracking-tight text-brand-600">{about.impact.value}</p>
          <p className="mt-2 text-sm text-text-muted">{about.impact.label}</p>
          <ul className="mt-4 flex max-w-xs flex-wrap gap-1.5">
            {about.impact.items.map((item) => (
              <li key={item} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-700">{item}</li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
          {about.features.map((feature) => {
            const Icon = icons[feature.icon];
            return (
              <article key={feature.title} className="rounded-3xl bg-brand-50/80 p-2">
                <div className="flex items-center justify-between p-3">
                  <span className="grid size-10 place-items-center rounded-full bg-brand-600 text-white">
                    <Icon className="size-5" />
                  </span>
                  <span className="rounded-full bg-surface px-3 py-1.5 text-xs text-brand-700 shadow-sm">{feature.tag}</span>
                </div>
                <h3 className="px-3 pb-3 pt-2 text-base font-medium text-brand-700">{feature.title}</h3>
                <p className="rounded-2xl bg-surface p-4 text-sm leading-relaxed text-text-muted">{feature.body}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

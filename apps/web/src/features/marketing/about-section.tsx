import { about } from "./content";
import { Eyebrow } from "./eyebrow";
import { Heart, Shield } from "./icons";
import { LandingImage } from "./landing-image";

const icons = { heart: Heart, shield: Shield };

export function AboutSection() {
  return (
    <section aria-labelledby="about-title" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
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
          className="aspect-[4/5] w-44 rounded-2xl lg:col-span-2 lg:w-full"
        />
        <h2 id="about-title" className="text-2xl font-normal leading-snug tracking-tight text-text sm:text-3xl lg:col-span-7">
          {about.statement}
        </h2>
      </div>

      <div className="relative mt-14 grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <p className="inline-block rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text">Our reach</p>
          <p className="mt-6 text-5xl font-medium tracking-tight text-brand-900">{about.impact.items.length}</p>
          <p className="mt-2 text-sm text-text-muted">{about.impact.label}</p>
          <ul className="mt-4 flex max-w-xs flex-wrap gap-1.5">
            {about.impact.items.map((item) => (
              <li key={item} className="rounded-full px-2.5 py-1 text-xs text-text ring-1 ring-border">{item}</li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
          {about.features.map((feature) => {
            const Icon = icons[feature.icon];
            return (
              <article key={feature.title} className="rounded-3xl bg-[#eef3f6] p-2">
                <div className="flex items-center justify-between p-3">
                  <Icon className="size-6 text-brand-700" />
                  <span className="rounded-full bg-surface px-3 py-1.5 text-xs text-text">{feature.tag}</span>
                </div>
                <h3 className="px-3 pb-3 pt-2 text-base font-semibold text-text">{feature.title}</h3>
                <p className="rounded-2xl bg-surface p-4 text-sm leading-relaxed text-text-muted">{feature.body}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { services } from "./content";
import { Eyebrow } from "./eyebrow";
import { Headline } from "./headline";
import { PillLink } from "./pill-link";
import { LandingImage } from "./landing-image";

export function ServicesSection() {
  return (
    <section id="services" aria-labelledby="services-title" className="mx-auto max-w-7xl scroll-mt-8 px-4 py-24 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
        <div>
          <Eyebrow>{services.eyebrow}</Eyebrow>
          <h2 id="services-title" className="mt-4 max-w-lg text-4xl font-medium leading-[1.05] text-brand-900 sm:text-5xl">
            <Headline text={services.title} accentClassName="text-brand-600" />
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-text-muted lg:justify-self-end">{services.intro}</p>
      </div>

      <ul className="mt-12 grid gap-6 md:grid-cols-3">
        {services.items.map((item) => (
          <li key={item.title} className="group flex flex-col">
            <LandingImage
              file={item.image}
              alt={item.alt}
              tone="soft"
              sizes="(min-width: 768px) 33vw, 100vw"
              className="aspect-[4/3] rounded-3xl transition-transform duration-300 group-hover:-translate-y-1"
            >
              {item.status && (
                <span className="absolute right-3 top-3 rounded-full bg-accent-400 px-3 py-1 text-xs font-medium text-brand-950">
                  {item.status}
                </span>
              )}
            </LandingImage>
            <h3 className="mt-5 text-2xl font-medium text-brand-900">{item.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-text-muted">{item.body}</p>
            <PillLink href={item.href} tone="outline" size="sm" className="mt-5 self-start">
              Learn more<span className="sr-only"> about {item.title.toLowerCase()}</span>
            </PillLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

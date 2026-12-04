import Link from "next/link";
import { services } from "./content";
import { Eyebrow } from "./eyebrow";
import { ArrowRight } from "./icons";
import { LandingImage } from "./landing-image";

export function ServicesSection() {
  return (
    <section id="services" aria-labelledby="services-title" className="mx-auto max-w-7xl scroll-mt-8 px-4 py-24 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
        <div>
          <Eyebrow>{services.eyebrow}</Eyebrow>
          <h2 id="services-title" className="mt-4 max-w-lg text-3xl font-medium leading-tight tracking-tight text-brand-900 sm:text-4xl">
            {services.title}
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
              className="aspect-[4/3] rounded-3xl"
            >
              {item.status && (
                <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 shadow-sm">
                  {item.status}
                </span>
              )}
            </LandingImage>
            <h3 className="mt-5 text-lg font-medium text-brand-700">{item.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-text-muted">{item.body}</p>
            <Link
              href={item.href}
              className="mt-5 inline-flex items-center gap-3 self-start rounded-full border border-border py-1 pl-4 pr-1 text-sm text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
            >
              Learn more<span className="sr-only"> about {item.title.toLowerCase()}</span>
              <span className="grid size-7 place-items-center rounded-full bg-brand-600 text-white transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="size-3.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

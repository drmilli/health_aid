import { values } from "./content";
import { Eyebrow } from "./eyebrow";
import { LandingImage } from "./landing-image";
import { ValuesList } from "./values-list";

export function ValuesSection() {
  return (
    <section aria-labelledby="values-title" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
        <div>
          <Eyebrow>{values.eyebrow}</Eyebrow>
          <h2 id="values-title" className="mt-4 max-w-lg text-3xl font-medium leading-tight tracking-tight text-brand-900 sm:text-4xl">
            {values.title}
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-text-muted lg:justify-self-end">{values.intro}</p>
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        <ValuesList
          items={values.items}
          thumbnail={
            <LandingImage file="values-thumb.jpg" alt="" tone="soft" sizes="80px" position="30% 30%" className="h-20 w-16 rounded-xl" />
          }
        />
        <LandingImage
          file="values-care.jpg"
          alt="A nurse caring for a young child while a parent watches"
          tone="soft"
          position="38% 50%"
          sizes="(min-width: 1024px) 33vw, 100vw"
          className="min-h-[360px] rounded-3xl"
        />
        <div className="flex min-h-[360px] flex-col justify-between rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-7 text-white">
          <p className="text-xl font-medium leading-snug">{values.commitment}</p>
          <ul className="flex flex-wrap gap-2">
            {values.items.map((item) => (
              <li key={item.name} className="rounded-full border border-white/30 bg-white/10 px-3.5 py-2 text-xs backdrop-blur">
                {item.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

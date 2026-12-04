import { approach } from "./content";
import { Eyebrow } from "./eyebrow";
import { LandingImage } from "./landing-image";

export function ApproachSection() {
  return (
    <section aria-labelledby="approach-title" className="bg-brand-50/70 py-24">
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
        <Eyebrow>{approach.eyebrow}</Eyebrow>
        <h2 id="approach-title" className="mt-4 text-3xl font-medium tracking-tight text-brand-900 sm:text-4xl">
          {approach.title}
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-text-muted">{approach.intro}</p>
        <LandingImage
          file="approach.jpg"
          alt="A clinician going over results on a tablet with a patient"
          tone="deep"
          sizes="(min-width: 1024px) 1024px, 100vw"
          className="mt-12 aspect-[16/10] rounded-3xl text-left sm:aspect-[16/8]"
        >
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-900/85 via-brand-900/40 to-transparent p-6 pt-24 sm:p-10 sm:pt-32">
            <p className="max-w-2xl text-base leading-relaxed text-white sm:text-lg">{approach.caption}</p>
          </div>
        </LandingImage>
      </div>
    </section>
  );
}

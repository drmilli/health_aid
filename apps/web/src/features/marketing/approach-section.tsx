import { approach } from "./content";
import { Eyebrow } from "./eyebrow";
import { Headline } from "./headline";
import { LandingImage } from "./landing-image";

export function ApproachSection() {
  return (
    <section aria-labelledby="approach-title" className="relative overflow-hidden bg-brand-950 py-24 text-white">
      <span aria-hidden="true" className="absolute -left-24 top-10 size-72 rounded-full bg-accent-400/10 blur-3xl" />
      <span aria-hidden="true" className="absolute -right-20 bottom-0 size-80 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
        <Eyebrow light>{approach.eyebrow}</Eyebrow>
        <h2 id="approach-title" className="mt-4 text-4xl font-medium leading-[1.05] sm:text-5xl">
          <Headline text={approach.title} accentClassName="text-accent-400" />
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/75">{approach.intro}</p>
        <LandingImage
          file="approach.jpg"
          alt="A clinician going over results on a tablet with a patient"
          tone="deep"
          sizes="(min-width: 1024px) 1024px, 100vw"
          className="mt-12 aspect-[16/10] rounded-3xl text-left ring-1 ring-white/10 sm:aspect-[16/8]"
        >
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950/90 via-brand-950/40 to-transparent p-6 pt-24 sm:p-10 sm:pt-32">
            <p className="max-w-2xl text-base leading-relaxed text-white sm:text-lg">{approach.caption}</p>
          </div>
        </LandingImage>
      </div>
    </section>
  );
}

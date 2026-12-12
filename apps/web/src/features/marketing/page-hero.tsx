import { Eyebrow } from "./eyebrow";
import { Headline } from "./headline";
import { LandingImage } from "./landing-image";
import { SiteHeader } from "./site-header";

export interface PageHeroProps {
  eyebrow: string;
  title: string;
  intro: string;
  image: string;
  imageAlt: string;
  position?: string;
}

/** Hero for inner marketing pages: same overlay navigation as the home page, shorter panel. */
export function PageHero({ eyebrow, title, intro, image, imageAlt, position }: PageHeroProps) {
  return (
    <section aria-labelledby="page-title" className="px-3 pt-3 sm:px-4 sm:pt-4">
      <LandingImage
        file={image}
        alt={imageAlt}
        tone="sky"
        priority
        position={position}
        hintClassName="bottom-3 right-3"
        className="min-h-[460px] rounded-[28px]"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/85 via-brand-950/55 to-brand-950/10" />
        <div className="relative flex min-h-[460px] flex-col">
          <SiteHeader variant="overlay" />
          <div className="flex flex-1 items-end px-5 pb-12 pt-10 sm:px-8 lg:pb-16">
            <div className="max-w-2xl">
              <Eyebrow light>{eyebrow}</Eyebrow>
              <h1 id="page-title" className="mt-4 text-5xl font-medium leading-[1.05] text-white sm:text-6xl">
                <Headline text={title} accentClassName="text-accent-400" />
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80">{intro}</p>
            </div>
          </div>
        </div>
      </LandingImage>
    </section>
  );
}

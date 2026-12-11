import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { aboutPage, CtaBand, PageHero, SectionHeading } from "@/features/marketing";
import { LandingImage } from "@/features/marketing/landing-image";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description: "Health Aid connects patients with verified providers in one trusted place.",
  path: "/about",
  shareTitle: "About Health Aid",
  shareDescription: "One trusted place for all your healthcare: verified clinicians, clear prices and private records.",
});

export default function AboutPage() {
  const { hero, purpose, problems, journey, audiences, trust } = aboutPage;
  return (
    <>
      <PageHero {...hero} position="50% 30%" />

      <section aria-label="Vision and mission" className="mx-auto grid max-w-7xl gap-5 px-4 py-24 sm:px-6 md:grid-cols-2">
        {purpose.map((item, index) => (
          <article
            key={item.label}
            className={
              index === 0
                ? "rounded-3xl bg-[#eef3f6] p-8 sm:p-10"
                : "rounded-3xl bg-brand-900 p-8 text-white sm:p-10"
            }
          >
            <h2 className={index === 0 ? "text-sm font-medium text-brand-600" : "text-sm font-medium text-white/80"}>
              {item.label}
            </h2>
            <p className={index === 0 ? "mt-4 text-2xl leading-snug text-brand-900" : "mt-4 text-2xl leading-snug"}>{item.text}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="problems-title" className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <SectionHeading id="problems-title" eyebrow={problems.eyebrow} title={problems.title} />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {problems.items.map((item, index) => (
            <li key={item.title} className="rounded-3xl bg-surface p-6 ring-1 ring-border">
              <span className="text-sm font-medium tabular-nums text-brand-400">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="mt-6 font-medium text-brand-700">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="journey-title" className="bg-[#eef3f6] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading id="journey-title" eyebrow={journey.eyebrow} title={journey.title} center />
          <ol className="relative mt-14 grid gap-8 md:grid-cols-4 md:before:absolute md:before:inset-x-0 md:before:top-6 md:before:h-px md:before:bg-brand-200 md:before:content-['']">
            {journey.steps.map((step, index) => (
              <li key={step.title} className="relative">
                <span className="grid size-12 place-items-center rounded-full bg-brand-600 text-sm font-medium text-white ring-8 ring-brand-50">
                  {index + 1}
                </span>
                <h3 className="mt-5 text-lg font-medium text-brand-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="audiences-title" className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:items-center">
        <LandingImage
          file="about-team.jpg"
          alt="A clinician showing a patient information on a tablet"
          tone="soft"
          position="50% 40%"
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="aspect-[4/3] rounded-3xl"
        />
        <div>
          <SectionHeading id="audiences-title" eyebrow={audiences.eyebrow} title={audiences.title} />
          <ul className="mt-8 grid gap-6 sm:grid-cols-2">
            {audiences.items.map((item) => (
              <li key={item.title} className="border-l-2 border-brand-200 pl-4">
                <h3 className="font-medium text-brand-700">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-text-muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="trust-title" className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <SectionHeading id="trust-title" eyebrow={trust.eyebrow} title={trust.title} />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trust.items.map((item) => (
            <li key={item.title} className="rounded-3xl bg-[#eef3f6] p-2">
              <h3 className="px-4 pb-3 pt-4 font-medium text-brand-700">{item.title}</h3>
              <p className="rounded-2xl bg-surface p-4 text-sm leading-relaxed text-text-muted">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand />
    </>
  );
}

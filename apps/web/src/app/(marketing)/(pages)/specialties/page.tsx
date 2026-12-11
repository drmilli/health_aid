import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { Alert } from "@health-aid/ui";
import { CtaBand, PageHero, SectionHeading, specialtiesPage, type Specialty } from "@/features/marketing";
import { Shield } from "@/features/marketing/icons";

export const metadata: Metadata = pageMetadata({
  title: "Specialties",
  description: "Telehealth and in-person care across a wide range of specialties on Health Aid.",
  path: "/specialties",
  shareTitle: "Care across the specialties you need",
  shareDescription: "See a clinician online or in person: general care, skin, teeth, eyes, women's health, mental health and more.",
});

function SpecialtyCard({ specialty }: { specialty: Specialty }) {
  return (
    <li className="flex flex-col rounded-3xl bg-surface p-6 ring-1 ring-border transition hover:ring-brand-300">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-medium text-brand-700">{specialty.name}</h3>
        {specialty.enhancedPrivacy && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-text-muted ring-1 ring-border">
            <Shield className="size-3" /> Extra privacy
          </span>
        )}
      </div>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-text-muted">{specialty.note}</p>
      <ul aria-label="Ways to consult" className="mt-5 flex flex-wrap gap-1.5">
        {specialty.formats.map((format) => (
          <li key={format} className="rounded-full bg-surface-muted px-2.5 py-1 text-xs text-text">
            {format}
          </li>
        ))}
      </ul>
    </li>
  );
}

export default function SpecialtiesPage() {
  const { hero, availabilityNote, clinical, wellness, referral } = specialtiesPage;
  return (
    <>
      <PageHero {...hero} position="40% 50%" />

      <section aria-labelledby="clinical-title" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
          <SectionHeading
            id="clinical-title"
            eyebrow="Clinical care"
            title="Find the right clinician"
            intro="Consult by video, audio or chat, or book an in-person service. Each specialty has its own intake form."
          />
          <Alert tone="info" className="lg:max-w-md lg:justify-self-end">
            {availabilityNote}
          </Alert>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clinical.map((specialty) => (
            <SpecialtyCard key={specialty.name} specialty={specialty} />
          ))}
        </ul>
      </section>

      <section aria-label="How referrals and privacy work" className="mx-auto grid max-w-7xl gap-5 px-4 pb-24 sm:px-6 lg:grid-cols-3">
        <div className="rounded-3xl bg-brand-900 p-8 text-white lg:col-span-2">
          <h2 className="text-xl font-medium">When you need to be seen in person</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85">{referral}</p>
        </div>
        <div className="rounded-3xl bg-[#eef3f6] p-8">
          <h2 className="flex items-center gap-2 text-xl font-medium text-brand-900">
            <Shield className="size-5 text-brand-600" /> Extra privacy
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Specialties marked with extra privacy have restricted record visibility, sharing you control, and discreet
            notifications.
          </p>
        </div>
      </section>

      <section aria-labelledby="wellness-title" className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="flex flex-col gap-4 rounded-3xl p-8 ring-1 ring-border sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="wellness-title" className="text-xl font-medium text-brand-900">{wellness.name}</h2>
            <p className="mt-2 text-sm text-text-muted">{wellness.note}</p>
          </div>
          <ul className="flex gap-1.5">
            {wellness.formats.map((format) => (
              <li key={format} className="rounded-full bg-surface-muted px-2.5 py-1 text-xs text-text">{format}</li>
            ))}
          </ul>
        </div>
        <p className="mt-6 text-xs text-text-muted">
          Health Aid is not an emergency service. If you need urgent help, contact your local emergency services.
        </p>
      </section>

      <CtaBand title="Not sure who to see?" body="Start with a general doctor. They can check you and send you to the right specialist if needed." />
    </>
  );
}

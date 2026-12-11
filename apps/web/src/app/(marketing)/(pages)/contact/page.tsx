import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import Link from "next/link";
import { Alert } from "@health-aid/ui";
import { contactPage, PageHero, SectionHeading } from "@/features/marketing";
import { ArrowRight, Plus } from "@/features/marketing/icons";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "How to reach the Health Aid team as a patient, caregiver, partner or clinician.",
  path: "/contact",
  shareTitle: "Contact Health Aid",
  shareDescription: "Whether you're a patient, a caregiver or a healthcare provider, here's how to reach the right team.",
});

export default function ContactPage() {
  const { hero, details, channels, faqs } = contactPage;
  const contactRows = [
    { label: "Email", value: details.email, href: details.email ? `mailto:${details.email}` : null },
    { label: "Phone", value: details.phone, href: details.phone ? `tel:${details.phone.replace(/\s/g, "")}` : null },
    { label: "Office", value: details.address, href: null },
  ].filter((row) => row.value);

  return (
    <>
      <PageHero {...hero} position="70% 5%" />

      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <Alert tone="danger" title="Need urgent medical help?">
          Health Aid is not an emergency service. If someone is in danger, contact your local emergency services or go to the
          nearest hospital now.
        </Alert>
      </div>

      <section aria-labelledby="channels-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeading id="channels-title" eyebrow="Get in touch" title="Reach the right team" />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {channels.map((channel) => (
            <li key={channel.title} className="flex flex-col rounded-3xl bg-surface p-7 ring-1 ring-border">
              <h3 className="text-lg font-medium text-brand-700">{channel.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-text-muted">{channel.body}</p>
              {channel.cta ? (
                <Link
                  href={channel.cta.href}
                  className="group mt-6 inline-flex items-center gap-3 self-start rounded-full bg-brand-600 py-1.5 pl-5 pr-1.5 text-sm font-medium text-white transition hover:bg-brand-700"
                >
                  {channel.cta.label}
                  <span className="grid size-7 place-items-center rounded-full bg-white text-brand-700 transition-transform group-hover:translate-x-0.5">
                    <ArrowRight className="size-3.5" />
                  </span>
                </Link>
              ) : details.email ? (
                <a href={`mailto:${details.email}`} className="mt-6 text-sm font-medium text-brand-700 underline">
                  Email {details.email}
                </a>
              ) : (
                <p className="mt-6 self-start rounded-full bg-surface-muted px-3 py-1.5 text-xs font-medium text-text-muted">
                  Applications open soon
                </p>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-3xl bg-[#eef3f6] p-7">
          <h3 className="font-medium text-brand-900">Contact details</h3>
          {contactRows.length ? (
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              {contactRows.map((row) => (
                <div key={row.label}>
                  <dt className="text-xs text-text-muted">{row.label}</dt>
                  <dd className="mt-1 text-sm font-medium text-brand-700">
                    {row.href ? <a href={row.href} className="hover:underline">{row.value}</a> : row.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-sm text-text-muted">Our official email, phone and office details will be published here before launch.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="faq-title" className="bg-[#eef3f6] py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-3">
          <SectionHeading id="faq-title" eyebrow="FAQ" title="Common questions" />
          <div className="divide-y divide-border rounded-3xl bg-surface ring-1 ring-border lg:col-span-2">
            {faqs.map((faq) => (
              <details key={faq.q} className="group p-6 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-brand-900">
                  {faq.q}
                  <span className="grid size-8 shrink-0 place-items-center rounded-full text-brand-700 ring-1 ring-border transition-transform group-open:rotate-45">
                    <Plus className="size-4" />
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

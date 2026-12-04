import type { Metadata } from "next";
import Link from "next/link";
import { BookIcon, HeartIcon, SyringeIcon } from "@/components/app/icons";
import { Body, IconTile, Screen, Segmented, SectionTitle } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { articles, servicesOf, type ServiceKind } from "@/features/commerce/catalog";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { ServiceGrid } from "@/features/commerce/service-card";

export const metadata: Metadata = { title: "Preventive & wellness" };

type Tab = "preventive" | "nursing" | "physio" | "wellness";
const tabs: { value: Tab; label: string }[] = [
  { value: "preventive", label: "Preventive care" },
  { value: "nursing", label: "Home nursing" },
  { value: "physio", label: "Physiotherapy" },
  { value: "wellness", label: "Beauty & wellness" },
];

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams;
  const tab = tabs.find((item) => item.value === raw)?.value ?? "preventive";
  return (
    <PreviewGate title="Preventive & wellness" icon={HeartIcon} description="Vaccinations, screenings, dental and eye checks, home nursing, physiotherapy programmes and a separate beauty and wellness catalogue.">
      <Screen wide>
        <ScreenHeader title="Preventive & wellness" backHref="/dashboard" />
        <Body>
          <div className="grid gap-3 md:grid-cols-2">
            <IconTile href="/records?tab=vaccinations" icon={SyringeIcon} title="Vaccination schedule" subtitle="Records and reminders for you and your family" />
            <IconTile href="/learn" icon={BookIcon} title="Health guides" subtitle="Short, plain-language guides" />
          </div>
          <Segmented label="Service type" items={tabs} value={tab} hrefFor={(value) => `/wellness?tab=${value}`} />
          {tab === "wellness" && (
            <p className="rounded-2xl bg-pink-50 px-4 py-3 text-sm text-pink-800">Beauty and wellness services are not medical care and are listed separately from clinical services.</p>
          )}
          {tab === "nursing" && (
            <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800">A verified nurse visits your home. Visit notes are added to your records.</p>
          )}
          <ServiceGrid items={servicesOf(tab as ServiceKind)} />
          <section>
            <SectionTitle title="Guides" href="/learn" />
            <ul className="grid gap-3 md:grid-cols-2">
              {articles.slice(0, 2).map((article) => (
                <li key={article.slug}>
                  <Link href={`/learn/${article.slug}`} className="block rounded-3xl bg-surface p-5 ring-1 ring-border hover:ring-brand-200">
                    <p className="font-semibold text-brand-900">{article.title}</p>
                    <p className="mt-1 text-sm text-text-muted">{article.summary}</p>
                    <p className="mt-3 text-xs text-text-muted">{article.minutes} min read</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </Body>
      </Screen>
    </PreviewGate>
  );
}

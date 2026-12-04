import type { Metadata } from "next";
import Link from "next/link";
import { FlaskIcon, FolderIcon, UploadIcon } from "@/components/app/icons";
import { Body, IconTile, Screen, Segmented } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { servicesOf, type ServiceKind } from "@/features/commerce/catalog";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { ServiceGrid } from "@/features/commerce/service-card";

export const metadata: Metadata = { title: "Labs & imaging" };

const tabs: { value: ServiceKind; label: string }[] = [
  { value: "lab", label: "Lab tests" },
  { value: "package", label: "Health packages" },
  { value: "imaging", label: "Imaging" },
];

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams;
  const tab = tabs.find((item) => item.value === raw)?.value ?? "lab";
  return (
    <PreviewGate title="Labs & imaging" icon={FlaskIcon} description="Book lab tests, health packages and imaging at partner centres or with home sample collection, and get results securely in your records.">
      <Screen wide>
        <ScreenHeader title="Labs & imaging" backHref="/dashboard" />
        <Body>
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 p-6 text-white">
            <p className="text-xs font-medium uppercase tracking-wider text-white/70">Home sample collection</p>
            <h2 className="mt-2 max-w-md text-xl font-semibold">Get tested without leaving home</h2>
            <p className="mt-1 max-w-md text-sm text-white/80">Pick a test and a time. A collector comes to you and results arrive in Records.</p>
            <Link href="/services/s5" className="mt-4 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-800">Book a wellness screen</Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <IconTile href="/records?tab=documents" icon={UploadIcon} title="Have a doctor's request?" subtitle="Upload it and we'll match the tests" />
            <IconTile href="/records?tab=results" icon={FolderIcon} title="Your results" subtitle="Reports, values and trends" />
          </div>
          <Segmented label="Test type" items={tabs} value={tab} hrefFor={(value) => `/labs?tab=${value}`} />
          <ServiceGrid items={servicesOf(tab)} />
        </Body>
      </Screen>
    </PreviewGate>
  );
}

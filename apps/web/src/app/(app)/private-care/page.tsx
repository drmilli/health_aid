import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, EyeOffIcon, LockIcon, ShieldCheck } from "@/components/app/icons";
import { Body, Panel, Screen } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { specialties } from "@/features/catalog/specialties";

export const metadata: Metadata = { title: "Private care" };

/** Discreet entry point for mental, sexual and reproductive health (PRD section 13, TEL-8). */
export default function Page() {
  const privateSpecialties = specialties.filter((item) => item.enhancedPrivacy);
  return (
    <Screen>
      <ScreenHeader title="Private care" backHref="/dashboard" />
      <Body>
        <div className="rounded-3xl bg-brand-900 p-6 text-white">
          <EyeOffIcon className="size-7" />
          <h2 className="mt-3 text-xl font-semibold">Talk to someone, privately</h2>
          <p className="mt-1 text-sm text-white/80">Mental health, sexual and reproductive care with extra privacy built in.</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {privateSpecialties.map((item) => (
            <li key={item.slug}>
              <Link href={`/search?specialty=${item.slug}`} className="flex items-center gap-3 rounded-3xl bg-surface p-4 ring-1 ring-border hover:ring-violet-300">
                <LockIcon className="size-[22px] shrink-0 text-brand-700" />
                <span className="flex-1 font-medium text-brand-900">{item.name}</span>
                <ChevronRight className="size-4 text-text-muted" />
              </Link>
            </li>
          ))}
        </ul>
        <Panel title="How we protect your privacy">
          <ul className="space-y-3 text-sm">
            {[
              "Records are visible only to you and your clinician unless you choose to share them.",
              "Notifications never name the specialty, clinician or medicine.",
              "These records are never included in general sharing with other providers.",
              "Consultations are not recorded.",
            ].map((item) => <li key={item} className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-success-700" />{item}</li>)}
          </ul>
        </Panel>
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">If you&apos;re thinking about harming yourself or you&apos;re in danger, contact local emergency services or go to the nearest hospital now. Reach out to someone you trust.</p>
      </Body>
    </Screen>
  );
}

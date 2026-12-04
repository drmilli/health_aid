import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { OnboardingScreen } from "./onboarding-screen";

export const metadata: Metadata = { title: "Onboarding" };

export default function Page() {
  return (
    <DemoGate title="Onboarding" description="Organisation profile and verification documents." todo="Partner onboarding and document upload via the partner API.">
      <PageHeader title="Onboarding & verification" description="Complete your profile and upload documents. Health Aid verifies them before your listings go live." />
      <OnboardingScreen />
      <SampleNote />
    </DemoGate>
  );
}

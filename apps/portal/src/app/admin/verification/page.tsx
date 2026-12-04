import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { VerificationScreen } from "./verification-screen";

export const metadata: Metadata = { title: "Verification" };

export default function Page() {
  return (
    <DemoGate title="Verification" description="Partner and licence checks." todo="Verification review, licence expiry and suspension.">
      <PageHeader title="Verification" description="Check licences per specialty and partner documents before anything goes live. Decisions are audit-logged." />
      <VerificationScreen />
      <SampleNote />
    </DemoGate>
  );
}

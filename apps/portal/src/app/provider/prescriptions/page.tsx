import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "E-prescribing" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Prescriptions" description="E-prescribing." todo="E-prescribing with licence and jurisdiction rules." />;
}

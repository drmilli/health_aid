import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Patients" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Patients" description="Patient history with consent." todo="Consent-scoped patient history via the records API." />;
}

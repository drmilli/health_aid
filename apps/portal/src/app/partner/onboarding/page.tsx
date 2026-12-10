import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Onboarding" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Onboarding" description="Organisation profile and verification documents." todo="Partner onboarding and document upload via the partner API." />;
}

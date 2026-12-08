import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Admin overview" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Admin" description="Operations overview." todo="Admin dashboard with role-based access and MFA." />;
}

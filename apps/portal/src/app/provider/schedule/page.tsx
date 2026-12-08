import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Schedule" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Schedule" description="Availability, appointments and waiting queue." todo="Availability, appointments and on-demand queue." />;
}

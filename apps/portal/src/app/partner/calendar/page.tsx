import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Availability" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Calendar" description="Availability calendars." todo="Availability calendar via the partner API." />;
}

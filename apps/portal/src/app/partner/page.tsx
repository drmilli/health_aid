import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Partner overview" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Partner overview" description="Bookings, orders, results and payouts at a glance." todo="Partner dashboard backed by the partner API." />;
}

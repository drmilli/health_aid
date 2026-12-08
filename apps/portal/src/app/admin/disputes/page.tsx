import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Disputes & refunds" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Disputes" description="Dispute and refund handling." todo="Dispute workflow and refunds via the payments module." />;
}

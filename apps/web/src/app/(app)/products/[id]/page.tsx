import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { PillIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Product" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Product" icon={PillIcon} backHref="/dashboard" description="Product pages with prices, specifications and verified sellers are coming soon." />;
}

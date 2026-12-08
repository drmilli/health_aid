import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { PackageIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Order" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Order" icon={PackageIcon} backHref="/dashboard" description="Order tracking is coming soon." />;
}

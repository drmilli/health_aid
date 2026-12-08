import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { PackageIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Orders" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Orders" icon={PackageIcon} description="Track pharmacy and equipment orders, approve substitutions and reorder in one tap." />;
}

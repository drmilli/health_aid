import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { BuildingIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Facility" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Facility" icon={BuildingIcon} backHref="/dashboard" description="Facility profiles with services, specialists, hours and payment methods are coming soon." />;
}

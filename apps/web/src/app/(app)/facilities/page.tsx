import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { BuildingIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Facilities near you" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Facilities" icon={BuildingIcon} description="Find verified hospitals, clinics, labs, imaging centres and pharmacies near you, in a list or on a map." />;
}

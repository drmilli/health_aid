import type { Metadata } from "next";
import { BuildingIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { FacilitiesScreen } from "./facilities-screen";

export const metadata: Metadata = { title: "Facilities near you" };

export default function Page() {
  return (
    <PreviewGate title="Facilities" icon={BuildingIcon} description="Find verified hospitals, clinics, labs, imaging centres and pharmacies near you, in a list or on a map.">
      <FacilitiesScreen />
    </PreviewGate>
  );
}

import type { Metadata } from "next";
import { VideoIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { OnDemandScreen } from "./on-demand-screen";

export const metadata: Metadata = { title: "See a doctor now" };

export default function Page() {
  return (
    <PreviewGate title="See a doctor now" icon={VideoIcon} description="On-demand consultations with the next available verified clinician are coming soon.">
      <OnDemandScreen />
    </PreviewGate>
  );
}

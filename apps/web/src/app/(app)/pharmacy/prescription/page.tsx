import type { Metadata } from "next";
import { UploadIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { PrescriptionScreen } from "./prescription-screen";

export const metadata: Metadata = { title: "Upload prescription" };

export default function Page() {
  return (
    <PreviewGate title="Upload prescription" icon={UploadIcon} backHref="/pharmacy" description="Upload a prescription for a licensed pharmacist to verify and fill.">
      <PrescriptionScreen />
    </PreviewGate>
  );
}

import type { Metadata } from "next";
import { PillIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { PharmacyScreen } from "./pharmacy-screen";

export const metadata: Metadata = { title: "Pharmacy" };

export default function Page() {
  return (
    <PreviewGate title="Pharmacy" icon={PillIcon} description="Order medicines from licensed partner pharmacies, with pharmacist verification for prescriptions, delivery or pickup, and refill reminders.">
      <PharmacyScreen />
    </PreviewGate>
  );
}

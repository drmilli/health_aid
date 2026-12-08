import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { PillIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Pharmacy" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Pharmacy" icon={PillIcon} description="Order medicines from licensed partner pharmacies, with pharmacist verification for prescriptions, delivery or pickup, and refill reminders." />;
}

import type { Metadata } from "next";
import { PrescriptionsScreen } from "./screen";

export const metadata: Metadata = { title: "Prescriptions" };

export default function Page() {
  return <PrescriptionsScreen />;
}

import type { Metadata } from "next";
import { WellnessScreen } from "./wellness-screen";

export const metadata: Metadata = { title: "Preventive & wellness" };

export default function Page() {
  return <WellnessScreen />;
}

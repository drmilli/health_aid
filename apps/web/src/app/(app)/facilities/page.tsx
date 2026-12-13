import type { Metadata } from "next";
import { FacilitiesScreen } from "./facilities-screen";

export const metadata: Metadata = { title: "Clinics & hospitals" };

export default function Page() {
  return <FacilitiesScreen />;
}

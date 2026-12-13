import type { Metadata } from "next";
import { PatientsScreen } from "./screen";

export const metadata: Metadata = { title: "Patients" };

export default function Page() {
  return <PatientsScreen />;
}

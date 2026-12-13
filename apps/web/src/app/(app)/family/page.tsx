import type { Metadata } from "next";
import { FamilyScreen } from "./family-screen";

export const metadata: Metadata = { title: "Family & dependants" };

export default function Page() {
  return <FamilyScreen />;
}

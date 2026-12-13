import type { Metadata } from "next";
import { CommissionsScreen } from "./screen";

export const metadata: Metadata = { title: "Commissions" };

export default function Page() {
  return <CommissionsScreen />;
}

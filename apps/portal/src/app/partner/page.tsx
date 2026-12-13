import type { Metadata } from "next";
import { PartnerHomeScreen } from "./screen";

export const metadata: Metadata = { title: "Partner overview" };

export default function Page() {
  return <PartnerHomeScreen />;
}

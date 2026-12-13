import type { Metadata } from "next";
import { ReferralsScreen } from "./screen";

export const metadata: Metadata = { title: "Referrals" };

export default function Page() {
  return <ReferralsScreen />;
}

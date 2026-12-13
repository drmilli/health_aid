import type { Metadata } from "next";
import { EarningsScreen } from "./screen";

export const metadata: Metadata = { title: "Earnings" };

export default function Page() {
  return <EarningsScreen />;
}

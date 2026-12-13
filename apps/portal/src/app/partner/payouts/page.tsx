import type { Metadata } from "next";
import { PayoutsScreen } from "./screen";

export const metadata: Metadata = { title: "Payouts & reports" };

export default function Page() {
  return <PayoutsScreen />;
}

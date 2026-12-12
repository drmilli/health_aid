import type { Metadata } from "next";
import { HygieneScreen } from "./hygiene-screen";

export const metadata: Metadata = { title: "Fumigation & hygiene services" };

export default function Page() {
  return <HygieneScreen />;
}

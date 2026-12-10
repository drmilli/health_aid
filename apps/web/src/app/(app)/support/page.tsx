import type { Metadata } from "next";
import { SupportScreen } from "./support-screen";

export const metadata: Metadata = { title: "Help & support" };

export default function Page() {
  return <SupportScreen />;
}

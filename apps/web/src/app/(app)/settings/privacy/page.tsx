import type { Metadata } from "next";
import { PrivacyScreen } from "./privacy-screen";

export const metadata: Metadata = { title: "Privacy & consent" };

export default function Page() {
  return <PrivacyScreen />;
}

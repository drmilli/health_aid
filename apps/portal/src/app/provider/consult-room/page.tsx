import type { Metadata } from "next";
import { PlaceholderPage } from "@health-aid/ui";

export const metadata: Metadata = { title: "Consult room" };

// Not connected to the API yet: needs staff sign-in and this workspace's API module.
export default function Page() {
  return <PlaceholderPage title="Consult room" description="Video, audio and chat consultations with clinical tools." todo="Consult room with a certified WebRTC provider." />;
}

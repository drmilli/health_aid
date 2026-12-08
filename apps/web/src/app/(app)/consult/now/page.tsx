import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { VideoIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "See a doctor now" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="See a doctor now" icon={VideoIcon} description="On-demand consultations with the next available verified clinician are coming soon." />;
}

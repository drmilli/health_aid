import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { VideoIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Consultation" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Consultation" icon={VideoIcon} backHref="/bookings" description="The waiting room, device check and video, audio or chat consultation will open here once a video provider is selected." />;
}

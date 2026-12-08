import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { BellIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Notification settings" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Notification settings" icon={BellIcon} backHref="/settings" description="Choose how you hear about bookings, results and orders, including discreet notifications for private care." />;
}

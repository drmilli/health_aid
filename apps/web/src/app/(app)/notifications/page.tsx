import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { BellIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Notifications" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Notifications" icon={BellIcon} description="Reminders, results, order updates and messages, with discreet options for private care." />;
}

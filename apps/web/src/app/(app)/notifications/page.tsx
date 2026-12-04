import type { Metadata } from "next";
import { BellIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { NotificationsScreen } from "./notifications-screen";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <PreviewGate title="Notifications" icon={BellIcon} description="Reminders, results, order updates and messages, with discreet options for private care.">
      <NotificationsScreen />
    </PreviewGate>
  );
}

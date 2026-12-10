import type { Metadata } from "next";
import { NotificationSettingsScreen } from "./notification-settings-screen";

export const metadata: Metadata = { title: "Notification settings" };

export default function Page() {
  return <NotificationSettingsScreen />;
}

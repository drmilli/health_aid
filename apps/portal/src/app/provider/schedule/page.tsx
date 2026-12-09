import type { Metadata } from "next";
import { ScheduleScreen } from "./schedule-screen";

export const metadata: Metadata = { title: "Schedule" };

export default function Page() {
  return <ScheduleScreen />;
}

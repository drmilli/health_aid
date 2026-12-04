import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { ScheduleScreen } from "./schedule-screen";

export const metadata: Metadata = { title: "Schedule" };

export default function Page() {
  return (
    <DemoGate title="Schedule" description="Availability, appointments and waiting queue." todo="Availability, appointments and on-demand queue.">
      <PageHeader title="Schedule & availability" description="Set your weekly hours, consultation types and on-demand availability." />
      <ScheduleScreen />
      <SampleNote />
    </DemoGate>
  );
}

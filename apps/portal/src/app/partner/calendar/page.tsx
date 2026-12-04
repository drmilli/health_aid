import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { CalendarScreen } from "./calendar-screen";

export const metadata: Metadata = { title: "Availability" };

export default function Page() {
  return (
    <DemoGate title="Calendar" description="Availability calendars." todo="Availability calendar via the partner API.">
      <PageHeader title="Availability" description="Open or close slots. Patients only see slots marked open, in real time." />
      <CalendarScreen />
      <SampleNote />
    </DemoGate>
  );
}

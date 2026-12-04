import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { BookingsScreen } from "./bookings-screen";

export const metadata: Metadata = { title: "Bookings" };

export default function Page() {
  return (
    <DemoGate title="Bookings" description="Booking management." todo="Booking management via the partner API.">
      <PageHeader title="Bookings" description="Check patients in, dispatch home collectors and track results." />
      <BookingsScreen />
      <SampleNote />
    </DemoGate>
  );
}

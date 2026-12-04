import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { ServicesScreen } from "./services-screen";

export const metadata: Metadata = { title: "Services & prices" };

export default function Page() {
  return (
    <DemoGate title="Services" description="Services, packages and prices." todo="Service and price management via the partner API.">
      <PageHeader title="Services & prices" description="Prices are shown to patients before they pay. Changes apply to new bookings only." />
      <ServicesScreen />
      <SampleNote />
    </DemoGate>
  );
}

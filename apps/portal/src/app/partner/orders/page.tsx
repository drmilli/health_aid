import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { OrdersScreen } from "./orders-screen";

export const metadata: Metadata = { title: "Orders" };

export default function Page() {
  return (
    <DemoGate title="Orders" description="Pharmacy and product orders." todo="Order management via the partner API.">
      <PageHeader title="Orders" description="Verify prescriptions, suggest substitutions and dispatch. A licensed pharmacist must approve prescription items." />
      <OrdersScreen />
      <SampleNote />
    </DemoGate>
  );
}

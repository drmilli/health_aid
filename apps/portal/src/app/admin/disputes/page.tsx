import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { DisputesScreen } from "./disputes-screen";

export const metadata: Metadata = { title: "Disputes & refunds" };

export default function Page() {
  return (
    <DemoGate title="Disputes" description="Dispute and refund handling." todo="Dispute workflow and refunds via the payments module.">
      <PageHeader title="Disputes & refunds" description="Resolve complaints using each partner's refund policy. Refunds go to the original payment method or wallet." />
      <DisputesScreen />
      <SampleNote />
    </DemoGate>
  );
}

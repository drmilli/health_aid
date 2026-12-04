import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { CommissionsScreen } from "./commissions-screen";

export const metadata: Metadata = { title: "Commissions & pricing" };

export default function Page() {
  return (
    <DemoGate title="Commissions" description="Commission and pricing rules." todo="Commission rules via the payments module.">
      <PageHeader title="Commissions & pricing" description="Platform share per category, applied automatically when payments are split. Changes need a second approver." />
      <CommissionsScreen />
      <SampleNote />
    </DemoGate>
  );
}

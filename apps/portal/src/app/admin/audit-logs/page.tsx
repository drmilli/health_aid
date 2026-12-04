import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { AuditScreen } from "./audit-screen";

export const metadata: Metadata = { title: "Audit logs" };

export default function Page() {
  return (
    <DemoGate title="Audit logs" description="Audit trail." todo="Append-only audit log viewer.">
      <PageHeader title="Audit logs" description="Append-only record of staff and clinician actions, including every access to patient data." />
      <AuditScreen />
      <SampleNote />
    </DemoGate>
  );
}

import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { ResultsScreen } from "./results-screen";

export const metadata: Metadata = { title: "Results upload" };

export default function Page() {
  return (
    <DemoGate title="Results" description="Result and report upload." todo="Secure result upload via the partner API.">
      <PageHeader title="Results upload" description="Upload the signed report and structured values. Patients are notified when results are released." />
      <ResultsScreen />
      <SampleNote />
    </DemoGate>
  );
}

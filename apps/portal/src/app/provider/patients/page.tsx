import type { Metadata } from "next";
import { LockIcon } from "@health-aid/ui/icons";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, Table, Td } from "@/components/kit";
import { patients } from "@/features/sample/data";

export const metadata: Metadata = { title: "Patients" };

export default function Page() {
  return (
    <DemoGate title="Patients" description="Patient history with consent." todo="Consent-scoped patient history via the records API.">
      <PageHeader title="Patients" description="You can see a patient's history only while they've shared it with you. Every access is logged." />
      <Panel>
        <Table head={["Patient", "Age", "Last visit", "Conditions", "Allergies", "Access", ""]} caption="Patients">
          {patients.map((patient) => {
            const shared = patient.consent !== "Not shared";
            return (
              <tr key={patient.id}>
                <Td className="font-medium">{patient.name}</Td>
                <Td>{patient.age}</Td>
                <Td>{patient.lastVisit}</Td>
                <Td>{shared ? (patient.conditions.join(", ") || "None recorded") : <span className="inline-flex items-center gap-1 text-text-muted"><LockIcon className="size-3.5" />Hidden</span>}</Td>
                <Td>{shared ? (patient.allergies.length ? patient.allergies.map((item) => <Badge key={item} tone="danger">{item}</Badge>) : "None recorded") : <span className="text-text-muted">Hidden</span>}</Td>
                <Td><Badge tone={shared ? "success" : "muted"}>{patient.consent}</Badge></Td>
                <Td>{shared ? <button type="button" className="text-xs font-semibold text-brand-700">Open history</button> : <button type="button" className="text-xs font-semibold text-brand-700">Request access</button>}</Td>
              </tr>
            );
          })}
        </Table>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}

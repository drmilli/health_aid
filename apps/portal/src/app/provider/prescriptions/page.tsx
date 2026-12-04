import type { Metadata } from "next";
import Link from "next/link";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, Table, Td, btn } from "@/components/kit";
import { prescriptions } from "@/features/sample/data";
import { licence } from "@/features/sample/prescribing";
import { statusOf } from "@/features/sample/status";

export const metadata: Metadata = { title: "E-prescribing" };

export default function Page() {
  return (
    <DemoGate title="Prescriptions" description="E-prescribing." todo="E-prescribing with licence and jurisdiction rules.">
      <PageHeader title="E-prescribing" description="Prescriptions are issued from the consult room and sent securely to the patient's chosen pharmacy." actions={<Link href="/provider/consult-room" className={btn}>New prescription</Link>} />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Panel><p className="text-xs text-text-muted">Licence scope</p><p className="mt-1 font-semibold text-brand-900">{licence.scope}</p><p className="text-xs text-text-muted">Licence {licence.number} · verified</p></Panel>
        <Panel><p className="text-xs text-text-muted">Controlled medicines</p><p className="mt-1 font-semibold text-red-700">Not permitted</p><p className="text-xs text-text-muted">Based on your licence and jurisdiction</p></Panel>
        <Panel><p className="text-xs text-text-muted">Safety checks</p><p className="mt-1 font-semibold text-brand-900">Allergy prompts on</p><p className="text-xs text-text-muted">Pharmacist verifies before dispatch</p></Panel>
      </div>
      <Panel title="Recent prescriptions">
        <Table head={["Reference", "Patient", "Issued", "Items", "Pharmacy", "Status"]} caption="Prescriptions">
          {prescriptions.map((item) => (
            <tr key={item.id}>
              <Td className="font-mono text-xs">{item.id}</Td>
              <Td>{item.patient}</Td>
              <Td>{item.date}</Td>
              <Td className="font-medium">{item.items}</Td>
              <Td>{item.pharmacy}</Td>
              <Td><Badge tone={statusOf(item.status).tone}>{statusOf(item.status).label}</Badge></Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}

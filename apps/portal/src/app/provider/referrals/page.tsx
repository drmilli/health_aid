import type { Metadata } from "next";
import Link from "next/link";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, Table, Td, btn } from "@/components/kit";
import { referrals } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export const metadata: Metadata = { title: "Referrals" };

export default function Page() {
  return (
    <DemoGate title="Referrals" description="Referrals to partner facilities." todo="Referrals via the bookings API.">
      <PageHeader title="Referrals" description="Refer patients to partner facilities for examinations, tests and procedures. Patients book from their summary." actions={<Link href="/provider/consult-room" className={btn}>New referral</Link>} />
      <Panel>
        <Table head={["Reference", "Patient", "Referred to", "Reason", "Date", "Status"]} caption="Referrals">
          {referrals.map((item) => (
            <tr key={item.id}>
              <Td className="font-mono text-xs">{item.id}</Td>
              <Td>{item.patient}</Td>
              <Td className="font-medium">{item.to}</Td>
              <Td>{item.reason}</Td>
              <Td>{item.date}</Td>
              <Td><Badge tone={statusOf(item.status).tone}>{statusOf(item.status).label}</Badge></Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}

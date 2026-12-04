import type { Metadata } from "next";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, Table, Td } from "@/components/kit";
import { adminOrders, naira } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export const metadata: Metadata = { title: "Orders & bookings" };

export default function Page() {
  return (
    <DemoGate title="Orders" description="Order and booking management." todo="Order management across modules.">
      <PageHeader title="Orders & bookings" description="Every consultation, booking and order across partners." />
      <Panel>
        <Table head={["Reference", "Type", "Partner / provider", "Amount", "Date", "Status", ""]} caption="Orders and bookings">
          {adminOrders.map((row) => (
            <tr key={row.id}>
              <Td className="font-mono text-xs">{row.id}</Td>
              <Td>{row.type}</Td>
              <Td className="font-medium">{row.party}</Td>
              <Td>{naira(row.amountKobo)}</Td>
              <Td>{row.date}</Td>
              <Td><Badge tone={statusOf(row.status).tone}>{statusOf(row.status).label}</Badge></Td>
              <Td><button type="button" className="text-xs font-semibold text-brand-700">Details</button></Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}

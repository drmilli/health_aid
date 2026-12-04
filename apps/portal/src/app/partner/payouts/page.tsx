import type { Metadata } from "next";
import { DownloadIcon, WalletIcon } from "@health-aid/ui/icons";
import { ColumnChart } from "@/components/column-chart";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, StatCard, Table, Td, btnSecondary } from "@/components/kit";
import { naira, payouts } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export const metadata: Metadata = { title: "Payouts & reports" };

export default function Page() {
  return (
    <DemoGate title="Payouts" description="Settlements and reports." todo="Payout statements via the payments module.">
      <PageHeader title="Payouts & reports" description="Patient payments are split automatically. You receive the amount net of Health Aid commission." actions={<button type="button" className={btnSecondary}><DownloadIcon className="size-4" />Download report (CSV)</button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Next payout (est.)" value={naira(98500000)} hint="16 Dec · to bank ending 0000" icon={WalletIcon} />
        <StatCard label="Gross this month" value={naira(109400000)} delta={{ value: "+12%", good: true }} hint="vs last month" />
        <StatCard label="Commission rate" value="10%" hint="Lab & imaging bookings" />
      </div>
      <Panel title="Gross per payout period" className="mt-6">
        <ColumnChart data={[...payouts].reverse().map((item) => ({ label: item.period, value: item.grossKobo }))} format="naira" label="Gross" />
      </Panel>
      <Panel title="Payout history" className="mt-6">
        <Table head={["Payout", "Period", "Gross", "Commission", "Net paid", "Paid on", "Status", ""]} caption="Payout history">
          {payouts.map((item) => (
            <tr key={item.id}>
              <Td className="font-mono text-xs">{item.id}</Td>
              <Td>{item.period}</Td>
              <Td>{naira(item.grossKobo)}</Td>
              <Td className="text-text-muted">−{naira(item.commissionKobo)}</Td>
              <Td className="font-semibold">{naira(item.grossKobo - item.commissionKobo)}</Td>
              <Td>{item.date}</Td>
              <Td><Badge tone={statusOf(item.status).tone}>{statusOf(item.status).label}</Badge></Td>
              <Td><button type="button" className="text-xs font-semibold text-brand-700">Statement</button></Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}

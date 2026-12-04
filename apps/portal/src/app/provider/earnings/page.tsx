import type { Metadata } from "next";
import { DownloadIcon, WalletIcon } from "@health-aid/ui/icons";
import { ColumnChart } from "@/components/column-chart";
import { DemoGate, PageHeader, Panel, SampleNote, StatCard, Table, Td, btnSecondary } from "@/components/kit";
import { naira, weeklyEarnings } from "@/features/sample/data";

export const metadata: Metadata = { title: "Earnings" };

const rows = [
  { date: "Today", consults: 1, grossKobo: 1200000 },
  { date: "Thu, 3 Dec", consults: 6, grossKobo: 7200000 },
  { date: "Wed, 2 Dec", consults: 5, grossKobo: 6000000 },
  { date: "Tue, 1 Dec", consults: 4, grossKobo: 4800000 },
];

export default function Page() {
  return (
    <DemoGate title="Earnings" description="Consultation earnings and payouts." todo="Earnings via the payments module.">
      <PageHeader title="Earnings" description="Your share after Health Aid's 15% platform fee. Paid out every two weeks." actions={<button type="button" className={btnSecondary}><DownloadIcon className="size-4" />Statement</button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="This week (net)" value={naira(Math.round(15200000 * 0.85))} delta={{ value: "+6%", good: true }} hint="vs last week" icon={WalletIcon} />
        <StatCard label="Next payout" value={naira(21800000)} hint="16 Dec" />
        <StatCard label="Consultations (30 days)" value="96" hint="Completion rate 97%" />
      </div>
      <Panel title="Gross earnings per week" className="mt-6" action={<span className="text-xs text-text-muted">Last 8 weeks</span>}>
        <ColumnChart data={weeklyEarnings} format="naira" label="Gross earnings" />
      </Panel>
      <Panel title="Daily breakdown" className="mt-6">
        <Table head={["Date", "Consultations", "Gross", "Platform fee (15%)", "Net"]} caption="Daily earnings">
          {rows.map((row) => (
            <tr key={row.date}>
              <Td>{row.date}</Td>
              <Td>{row.consults}</Td>
              <Td>{naira(row.grossKobo)}</Td>
              <Td className="text-text-muted">−{naira(Math.round(row.grossKobo * 0.15))}</Td>
              <Td className="font-semibold">{naira(Math.round(row.grossKobo * 0.85))}</Td>
            </tr>
          ))}
        </Table>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}

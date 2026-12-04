import type { Metadata } from "next";
import { ColumnChart } from "@/components/column-chart";
import { DemoGate, PageHeader, Panel, SampleNote, StatCard } from "@/components/kit";
import { monthlyConsults, monthlyGmv, naira } from "@/features/sample/data";

export const metadata: Metadata = { title: "Analytics" };

/** PRD section 3 success metrics, shown with sample values. */
const metrics = [
  { label: "Monthly active / registered", value: "37%", target: "35%+", good: true },
  { label: "Booked within 30 days of sign-up", value: "46%", target: "50%+", good: false },
  { label: "Consultation completion", value: "93%", target: "90%+", good: true },
  { label: "Orders fulfilled on time", value: "95.6%", target: "95%+", good: true },
  { label: "Average provider rating", value: "4.6", target: "4.3+", good: true },
  { label: "90-day returning users", value: "38%", target: "40%+", good: false },
  { label: "Payment success", value: "97.8%", target: "97%+", good: true },
  { label: "Uptime (30 days)", value: "99.95%", target: "99.9%", good: true },
];

export default function Page() {
  return (
    <DemoGate title="Analytics" description="Analytics dashboards." todo="Analytics backed by the data warehouse.">
      <PageHeader title="Analytics" description="Progress against the launch success metrics. Figures are aggregated; no individual health data." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {metrics.map((metric) => (
          <StatCard key={metric.label} label={metric.label} value={metric.value} delta={{ value: metric.good ? "On target" : "Below target", good: metric.good }} hint={`Target ${metric.target}`} />
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Gross merchandise value per month"><ColumnChart data={monthlyGmv} format="naira" label="GMV" /><p className="mt-1 text-xs text-text-muted">December is month to date.</p></Panel>
        <Panel title="Completed consultations per month"><ColumnChart data={monthlyConsults} format="count" label="Consultations" /><p className="mt-1 text-xs text-text-muted">December is month to date.</p></Panel>
      </div>
      <SampleNote />
    </DemoGate>
  );
}

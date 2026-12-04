import type { Metadata } from "next";
import Link from "next/link";
import { AlertIcon, ChartIcon, PackageIcon, ShieldCheck, UsersIcon } from "@health-aid/ui/icons";
import { ColumnChart } from "@/components/column-chart";
import { Badge, DemoGate, LinkCard, PageHeader, Panel, SampleNote, StatCard } from "@/components/kit";
import { disputes, monthlyConsults, naira, verificationQueue } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export const metadata: Metadata = { title: "Admin overview" };

export default function Page() {
  return (
    <DemoGate title="Admin" description="Operations overview." todo="Admin dashboard with role-based access and MFA.">
      <PageHeader title="Operations overview" description="Platform health, queues and key metrics." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Registered users" value="18,240" delta={{ value: "+8.2%", good: true }} hint="this month" icon={UsersIcon} />
        <StatCard label="GMV this month" value={naira(1290000000)} hint="Month to date" icon={ChartIcon} />
        <StatCard label="Payment success" value="97.8%" delta={{ value: "+0.4 pts", good: true }} hint="7-day" icon={PackageIcon} />
        <StatCard label="Platform uptime" value="99.95%" hint="30-day" icon={ShieldCheck} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Completed consultations per month" action={<Link href="/admin/analytics" className="text-sm font-medium text-brand-700">Analytics</Link>}>
          <ColumnChart data={monthlyConsults} format="count" label="Consultations" />
          <p className="mt-1 text-xs text-text-muted">December is month to date.</p>
        </Panel>
        <div className="space-y-6">
          <Panel title="Verification queue" action={<Link href="/admin/verification" className="text-sm font-medium text-brand-700">Review</Link>}>
            <ul className="space-y-2">
              {verificationQueue.slice(0, 3).map((item) => (
                <li key={item.id} className="flex items-center gap-3 text-sm"><span className="min-w-0 flex-1 truncate"><span className="font-medium">{item.name}</span><span className="block text-xs text-text-muted">{item.type}</span></span><Badge tone={statusOf(item.status).tone}>{statusOf(item.status).label}</Badge></li>
              ))}
            </ul>
          </Panel>
          <Panel title="Open disputes" action={<Link href="/admin/disputes" className="text-sm font-medium text-brand-700">Resolve</Link>}>
            <ul className="space-y-2">
              {disputes.map((item) => (
                <li key={item.id} className="flex items-center gap-3 text-sm"><AlertIcon className="size-4 text-amber-600" /><span className="min-w-0 flex-1 truncate">{item.reason}</span><span className="text-xs text-text-muted">{item.age}</span></li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <LinkCard href="/admin/content" icon={ShieldCheck} title="Content moderation" subtitle="4 items awaiting review" />
        <LinkCard href="/admin/commissions" icon={ChartIcon} title="Commissions & pricing" subtitle="5 category rules" />
        <LinkCard href="/admin/audit-logs" icon={PackageIcon} title="Audit logs" subtitle="Every staff action, searchable" />
      </div>
      <SampleNote />
    </DemoGate>
  );
}

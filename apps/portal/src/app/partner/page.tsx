import type { Metadata } from "next";
import Link from "next/link";
import { AlertIcon, CalendarIcon, FlaskIcon, PackageIcon, StarIcon, WalletIcon } from "@health-aid/ui/icons";
import { ColumnChart } from "@/components/column-chart";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, StatCard, btn, btnSecondary } from "@/components/kit";
import { inventory, naira, partnerBookings, partnerOrders, weeklyBookings } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export const metadata: Metadata = { title: "Partner overview" };

export default function Page() {
  const lowStock = inventory.filter((item) => item.stock <= item.reorder);
  return (
    <DemoGate title="Partner overview" description="Bookings, orders, results and payouts at a glance." todo="Partner dashboard backed by the partner API.">
      <PageHeader title="Good morning, Demo Diagnostics Lab" description="Here's what needs your attention today." actions={<><Link href="/partner/results" className={btn}>Upload results</Link><Link href="/partner/calendar" className={btnSecondary}>Edit availability</Link></>} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Bookings today" value="12" delta={{ value: "+3", good: true }} hint="vs last Friday" icon={CalendarIcon} />
        <StatCard label="Results pending" value="4" hint="2 due within 6 hours" icon={FlaskIcon} />
        <StatCard label="Orders to review" value={String(partnerOrders.filter((order) => order.status === "pharmacist_review").length)} hint="Prescription checks" icon={PackageIcon} />
        <StatCard label="Next payout" value={naira(98500000)} hint="Est. 16 Dec, net of commission" icon={WalletIcon} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Bookings per week" action={<span className="text-xs text-text-muted">Last 8 weeks</span>}>
          <ColumnChart data={weeklyBookings} format="count" label="Bookings" />
        </Panel>
        <div className="space-y-6">
          <Panel title="Needs attention">
            <ul className="space-y-3 text-sm">
              {lowStock.map((item) => (
                <li key={item.sku} className="flex items-start gap-3"><AlertIcon className="mt-0.5 size-4 shrink-0 text-amber-600" /><span><span className="font-medium">{item.name}</span> is {item.stock === 0 ? "out of stock" : "low on stock"} ({item.stock} left)</span></li>
              ))}
              <li className="flex items-start gap-3"><AlertIcon className="mt-0.5 size-4 shrink-0 text-red-600" /><span>Facility licence expires in 28 days. <Link href="/partner/onboarding" className="font-medium text-brand-700">Upload renewal</Link></span></li>
            </ul>
          </Panel>
          <Panel title="Rating">
            <p className="flex items-center gap-2 text-3xl font-semibold text-brand-900"><StarIcon className="size-7 text-amber-400" />4.7</p>
            <p className="mt-1 text-sm text-text-muted">From 140 verified reviews · 92% on-time results</p>
          </Panel>
        </div>
      </div>
      <Panel title="Today's bookings" className="mt-6" action={<Link href="/partner/bookings" className="text-sm font-medium text-brand-700">View all</Link>}>
        <ul className="divide-y divide-border">
          {partnerBookings.slice(0, 4).map((booking) => (
            <li key={booking.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="w-28 font-mono text-xs text-text-muted">{booking.id}</span>
              <span className="min-w-0 flex-1"><span className="font-medium">{booking.service}</span><span className="block text-xs text-text-muted">{booking.patient} · {booking.mode}</span></span>
              <span className="text-text-muted">{booking.when}</span>
              <Badge tone={statusOf(booking.status).tone}>{statusOf(booking.status).label}</Badge>
            </li>
          ))}
        </ul>
      </Panel>
      <SampleNote />
    </DemoGate>
  );
}

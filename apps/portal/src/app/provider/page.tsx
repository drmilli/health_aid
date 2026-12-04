import type { Metadata } from "next";
import Link from "next/link";
import { CalendarIcon, ClockIcon, StarIcon, VideoIcon, WalletIcon } from "@health-aid/ui/icons";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, StatCard, btn } from "@/components/kit";
import { naira, onDemandQueue, todayAppointments } from "@/features/sample/data";
import { statusOf } from "@/features/sample/status";

export const metadata: Metadata = { title: "Today" };

export default function Page() {
  const next = todayAppointments.find((item) => item.status === "waiting") ?? todayAppointments.find((item) => item.status === "upcoming");
  return (
    <DemoGate title="Today" description="Your consultations today." todo="Provider dashboard backed by the telehealth API.">
      <PageHeader title="Good morning, Dr. Okonkwo" description="Friday, 4 December · 5 consultations scheduled" actions={<Link href="/provider/consult-room" className={btn}><VideoIcon className="size-4" />Open consult room</Link>} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Consultations today" value={String(todayAppointments.length)} hint="1 completed" icon={CalendarIcon} />
        <StatCard label="On-demand queue" value={String(onDemandQueue.length)} hint="Longest wait 9 min" icon={ClockIcon} />
        <StatCard label="This week's earnings" value={naira(15200000)} delta={{ value: "+6%", good: true }} hint="vs last week" icon={WalletIcon} />
        <StatCard label="Rating" value="4.9" hint="128 verified reviews" icon={StarIcon} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Schedule" action={<Link href="/provider/schedule" className="text-sm font-medium text-brand-700">Full schedule</Link>}>
          <ol className="space-y-2">
            {todayAppointments.map((item) => (
              <li key={item.id} className={`flex flex-wrap items-center gap-3 rounded-xl p-3 ring-1 ${item.id === next?.id ? "bg-brand-50 ring-brand-300" : "ring-border"}`}>
                <span className="w-12 text-sm font-semibold text-brand-900">{item.time}</span>
                <span className="min-w-0 flex-1 basis-32 text-sm"><span className="block truncate font-medium">{item.patient}, {item.age}</span><span className="block truncate text-xs text-text-muted">{item.reason}</span></span>
                <Badge tone="muted" className="hidden sm:inline-flex">{item.format}</Badge>
                <Badge tone={statusOf(item.status).tone}>{statusOf(item.status).label}</Badge>
                {item.status === "waiting" && <Link href="/provider/consult-room" className="text-xs font-semibold text-brand-700">Join</Link>}
              </li>
            ))}
          </ol>
        </Panel>
        <div className="space-y-6">
          <Panel title="On-demand queue" action={<Badge tone="warning">{onDemandQueue.length} waiting</Badge>}>
            <ul className="space-y-2">
              {onDemandQueue.map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-xl bg-surface-muted p-3 text-sm">
                  <span className="flex-1"><span className="font-medium">{item.reason}</span><span className="block text-xs text-text-muted">Waiting {item.waiting}</span></span>
                  <Link href="/provider/consult-room" className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white">Accept</Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-text-muted">You can pause on-demand requests at any time from Schedule.</p>
          </Panel>
          <Panel title="Reminders">
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-text">
              <li>2 consultation summaries to finish</li>
              <li>Licence re-validation due in 4 months</li>
              <li>1 referral awaiting facility confirmation</li>
            </ul>
          </Panel>
        </div>
      </div>
      <SampleNote />
    </DemoGate>
  );
}

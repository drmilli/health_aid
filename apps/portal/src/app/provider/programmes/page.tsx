import type { Metadata } from "next";
import { Badge, DemoGate, PageHeader, Panel, SampleNote, btn } from "@/components/kit";
import { programmes } from "@/features/sample/data";

export const metadata: Metadata = { title: "Programmes" };

export default function Page() {
  return (
    <DemoGate title="Programmes" description="Physiotherapy programmes." todo="Exercise plans, sessions and progress notes.">
      <PageHeader title="Programmes" description="Exercise plans, sessions and progress notes for physiotherapy and rehabilitation." actions={<button type="button" className={btn}>New programme</button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {programmes.map((item) => {
          const percent = Math.round((item.progress / item.total) * 100);
          return (
            <Panel key={item.id}>
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-semibold text-brand-900">{item.plan}</p><p className="text-sm text-text-muted">{item.patient} · {item.id}</p></div>
                <Badge tone={item.progress === item.total ? "success" : "brand"}>{item.progress === item.total ? "Completed" : "Active"}</Badge>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs text-text-muted"><span>Sessions {item.progress}/{item.total}</span><span>{percent}%</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${item.plan} progress`}>
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${percent}%` }} />
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-surface-muted p-2.5"><dt className="text-xs text-text-muted">Next session</dt><dd className="font-medium">{item.nextSession}</dd></div>
                <div className="rounded-xl bg-surface-muted p-2.5"><dt className="text-xs text-text-muted">Home exercise adherence</dt><dd className="font-medium">{item.adherence}% (patient-reported)</dd></div>
              </dl>
              <div className="mt-4 flex gap-3 text-xs font-semibold text-brand-700"><button type="button">Edit plan</button><button type="button">Add progress note</button></div>
            </Panel>
          );
        })}
      </div>
      <SampleNote />
    </DemoGate>
  );
}

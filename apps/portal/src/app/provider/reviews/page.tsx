import type { Metadata } from "next";
import { StarIcon } from "@health-aid/ui/icons";
import { Badge, DemoGate, PageHeader, Panel, SampleNote } from "@/components/kit";

export const metadata: Metadata = { title: "Reviews" };

const reviews = [
  { id: "r1", rating: 5, tags: ["Listened well", "Clear explanation"], text: "Sample review text.", date: "2 Dec" },
  { id: "r2", rating: 5, tags: ["On time"], text: "", date: "28 Nov" },
  { id: "r3", rating: 4, tags: ["Easy to connect"], text: "Sample review text.", date: "25 Nov" },
];
const breakdown = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: { 5: 104, 4: 19, 3: 4, 2: 1, 1: 0 }[stars]! }));

export default function Page() {
  const total = breakdown.reduce((sum, item) => sum + item.count, 0);
  return (
    <DemoGate title="Reviews" description="Verified patient reviews." todo="Reviews via the reviews API.">
      <PageHeader title="Reviews" description="Only patients who completed a consultation can review. Reviews are moderated and anonymous by default." />
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Panel>
          <p className="flex items-center gap-2 text-4xl font-semibold text-brand-900"><StarIcon className="size-8 text-amber-400" />4.9</p>
          <p className="text-sm text-text-muted">{total} verified reviews</p>
          <ul className="mt-4 space-y-1.5">
            {breakdown.map((item) => (
              <li key={item.stars} className="flex items-center gap-2 text-xs">
                <span className="w-10">{item.stars} star</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-brand-50"><span className="block h-full rounded-full bg-brand-600" style={{ width: `${(item.count / total) * 100}%` }} /></span>
                <span className="w-8 text-right text-text-muted">{item.count}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Recent">
          <ul className="divide-y divide-border">
            {reviews.map((review) => (
              <li key={review.id} className="py-3">
                <div className="flex items-center gap-2"><span className="flex">{Array.from({ length: 5 }, (_, index) => <StarIcon key={index} className={`size-4 ${index < review.rating ? "text-amber-400" : "text-border"}`} />)}</span><span className="text-xs text-text-muted">{review.date} · Anonymous patient</span></div>
                <div className="mt-2 flex flex-wrap gap-1">{review.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div>
                {review.text && <p className="mt-2 text-sm">{review.text}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <SampleNote />
    </DemoGate>
  );
}

"use client";

import { PageHeader } from "@health-aid/ui";
import { Empty, Loaded, Stat, useLoad } from "@/features/workspace/workspace";
import { api } from "@/lib/api";

const stars = (n: number) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
const month = (ym: string) => new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric" }).format(new Date(`${ym}-01T12:00:00Z`));

/** Published reviews of the clinician's services. Patients' names are never shown. */
export function ReviewsScreen() {
  const state = useLoad(() => api.workspace.provider.reviews());
  return (
    <div>
      <PageHeader title="Reviews" description="What patients said after their visits. Reviews are checked by Health Aid before they're published, and never show the patient's name." />
      <Loaded state={state}>
        {({ items, average, count }) => (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Average rating" value={average != null ? `${average.toFixed(1)} ★` : "—"} tone={4} />
              <Stat label="Published reviews" value={count} tone={0} />
              <Stat label="5-star reviews" value={items.filter((r) => r.rating === 5).length} tone={1} />
            </div>
            {items.length === 0 ? (
              <Empty title="No reviews yet" description="After a visit is marked complete, patients can leave a review. Published ones appear here." />
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {items.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-surface p-4 ring-1 ring-border">
                    <p className="text-lg leading-none tracking-wider text-sun-400" aria-label={`${r.rating} out of 5`}>{stars(r.rating)}</p>
                    <p className="mt-2 text-sm text-text">{r.body}</p>
                    <p className="mt-2 text-xs text-text-muted">{r.service} · {month(r.month)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Loaded>
    </div>
  );
}

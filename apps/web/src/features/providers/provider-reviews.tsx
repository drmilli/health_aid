"use client";

import { useEffect, useState } from "react";
import { reviewsApi, type PublicReviews } from "@health-aid/types";
import { StarIcon } from "@/components/app/icons";
import { apiClient } from "@/lib/api";

const reviews = reviewsApi(apiClient);
const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon key={star} aria-hidden className={star <= value ? "size-3.5 text-amber-400" : "size-3.5 text-border"} />
      ))}
    </span>
  );
}

/** Published, verified reviews of a clinician's service. Reviews never show the patient's name. */
export function ProviderReviews({ serviceId }: { serviceId: string }) {
  const [page, setPage] = useState<PublicReviews | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let live = true;
    reviews.forService(serviceId).then(
      (result) => live && setPage(result),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [serviceId]);

  if (!page || page.items.length === 0) return null;
  const shown = showAll ? page.items : page.items.slice(0, 3);

  return (
    <section aria-labelledby="reviews-title" className="rounded-3xl bg-surface p-5 ring-1 ring-border">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="reviews-title" className="font-semibold text-brand-900">What patients say</h2>
        {page.summary.average !== null && (
          <p className="inline-flex items-center gap-1 text-sm text-text-muted">
            <StarIcon className="size-4 text-amber-400" />
            <span className="font-semibold text-brand-900">{page.summary.average.toFixed(1)}</span>
            · {page.summary.count} {page.summary.count === 1 ? "review" : "reviews"}
          </p>
        )}
      </div>
      <ul className="mt-4 space-y-4">
        {shown.map((review) => (
          <li key={review.id} className="border-t border-border pt-4 first:border-0 first:pt-0">
            <div className="flex items-center justify-between gap-2">
              <Stars value={review.rating} />
              <span className="text-xs text-text-muted">{monthLabel.format(new Date(`${review.month}-01T00:00:00Z`))}</span>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text">{review.body}</p>
          </li>
        ))}
      </ul>
      {page.items.length > 3 && (
        <button type="button" onClick={() => setShowAll((value) => !value)} className="mt-4 text-sm font-semibold text-brand-600">
          {showAll ? "Show fewer" : `Show all ${page.items.length}`}
        </button>
      )}
      <p className="mt-4 text-xs text-text-muted">Only patients who finished a visit can leave a review. Names are never shown.</p>
    </section>
  );
}

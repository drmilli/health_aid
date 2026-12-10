"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isApiError, reviewsApi } from "@health-aid/types";
import { Alert, cn, EmptyState } from "@health-aid/ui";
import { StarIcon } from "@/components/app/icons";
import { Body, Field, Panel, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useBookings } from "@/features/bookings/bookings-provider";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const tags = ["Listened well", "Clear explanation", "On time", "Felt respected", "Easy to connect"];
const reviews = reviewsApi(apiClient);

/** Plain-language reasons a review can't be sent yet. */
function reviewError(error: unknown): string {
  if (isApiError(error) && error.code === "NOT_FOUND")
    return "You can review this visit once your clinician has marked it as complete. Please try again later.";
  if (isApiError(error) && error.code === "CONFLICT") return "You've already reviewed this visit.";
  if (isApiError(error) && error.code === "FORBIDDEN") return "Please finish setting up your account before leaving a review.";
  return apiErrorMessage(error);
}

export function ReviewScreen({ id }: { id: string }) {
  const router = useRouter();
  const { bookings, markReviewed } = useBookings();
  const booking = bookings.find((item) => item.id === id);
  const provider = booking?.provider;
  const [rating, setRating] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!booking || !provider) {
    return (
      <Screen>
        <ScreenHeader title="Leave a review" backHref="/bookings" />
        <Body><EmptyState title="Booking not found" description="You can review a service after it's completed." /></Body>
      </Screen>
    );
  }

  if (booking.reviewed) {
    return (
      <Screen>
        <ScreenHeader title="Leave a review" backHref="/bookings?tab=past" />
        <Body>
          <EmptyState
            title="Thanks for your review"
            description={booking.reviewState === "published" ? "Your review is live on this clinician's page." : booking.reviewState === "rejected" ? "Your review wasn't published because it didn't meet our review guidelines." : booking.reviewState === "withdrawn" ? "You took this review down." : "We'll publish it after a quick check."}
          />
        </Body>
      </Screen>
    );
  }

  async function submit() {
    setSending(true);
    setError(null);
    const body = [picked.join(" · "), text.trim()].filter(Boolean).join("\n\n") || `${rating} out of 5`;
    try {
      await reviews.create({ bookingId: booking!.id, rating, body: body.slice(0, 2000) });
      markReviewed(booking!.id);
      router.push("/bookings?tab=past");
    } catch (failure) {
      setError(reviewError(failure));
      setSending(false);
    }
  }

  return (
    <Screen className="pb-36">
      <ScreenHeader title="Leave a review" backHref="/bookings" />
      <Body>
        <Panel className="text-center">
          <div className="relative mx-auto size-20 overflow-hidden rounded-full bg-brand-50">{provider.photo && <Image src={provider.photo} alt="" fill sizes="80px" className="object-cover object-top" />}</div>
          <p className="mt-3 font-semibold text-brand-900">{provider.name}</p>
          <p className="text-sm text-text-muted">{provider.specialtyLabel}</p>
          <div role="radiogroup" aria-label="Rating" className="mt-5 flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} star${value > 1 ? "s" : ""}`} onClick={() => setRating(value)}>
                <StarIcon className={cn("size-10 transition", value <= rating ? "text-amber-400" : "text-border")} />
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="What went well?">
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const on = picked.includes(tag);
              return (
                <button key={tag} type="button" aria-pressed={on} onClick={() => setPicked((current) => (on ? current.filter((item) => item !== tag) : [...current, tag]))}
                  className={cn("rounded-full border px-3.5 py-2 text-sm", on ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 text-brand-700")}>{tag}</button>
              );
            })}
          </div>
          <div className="mt-4">
            <Field label="Tell others about your experience (optional)" hint="Don't include personal health details.">
              <textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} maxLength={1800} className={`${inputClass} h-auto py-3`} />
            </Field>
          </div>
        </Panel>
        <Alert tone="info" title="Verified review">Only people who finished a visit can leave a review. It&apos;s posted without your name, after a quick check by our team.</Alert>
        {error && <Alert tone="danger">{error}</Alert>}
      </Body>
      <StickyAction>
        <button type="button" disabled={!rating || sending} onClick={() => void submit()} className={primaryButton}>{sending ? "Sending…" : "Submit review"}</button>
      </StickyAction>
    </Screen>
  );
}

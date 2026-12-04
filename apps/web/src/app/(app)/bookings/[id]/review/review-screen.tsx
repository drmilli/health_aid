"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, cn, EmptyState } from "@health-aid/ui";
import { StarIcon } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useBookings } from "@/features/bookings/bookings-provider";
import { sampleProviders } from "@/features/providers/api";

const tags = ["Listened well", "Clear explanation", "On time", "Felt respected", "Easy to connect"];

export function ReviewScreen({ id }: { id: string }) {
  const router = useRouter();
  const { bookings, markReviewed } = useBookings();
  const booking = bookings.find((item) => item.id === id);
  const provider = booking && sampleProviders.find((item) => item.id === booking.providerId);
  const [rating, setRating] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState<"name" | "anonymous">("anonymous");

  if (!booking || !provider) {
    return (
      <Screen>
        <ScreenHeader title="Leave a review" backHref="/bookings" />
        <Body><EmptyState title="Booking not found" description="You can review a service after it's completed." /></Body>
      </Screen>
    );
  }

  function submit() {
    markReviewed(booking!.id);
    router.push("/bookings?tab=past");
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
              <textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} className={`${inputClass} h-auto py-3`} />
            </Field>
          </div>
          <div className="mt-4">
            <ChoiceChips name="anon" value={anonymous} onChange={setAnonymous} options={[{ value: "anonymous", label: "Post anonymously" }, { value: "name", label: "Show my first name" }]} />
          </div>
        </Panel>
        <Alert tone="info" title="Verified review">Only people who completed a booking can leave a review. Reviews are moderated.</Alert>
      </Body>
      <StickyAction>
        <button type="button" disabled={!rating} onClick={submit} className={primaryButton}>Submit review</button>
      </StickyAction>
    </Screen>
  );
}

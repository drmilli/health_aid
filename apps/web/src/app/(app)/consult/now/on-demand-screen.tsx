"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@health-aid/ui";
import { ClockIcon, VideoIcon } from "@/components/app/icons";
import { Body, ChoiceChips, Field, Panel, Screen, StickyAction, inputClass, primaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useBookings } from "@/features/bookings/bookings-provider";
import { lagosToday, sampleProviders } from "@/features/providers/api";
import type { ConsultFormat } from "@/features/providers/types";

const queues = [
  { value: "p1", label: "Primary care", wait: "About 10 min" },
  { value: "p5", label: "Counselling", wait: "About 25 min" },
];

export function OnDemandScreen() {
  const router = useRouter();
  const { addBooking } = useBookings();
  const [queue, setQueue] = useState("p1");
  const [format, setFormat] = useState<ConsultFormat>("video");
  const [reason, setReason] = useState("");
  const wait = queues.find((item) => item.value === queue)!.wait;

  function start() {
    const now = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date());
    const sample = sampleProviders.find((item) => item.id === queue);
    const provider = { name: sample?.name ?? "Clinician", specialtyLabel: sample?.specialtyLabel ?? "Consultation", photo: sample?.photo ?? null };
    void addBooking({ providerId: queue, provider, date: lagosToday(), time: now, format, reason: reason.trim() }).then(({ booking }) => router.push(`/consult/${booking.id}`));
  }

  return (
    <Screen className="pb-36">
      <ScreenHeader title="See a doctor now" backHref="/dashboard" />
      <Body>
        <div className="rounded-3xl bg-brand-900 p-6 text-white">
          <VideoIcon className="size-7" />
          <h2 className="mt-3 text-xl font-semibold">Join the queue for the next available clinician</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-white/80"><ClockIcon className="size-4" />Estimated wait: {wait} (sample)</p>
        </div>
        <Panel title="Choose a service">
          <ChoiceChips name="queue" value={queue} onChange={setQueue} options={queues.map(({ value, label }) => ({ value, label }))} />
          <p className="mb-2 mt-5 text-sm font-medium">Consultation type</p>
          <ChoiceChips name="format" value={format} onChange={setFormat} options={[{ value: "video", label: "Video" }, { value: "audio", label: "Audio" }, { value: "chat", label: "Chat" }]} />
          <div className="mt-5">
            <Field label="What would you like help with?">
              <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className={`${inputClass} h-auto py-3`} placeholder="Describe your main concern" />
            </Field>
          </div>
        </Panel>
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">Not for emergencies. If you need urgent help, contact local emergency services or go to the nearest hospital.</p>
        <Alert tone="warning" title="Preview">No clinician is connected in the preview. You&apos;ll go to a sample waiting room.</Alert>
      </Body>
      <StickyAction>
        <button type="button" disabled={reason.trim().length < 3} onClick={start} className={primaryButton}>Join the queue</button>
      </StickyAction>
    </Screen>
  );
}

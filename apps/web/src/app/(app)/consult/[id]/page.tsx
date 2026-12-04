import type { Metadata } from "next";
import { VideoIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { ConsultRoom } from "./consult-room";

export const metadata: Metadata = { title: "Consultation" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <PreviewGate
      title="Consultation"
      icon={VideoIcon}
      backHref="/bookings"
      description="The waiting room, device check and video, audio or chat consultation will open here once a video provider is selected."
    >
      <ConsultRoom id={id} />
    </PreviewGate>
  );
}

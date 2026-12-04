import type { Metadata } from "next";
import { FileIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { SummaryScreen } from "./summary-screen";

export const metadata: Metadata = { title: "Consultation summary" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <PreviewGate title="Consultation summary" icon={FileIcon} backHref="/bookings" description="Visit notes, e-prescriptions, test orders, referrals and follow-ups will appear here after each consultation.">
      <SummaryScreen id={id} />
    </PreviewGate>
  );
}

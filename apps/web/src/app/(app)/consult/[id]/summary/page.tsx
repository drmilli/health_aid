import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { FileIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Consultation summary" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Consultation summary" icon={FileIcon} backHref="/bookings" description="Visit notes, e-prescriptions, test orders, referrals and follow-ups will appear here after each consultation." />;
}

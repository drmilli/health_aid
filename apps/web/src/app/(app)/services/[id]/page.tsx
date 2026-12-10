import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { CalendarIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Book a service" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Book a service" icon={CalendarIcon} backHref="/dashboard" description="Service pages with prices, preparation instructions, reviews and real-time slots are coming soon." />;
}

import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { HeartIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Preventive & wellness" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Preventive & wellness" icon={HeartIcon} description="Vaccinations, screenings, dental and eye checks, home nursing, physiotherapy programmes and a separate beauty and wellness catalogue." />;
}

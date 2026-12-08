import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { FlaskIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Labs & imaging" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Labs & imaging" icon={FlaskIcon} description="Book lab tests, health packages and imaging at partner centres or with home sample collection, and get results securely in your records." />;
}

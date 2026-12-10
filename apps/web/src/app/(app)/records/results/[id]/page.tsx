import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { FlaskIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Result" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Result" icon={FlaskIcon} backHref="/dashboard" description="Secure results with PDF reports, values and trends are coming soon." />;
}

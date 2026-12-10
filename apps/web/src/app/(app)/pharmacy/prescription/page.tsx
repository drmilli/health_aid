import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { UploadIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Upload prescription" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Upload prescription" icon={UploadIcon} backHref="/pharmacy" description="Upload a prescription for a licensed pharmacist to verify and fill." />;
}

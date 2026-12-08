import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { FolderIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Health records" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Health records" icon={FolderIcon} description="Your visits, prescriptions, results, vaccinations and documents in one place, shared only when you choose." />;
}

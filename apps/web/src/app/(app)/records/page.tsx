import type { Metadata } from "next";
import { FolderIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { RecordsScreen, type RecordsTab } from "./records-screen";

export const metadata: Metadata = { title: "Health records" };

const tabs: RecordsTab[] = ["visits", "prescriptions", "results", "vaccinations", "documents", "sharing"];

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return (
    <PreviewGate title="Health records" icon={FolderIcon} description="Your visits, prescriptions, results, vaccinations and documents in one place, shared only when you choose.">
      <RecordsScreen initialTab={tabs.find((item) => item === tab) ?? "visits"} />
    </PreviewGate>
  );
}

import type { Metadata } from "next";
import { UsersIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { FamilyScreen } from "./family-screen";

export const metadata: Metadata = { title: "Family" };

export default function Page() {
  return (
    <PreviewGate title="Family" icon={UsersIcon} description="Manage care for children, parents and dependants under one account, with permission controls.">
      <FamilyScreen />
    </PreviewGate>
  );
}

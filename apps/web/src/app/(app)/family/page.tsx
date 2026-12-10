import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { UsersIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Family" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Family" icon={UsersIcon} description="Manage care for children, parents and dependants under one account, with permission controls." />;
}

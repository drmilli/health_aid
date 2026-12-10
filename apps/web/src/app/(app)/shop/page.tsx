import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { CartIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Equipment shop" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Equipment shop" icon={CartIcon} description="Medical equipment, consumables and hygiene products from verified vendors, with warranties, installation and rentals." />;
}

import type { Metadata } from "next";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { CartIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Cart" };

// Not connected to the API yet. Hidden from navigation until it is.
export default function Page() {
  return <ComingSoonScreen title="Cart" icon={CartIcon} description="Checkout with delivery or pickup, transparent fees and pharmacist verification is coming soon." />;
}

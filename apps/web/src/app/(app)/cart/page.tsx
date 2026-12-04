import type { Metadata } from "next";
import { CartIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { CartScreen } from "./cart-screen";

export const metadata: Metadata = { title: "Cart" };

export default function Page() {
  return (
    <PreviewGate title="Cart" icon={CartIcon} description="Checkout with delivery or pickup, transparent fees and pharmacist verification is coming soon.">
      <CartScreen />
    </PreviewGate>
  );
}

import type { Metadata } from "next";
import { CartIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { ShopScreen } from "./shop-screen";

export const metadata: Metadata = { title: "Equipment shop" };

export default function Page() {
  return (
    <PreviewGate title="Equipment shop" icon={CartIcon} description="Medical equipment, consumables and hygiene products from verified vendors, with warranties, installation and rentals.">
      <ShopScreen />
    </PreviewGate>
  );
}

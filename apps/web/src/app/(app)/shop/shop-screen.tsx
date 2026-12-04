"use client";

import { ShieldCheck } from "@/components/app/icons";
import { products, type Product, type ProductCategory } from "@/features/commerce/catalog";
import { CatalogScreen } from "@/features/commerce/catalog-screen";

type Tab = "all" | Exclude<ProductCategory, "medicine">;
const tabs: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "equipment", label: "Equipment" },
  { value: "consumable", label: "Consumables" },
  { value: "hygiene", label: "Hygiene & wellness" },
];
const items = products.filter((item) => item.category !== "medicine");
const filter = (product: Product, tab: Tab) => tab === "all" || product.category === tab;

export function ShopScreen() {
  return (
    <CatalogScreen
      title="Equipment shop"
      tabs={tabs}
      filter={filter}
      items={items}
      placeholder="Search equipment and supplies"
      intro={
        <p className="flex items-center gap-2 rounded-2xl bg-success-50 px-4 py-3 text-sm text-success-700">
          <ShieldCheck className="size-4 shrink-0" /> Vendors are listed only after their compliance documents are verified.
        </p>
      }
    />
  );
}

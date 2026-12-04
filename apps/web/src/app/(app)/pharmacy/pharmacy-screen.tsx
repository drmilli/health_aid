"use client";

import Link from "next/link";
import { ChevronRight, PackageIcon, RefreshIcon, UploadIcon } from "@/components/app/icons";
import { products } from "@/features/commerce/catalog";
import { CatalogScreen } from "@/features/commerce/catalog-screen";
import { useStore } from "@/features/commerce/store-provider";
import { prescriptions } from "@/features/records/sample";

type Tab = "all" | "otc" | "rx";
const tabs: { value: Tab; label: string }[] = [
  { value: "all", label: "All medicines" },
  { value: "otc", label: "Over the counter" },
  { value: "rx", label: "Prescription only" },
];
const medicines = products.filter((item) => item.category === "medicine");
const filter = (product: (typeof products)[number], tab: Tab) => tab === "all" || (tab === "rx" ? Boolean(product.prescriptionOnly) : !product.prescriptionOnly);

function Intro() {
  const { orders } = useStore();
  const refillable = prescriptions.filter((item) => item.refillable && item.status === "active");
  const active = orders.find((order) => !["delivered", "cancelled"].includes(order.status));
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Link href="/pharmacy/prescription" className="group relative overflow-hidden rounded-3xl bg-brand-900 p-5 text-white md:col-span-1">
        <UploadIcon className="size-6" />
        <p className="mt-3 font-semibold">Upload a prescription</p>
        <p className="mt-1 text-sm text-white/80">A licensed pharmacist checks it before anything is dispatched.</p>
      </Link>
      <Link href="/records?tab=prescriptions" className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border hover:ring-brand-200">
        <RefreshIcon className="size-[22px] shrink-0 text-brand-700" />
        <span className="flex-1">
          <span className="block font-medium text-brand-900">Refills</span>
          <span className="block text-xs text-text-muted">{refillable.length ? `${refillable.length} prescription ready to refill` : "No refills due"}</span>
        </span>
        <ChevronRight className="size-4 text-text-muted" />
      </Link>
      <Link href={active ? `/orders/${active.id}` : "/orders"} className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border hover:ring-brand-200">
        <PackageIcon className="size-[22px] shrink-0 text-brand-700" />
        <span className="flex-1">
          <span className="block font-medium text-brand-900">Track orders</span>
          <span className="block text-xs text-text-muted">{active ? `${active.id} in progress` : "See your order history"}</span>
        </span>
        <ChevronRight className="size-4 text-text-muted" />
      </Link>
    </div>
  );
}

export function PharmacyScreen() {
  return <CatalogScreen title="Pharmacy" tabs={tabs} filter={filter} items={medicines} intro={<Intro />} placeholder="Search medicines" />;
}

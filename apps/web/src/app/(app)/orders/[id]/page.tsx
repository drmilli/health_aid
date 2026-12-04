import type { Metadata } from "next";
import { PackageIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { OrderScreen } from "./order-screen";

export const metadata: Metadata = { title: "Order" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string }> }) {
  const [{ id }, { placed }] = await Promise.all([params, searchParams]);
  return (
    <PreviewGate title="Order" icon={PackageIcon} backHref="/dashboard" description="Order tracking is coming soon.">
      <OrderScreen id={id} placed={placed === "1"} />
    </PreviewGate>
  );
}

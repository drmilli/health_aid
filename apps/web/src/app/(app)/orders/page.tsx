import type { Metadata } from "next";
import { PackageIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { OrdersScreen } from "./orders-screen";

export const metadata: Metadata = { title: "Orders" };

export default function Page() {
  return (
    <PreviewGate title="Orders" icon={PackageIcon} description="Track pharmacy and equipment orders, approve substitutions and reorder in one tap.">
      <OrdersScreen />
    </PreviewGate>
  );
}

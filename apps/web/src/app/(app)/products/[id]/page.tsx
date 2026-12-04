import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PillIcon } from "@/components/app/icons";
import { productById } from "@/features/commerce/catalog";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { env } from "@/lib/env";
import { ProductScreen } from "./product-screen";

export const metadata: Metadata = { title: "Product" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = env.demoMode ? productById(id) : undefined;
  if (env.demoMode && !product) notFound();
  return (
    <PreviewGate title="Product" icon={PillIcon} backHref="/dashboard" description="Product pages with prices, specifications and verified sellers are coming soon.">
      {product && <ProductScreen product={product} />}
    </PreviewGate>
  );
}

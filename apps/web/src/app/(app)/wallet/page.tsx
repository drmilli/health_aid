import type { Metadata } from "next";
import { WalletIcon } from "@/components/app/icons";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { WalletScreen } from "./wallet-screen";

export const metadata: Metadata = { title: "Wallet" };

export default async function Page({ searchParams }: { searchParams: Promise<{ receipt?: string }> }) {
  const { receipt } = await searchParams;
  return (
    <PreviewGate title="Wallet" icon={WalletIcon} description="Top up, track refunds and promotional credits, and download receipts and statements.">
      <WalletScreen receipt={receipt ?? null} />
    </PreviewGate>
  );
}

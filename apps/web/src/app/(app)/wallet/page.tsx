import type { Metadata } from "next";
import { WalletScreen } from "./wallet-screen";

export const metadata: Metadata = { title: "Wallet" };

export default async function Page({ searchParams }: { searchParams: Promise<{ receipt?: string }> }) {
  const { receipt } = await searchParams;
  return <WalletScreen receipt={receipt ?? null} />;
}

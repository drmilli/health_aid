import type { Metadata } from "next";
import { WalletScreen } from "./wallet-screen";

export const metadata: Metadata = { title: "Wallet settings" };

export default function Page() {
  return <WalletScreen />;
}

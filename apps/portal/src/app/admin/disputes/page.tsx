import type { Metadata } from "next";
import { Suspense } from "react";
import { DisputesScreen } from "./disputes-screen";

export const metadata: Metadata = { title: "Disputes & refunds" };

export default function Page() {
  return <Suspense><DisputesScreen /></Suspense>;
}

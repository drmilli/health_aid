import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentReturnScreen } from "./payment-return-screen";

export const metadata: Metadata = { title: "Payment" };

export default function Page() {
  return (
    <Suspense>
      <PaymentReturnScreen />
    </Suspense>
  );
}

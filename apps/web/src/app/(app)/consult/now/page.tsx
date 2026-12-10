import type { Metadata } from "next";
import { Suspense } from "react";
import { ConsultNowScreen } from "./consult-now-screen";

export const metadata: Metadata = { title: "See a clinician now" };

export default function Page() {
  return (
    <Suspense>
      <ConsultNowScreen />
    </Suspense>
  );
}

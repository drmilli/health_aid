import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "../sign-in/sign-in-form";

export const metadata: Metadata = { title: "Create account" };

export default function Page() {
  return (
    <Suspense>
      <SignInForm mode="sign-up" />
    </Suspense>
  );
}

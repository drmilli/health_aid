"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, Spinner, TextField } from "@health-aid/ui";
import { requestOtpSchema } from "@health-aid/validation";
import { useSession } from "@/features/auth";
import { AuthHeading, AuthSteps, OrDivider, authField, authPrimary, authSecondary } from "@/features/auth/auth-ui";
import { authErrorMessage } from "@/features/auth/error-message";
import { pendingEmail, safeNext } from "@/features/auth/pending-email";
import { api } from "@/lib/api";
import { env } from "@/lib/env";

/**
 * Email step for both sign-in and sign-up. The API uses one passwordless flow for both:
 * an existing email signs in, a new one creates an account and goes on to profile setup.
 */
export function SignInForm({ mode = "sign-in" }: { mode?: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { session, enterDemo } = useSession();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const signUp = mode === "sign-up";
  const query = next !== "/dashboard" ? `?next=${encodeURIComponent(next)}` : "";

  useEffect(() => {
    if (session.status === "authenticated") router.replace(session.user.onboardingRequired ? "/onboarding" : next);
  }, [session, next, router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const parsed = requestOtpSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }
    setFieldError(undefined);
    setLoading(true);
    try {
      await api.auth.requestEmailOtp(parsed.data);
      pendingEmail.set(parsed.data.email);
      router.push(`/verify?next=${encodeURIComponent(next)}${signUp ? "&new=1" : ""}`);
    } catch (caught) {
      setError(authErrorMessage(caught));
      setLoading(false);
    }
  }

  return (
    <div>
      {signUp && <AuthSteps current={1} />}
      <AuthHeading title={signUp ? "Create your account" : "Welcome back"}>
        {signUp
          ? "Start with your email. We'll send a code to confirm it, then you'll add a few details."
          : "Enter your email and we'll send you a 6-digit code. No password to remember."}
      </AuthHeading>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
        <TextField
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldError}
          required
          className={authField}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <button type="submit" disabled={loading} className={authPrimary}>
          {loading && <Spinner size="sm" label="" />}
          {signUp ? "Create account" : "Continue"}
        </button>
      </form>

      {env.demoMode && (
        <div className="mt-6 space-y-6">
          <OrDivider />
          <div>
            <button
              type="button"
              className={authSecondary}
              onClick={() => {
                enterDemo();
                router.replace("/dashboard");
              }}
            >
              Explore the demo
            </button>
            <p className="mt-2 text-center text-xs text-text-muted">Sample data only. No account needed.</p>
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-text-muted">
        {signUp ? "Already have an account? " : "New to Health Aid? "}
        <Link href={`${signUp ? "/sign-in" : "/sign-up"}${query}`} className="font-semibold text-brand-700 hover:text-brand-900">
          {signUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
      <p className="mt-4 text-center text-xs leading-relaxed text-text-muted">
        By continuing you agree to Health Aid&apos;s terms and privacy policy.
      </p>
    </div>
  );
}

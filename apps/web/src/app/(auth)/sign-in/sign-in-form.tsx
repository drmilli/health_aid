"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, Button, TextField } from "@health-aid/ui";
import { requestOtpSchema } from "@health-aid/validation";
import { useSession } from "@/features/auth";
import { authErrorMessage } from "@/features/auth/error-message";
import { pendingEmail, safeNext } from "@/features/auth/pending-email";
import { api } from "@/lib/api";
import { env } from "@/lib/env";

export function SignInForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { session, enterDemo } = useSession();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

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
      router.push(`/verify?next=${encodeURIComponent(next)}`);
    } catch (caught) {
      setError(authErrorMessage(caught));
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-brand-900">Welcome</h1>
      <p className="mt-2 text-text-muted">Sign in or create your account with your email. We&apos;ll send you a 6-digit code.</p>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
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
          className="h-13 rounded-2xl"
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <Button type="submit" size="lg" loading={loading} className="h-14 w-full rounded-full text-base">
          Continue
        </Button>
      </form>

      {env.demoMode && (
        <div className="mt-6">
          <div className="flex items-center gap-3 text-xs text-text-muted">
            <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
          </div>
          <Button
            variant="secondary"
            size="lg"
            className="mt-6 h-14 w-full rounded-full text-base"
            onClick={() => {
              enterDemo();
              router.replace("/dashboard");
            }}
          >
            Explore the demo
          </Button>
          <p className="mt-2 text-center text-xs text-text-muted">Sample data only. No account needed.</p>
        </div>
      )}

      <p className="mt-10 text-center text-xs leading-relaxed text-text-muted">
        Health Aid is not an emergency service. By continuing you agree to our terms and privacy policy.{" "}
        <Link href="/" className="font-medium text-brand-600">Back to home</Link>
      </p>
    </div>
  );
}

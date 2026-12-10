"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Alert, cn, Spinner } from "@health-aid/ui";
import { ChevronLeft } from "@/components/app/icons";
import { AuthHeading, AuthSteps, authPrimary } from "@/features/auth/auth-ui";
import { otpCodeSchema } from "@health-aid/validation";
import { useSession } from "@/features/auth";
import { authErrorMessage } from "@/features/auth/error-message";
import { pendingEmail, safeNext } from "@/features/auth/pending-email";
import { testCode } from "@/features/auth/test-code";
import { api } from "@/lib/api";

const RESEND_SECONDS = 60;
const noopSubscribe = () => () => {};

export function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const isNew = params.get("new") === "1";
  const back = isNew ? "/sign-up" : "/sign-in";
  const { signIn } = useSession();
  // Read the pending email from sessionStorage without a setState-in-effect round trip.
  const email = useSyncExternalStore(noopSubscribe, pendingEmail.get, () => null);
  const shownCode = useSyncExternalStore(testCode.subscribe, testCode.get, () => null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pendingEmail.get()) router.replace(back);
  }, [router, back]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function submit(value: string) {
    if (!email || loading) return;
    if (!otpCodeSchema.safeParse(value).success) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const user = await signIn(email, value);
      pendingEmail.clear();
      testCode.set(null);
      router.replace(user.onboardingRequired ? "/onboarding" : next);
    } catch (caught) {
      setError(authErrorMessage(caught));
      setCode("");
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function resend() {
    if (!email) return;
    setError(undefined);
    try {
      const reply = await api.auth.requestEmailOtp({ email });
      testCode.set(reply.testCode ?? null);
      setNotice(reply.testCode ? "Here's a new code." : "If sign-in is available, a new code has been sent.");
      setCooldown(RESEND_SECONDS);
    } catch (caught) {
      setError(authErrorMessage(caught));
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(code);
  }

  return (
    <div>
      {isNew && <AuthSteps current={2} />}
      <Link href={back} className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-text-muted hover:text-text">
        <ChevronLeft className="size-4" />Use a different email
      </Link>
      <AuthHeading title="Check your email">
        We sent a 6-digit code to <span className="font-medium text-text">{email ?? "your email"}</span>. It expires in 10 minutes.
      </AuthHeading>

      {shownCode && (
        <Alert tone="warning" title="Test mode" className="mt-6">
          Email isn&apos;t set up yet, so the code is shown here for this test address:{" "}
          <span className="font-mono text-base font-semibold tracking-[0.2em]">{shownCode}</span>
        </Alert>
      )}

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label htmlFor="otp" className="sr-only">6-digit code</label>
        <div className="relative" onClick={() => inputRef.current?.focus()}>
          {/* One real input for accessibility and autofill; the boxes are presentation. */}
          <input
            ref={inputRef}
            id="otp"
            value={code}
            onChange={(event) => {
              const value = event.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(value);
              if (value.length === 6) void submit(value);
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            aria-invalid={error ? true : undefined}
            className="absolute inset-0 z-10 w-full cursor-text opacity-0"
          />
          <div aria-hidden="true" className="grid grid-cols-6 gap-2">
            {Array.from({ length: 6 }, (_, index) => {
              const filled = code[index];
              const current = index === Math.min(code.length, 5) && !loading;
              return (
                <span
                  key={index}
                  className={cn(
                    "grid h-14 place-items-center rounded-xl border bg-surface text-[22px] font-semibold tabular-nums text-text transition sm:h-16",
                    error ? "border-danger-600" : current ? "border-brand-900 ring-4 ring-brand-100" : filled ? "border-brand-300" : "border-border",
                  )}
                >
                  {filled ?? ""}
                </span>
              );
            })}
          </div>
        </div>

        {error && <Alert tone="danger">{error}</Alert>}
        {notice && !error && <Alert tone="info">{notice}</Alert>}

        <button type="submit" disabled={loading} className={authPrimary}>
          {loading && <Spinner size="sm" label="" />}
          Verify and continue
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        Didn&apos;t get it? Check spam, or{" "}
        {cooldown > 0 ? (
          <span className="tabular-nums">resend in {cooldown}s</span>
        ) : (
          <button type="button" onClick={() => void resend()} className="font-semibold text-brand-700 hover:text-brand-900">resend the code</button>
        )}
      </p>
    </div>
  );
}

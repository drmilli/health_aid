"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Alert, Button, cn } from "@health-aid/ui";
import { otpCodeSchema } from "@health-aid/validation";
import { useSession } from "@/features/auth";
import { authErrorMessage } from "@/features/auth/error-message";
import { pendingEmail, safeNext } from "@/features/auth/pending-email";
import { api } from "@/lib/api";

const RESEND_SECONDS = 60;
const noopSubscribe = () => () => {};

export function VerifyForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { signIn } = useSession();
  // Read the pending email from sessionStorage without a setState-in-effect round trip.
  const email = useSyncExternalStore(noopSubscribe, pendingEmail.get, () => null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pendingEmail.get()) router.replace("/sign-in");
  }, [router]);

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
      await api.auth.requestEmailOtp({ email });
      setNotice("If sign-in is available, a new code has been sent.");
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
      <Link href="/sign-in" className="text-sm font-medium text-brand-600">← Change email</Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-brand-900">Check your email</h1>
      <p className="mt-2 text-text-muted">
        Enter the 6-digit code we sent to <span className="font-medium text-text">{email ?? "your email"}</span>. It expires in 10 minutes.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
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
          <div aria-hidden="true" className="grid grid-cols-6 gap-2 sm:gap-3">
            {Array.from({ length: 6 }, (_, index) => {
              const filled = code[index];
              const current = index === Math.min(code.length, 5);
              return (
                <span
                  key={index}
                  className={cn(
                    "grid aspect-square place-items-center rounded-2xl border-2 bg-surface text-2xl font-semibold text-brand-900 transition",
                    error ? "border-danger-600" : current ? "border-brand-500 shadow-[0_0_0_4px] shadow-brand-100" : filled ? "border-brand-300" : "border-border",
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

        <Button type="submit" size="lg" loading={loading} className="h-14 w-full rounded-full text-base">
          Verify and continue
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        Didn&apos;t get a code?{" "}
        {cooldown > 0 ? (
          <span>Resend in {cooldown}s</span>
        ) : (
          <button type="button" onClick={() => void resend()} className="font-semibold text-brand-600">Resend code</button>
        )}
      </p>
    </div>
  );
}

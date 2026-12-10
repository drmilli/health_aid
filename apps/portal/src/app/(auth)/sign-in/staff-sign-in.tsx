"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { isApiError, type StaffTicket } from "@health-aid/types";
import { Alert } from "@health-aid/ui";
import { KeyIcon, ShieldCheck } from "@health-aid/ui/icons";
import { useStaffSession } from "@/features/auth/staff-session";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const field = "h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-text outline-none placeholder:text-text-muted/70 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-surface-muted";
const primary = "flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-900 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40";

type Step = "email" | "code" | "passkey";

function message(error: unknown, step: Step): string {
  // The browser's own passkey prompt was dismissed or timed out.
  if (error instanceof Error && (error.name === "NotAllowedError" || error.name === "AbortError")) return "The passkey prompt was closed. Try again when you're ready.";
  if (error instanceof Error && error.name === "InvalidStateError") return "This device already has a passkey for your account. Use “Sign in with passkey” instead.";
  if (isApiError(error) && error.code === "UNAUTHENTICATED")
    return step === "code" ? "That code isn't right or has expired. Check your email or ask for a new code." : "That didn't work. Check your setup code, or start again with a new email code.";
  return apiErrorMessage(error);
}

/** Work email → emailed code → passkey (first time: with the setup code from your administrator). */
export function StaffSignIn() {
  const { session, signIn } = useStaffSession();
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [testCode, setTestCode] = useState<string | null>(null);
  const [setupCode, setSetupCode] = useState("");
  const [ticket, setTicket] = useState<StaffTicket | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supported] = useState(() => typeof window === "undefined" || browserSupportsWebAuthn());

  useEffect(() => {
    if (session.status === "authenticated") router.replace(session.me.roles.includes("provider") ? "/provider/visits" : session.me.roles.includes("admin") ? "/admin" : "/partner");
  }, [session, router]);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (caught) {
      setError(message(caught, step));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = (event?: FormEvent) => {
    event?.preventDefault();
    return run(async () => {
      const reply = await api.staffAuth.requestEmailOtp({ email: email.trim().toLowerCase() });
      setTestCode(reply.testCode ?? null);
      setCode("");
      setStep("code");
    });
  };

  const checkCode = (event: FormEvent) => {
    event.preventDefault();
    return run(async () => {
      setTicket(await api.staffAuth.verifyEmailOtp({ email: email.trim().toLowerCase(), code }));
      setStep("passkey");
    });
  };

  const usePasskey = (event: FormEvent) => {
    event.preventDefault();
    if (!ticket) return;
    return run(async () => {
      const result = ticket.passkeyRegistered
        ? await api.staffAuth.authenticate(ticket.ticket, await startAuthentication({ optionsJSON: (await api.staffAuth.authenticationOptions(ticket.ticket)) as never }))
        : await api.staffAuth.register(ticket.ticket, await startRegistration({ optionsJSON: (await api.staffAuth.registrationOptions(ticket.ticket, setupCode.trim())) as never }));
      await signIn(result.accessToken);
    });
  };

  if (!supported)
    return <Alert tone="warning" className="mt-6">This browser can&apos;t use passkeys. Please sign in with an up-to-date Chrome, Safari, Edge or Firefox.</Alert>;

  return (
    <div className="mt-6">
      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}

      {step === "email" && (
        <form onSubmit={sendCode} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text">Work email</span>
            <input type="email" name="email" required autoComplete="username webauthn" placeholder="you@organisation.com" value={email} onChange={(event) => setEmail(event.target.value)} className={field} />
          </label>
          <button type="submit" disabled={busy || !email.trim()} className={primary}>{busy ? "Sending…" : "Email me a code"}</button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-text-muted"><ShieldCheck className="size-3.5" />Then you&apos;ll confirm with your passkey.</p>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={checkCode} className="space-y-4">
          {testCode ? (
            <Alert tone="warning" title="Test mode">Email isn&apos;t set up yet, so the code is shown here for this test address: <span className="font-mono text-base font-semibold tracking-[0.2em]">{testCode}</span></Alert>
          ) : (
            <p className="text-sm text-text-muted">If <span className="font-medium text-text">{email.trim()}</span> is a staff account, we&apos;ve sent it a 6-digit code. It expires in 10 minutes.</p>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text">Code from your email</span>
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} className={`${field} tracking-[0.3em]`} />
          </label>
          <button type="submit" disabled={busy || code.length !== 6} className={primary}>{busy ? "Checking…" : "Continue"}</button>
          <div className="flex justify-between text-sm">
            <button type="button" onClick={() => { setStep("email"); setError(null); }} className="text-text-muted hover:text-text">Use another email</button>
            <button type="button" disabled={busy} onClick={() => void sendCode()} className="font-medium text-brand-700 hover:underline">Send a new code</button>
          </div>
        </form>
      )}

      {step === "passkey" && ticket && (
        <form onSubmit={usePasskey} className="space-y-4">
          {ticket.passkeyRegistered ? (
            <p className="text-sm text-text-muted">Confirm it&apos;s you with the passkey on this device: Face ID, fingerprint, your device PIN or a security key.</p>
          ) : (
            <>
              <p className="text-sm text-text-muted">First sign-in: create a passkey on this device. Enter the setup code your Health Aid administrator gave you.</p>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-text">Setup code</span>
                <input name="setup-code" required autoComplete="off" autoCapitalize="characters" placeholder="XXXX-XXXX-XXXX-XX" value={setupCode} onChange={(event) => setSetupCode(event.target.value.toUpperCase())} className={`${field} font-mono tracking-wider`} />
              </label>
            </>
          )}
          <button type="submit" disabled={busy || (!ticket.passkeyRegistered && setupCode.replace(/[^A-Z0-9]/g, "").length < 12)} className={primary}>
            <KeyIcon className="size-4" />{busy ? "Waiting for your passkey…" : ticket.passkeyRegistered ? "Sign in with passkey" : "Create passkey and sign in"}
          </button>
          <button type="button" onClick={() => { setStep("email"); setTicket(null); setError(null); }} className="w-full text-sm text-text-muted hover:text-text">Start again</button>
        </form>
      )}
    </div>
  );
}

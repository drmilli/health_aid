"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MoreIcon, PlusIcon, XIcon } from "@health-aid/ui/icons";

/** Chrome and Edge on Android fire this when the app can be installed with one tap. */
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Platform = "android-prompt" | "ios" | "android-manual";

const DISMISSED_KEY = "health_aid_install_dismissed_at";
const QUIET_DAYS = 14;
const DELAY_MS = 4000;
// Not while someone is signing in, in a visit, or paying.
const QUIET_PATHS = ["/sign-in", "/sign-up", "/verify", "/onboarding", "/consult", "/payments", "/book"];

function installed(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < QUIET_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function phone(): { ios: boolean; android: boolean } {
  const agent = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support tells them apart.
  const ios = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
  return { ios, android: /Android/.test(agent) };
}

/** iOS's share glyph: a box with an arrow pointing up. */
function IosShareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3.5v11M8 7l4-3.5L16 7M8.5 10.5H7a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1.5" />
    </svg>
  );
}

/**
 * Invites people on a phone to add Health Aid to their home screen. Shown once every two weeks
 * at most, never on desktops, never once installed, and never during sign-in, visits or payment.
 */
export function InstallPrompt() {
  const pathname = usePathname();
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [open, setOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  const event = useRef<InstallEvent | null>(null);
  const quiet = QUIET_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  useEffect(() => {
    const { ios, android } = phone();
    if ((!ios && !android) || installed() || recentlyDismissed()) return;
    const onPrompt = (raw: Event) => {
      raw.preventDefault();
      event.current = raw as InstallEvent;
      setPlatform("android-prompt");
    };
    const onInstalled = () => setOpen(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // Browsers without a one-tap install get written steps instead.
    const timer = window.setTimeout(() => {
      setPlatform((current) => current ?? (ios ? "ios" : "android-manual"));
      setOpen(true);
    }, DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (key: KeyboardEvent) => key.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function dismiss() {
    setOpen(false);
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // Private browsing: it will simply ask again next visit.
    }
  }

  async function install() {
    if (!event.current) return;
    setInstalling(true);
    await event.current.prompt();
    const { outcome } = await event.current.userChoice;
    event.current = null;
    setInstalling(false);
    if (outcome === "accepted") setOpen(false);
    else dismiss();
  }

  if (!open || !platform || quiet) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4">
      <section
        role="dialog"
        aria-labelledby="install-title"
        aria-describedby="install-text"
        className="pointer-events-auto relative w-full max-w-md animate-[install-in_240ms_ease-out] rounded-3xl bg-surface p-5 shadow-2xl shadow-brand-900/20 ring-1 ring-border"
      >
        <button type="button" onClick={dismiss} aria-label="Close" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-text-muted hover:bg-surface-muted hover:text-text">
          <XIcon className="size-5" />
        </button>
        <div className="flex items-center gap-4 pr-8">
          <Image src="/icons/icon-192.png" alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl shadow-md shadow-brand-900/20" />
          <div>
            <h2 id="install-title" className="text-base font-semibold text-brand-900">Get the Health Aid app</h2>
            <p id="install-text" className="mt-0.5 text-sm leading-snug text-text-muted">
              One tap from your home screen to your bookings, visits and records. Free, and it takes up very little space.
            </p>
          </div>
        </div>

        {platform === "android-prompt" ? (
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={dismiss} className="rounded-full border border-border py-3 text-sm font-medium text-text hover:bg-surface-muted">Not now</button>
            <button type="button" onClick={() => void install()} disabled={installing} className="rounded-full bg-brand-600 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700 disabled:opacity-60">
              {installing ? "Opening…" : "Install app"}
            </button>
          </div>
        ) : (
          <>
            <ol className="mt-5 space-y-2.5 rounded-2xl bg-surface-muted p-4 text-sm text-text">
              {platform === "ios" ? (
                <>
                  <li className="flex items-center gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">1</span>
                    <span className="flex flex-wrap items-center gap-1">Tap <IosShareIcon className="size-5 text-brand-700" /> <strong className="font-semibold">Share</strong> in the browser bar</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">2</span>
                    <span className="flex flex-wrap items-center gap-1">Choose <PlusIcon className="size-4 rounded border border-text-muted/60 text-brand-700" /> <strong className="font-semibold">Add to Home Screen</strong></span>
                  </li>
                </>
              ) : (
                <>
                  <li className="flex items-center gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">1</span>
                    <span className="flex flex-wrap items-center gap-1">Tap <MoreIcon className="size-5 text-brand-700" /> <strong className="font-semibold">Menu</strong> in your browser</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">2</span>
                    <span>Choose <strong className="font-semibold">Install app</strong> or <strong className="font-semibold">Add to Home screen</strong></span>
                  </li>
                </>
              )}
            </ol>
            <button type="button" onClick={dismiss} className="mt-3 w-full rounded-full py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50">Maybe later</button>
          </>
        )}
      </section>
    </div>
  );
}

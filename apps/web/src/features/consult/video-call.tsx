"use client";

import { useEffect, useRef, useState } from "react";
import type { DailyCall } from "@daily-co/daily-js";
import { isApiError } from "@health-aid/types";
import { Spinner } from "@health-aid/ui";
import { ChatIcon, RefreshIcon } from "@/components/app/icons";
import { secondaryButton, smallPrimary } from "@/components/app/kit";
import { telehealth } from "./consult";

type Status = "joining" | "joined" | "left" | "error" | "unavailable";

/**
 * The live call, in Daily's private room. Each join asks our API for a fresh 60-second pass, which
 * goes straight to Daily's SDK: it never appears in a URL, storage or logs.
 */
export function VideoCall({ consultationId, mode, onUseChat }: { consultationId: string; mode: "video" | "audio"; onUseChat: () => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("joining");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let frame: DailyCall | null = null;
    (async () => {
      try {
        const [{ default: Daily }, lease] = await Promise.all([import("@daily-co/daily-js"), telehealth.roomToken(consultationId, mode)]);
        if (cancelled || !container.current) return;
        await Daily.getCallInstance()?.destroy();
        frame = Daily.createFrame(container.current, {
          iframeStyle: { width: "100%", height: "100%", border: "0", borderRadius: "24px" },
          showLeaveButton: true,
          showFullscreenButton: true,
        });
        frame.on("joined-meeting", () => { if (!cancelled) setStatus("joined"); });
        frame.on("left-meeting", () => { if (!cancelled) setStatus("left"); });
        frame.on("error", () => { if (!cancelled) setStatus("error"); });
        await frame.join({ url: lease.url, token: lease.token, startVideoOff: mode === "audio" });
      } catch (error) {
        if (cancelled) return;
        // No video provider configured, or it's down: chat still works.
        setStatus(isApiError(error) && (error.code === "SERVICE_UNAVAILABLE" || error.code === "FORBIDDEN") ? "unavailable" : "error");
      }
    })();
    return () => {
      cancelled = true;
      void frame?.destroy();
    };
  }, [consultationId, mode, attempt]);

  function rejoin() {
    setStatus("joining");
    setAttempt((value) => value + 1);
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-brand-900 sm:aspect-video">
      <div ref={container} className="absolute inset-0" />
      {status !== "joined" && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
          {status === "joining" ? (
            <Spinner label={mode === "audio" ? "Connecting your call" : "Connecting your video"} className="text-white" />
          ) : (
            <div className="max-w-sm space-y-4">
              <p className="font-semibold">
                {status === "left" ? "You've left the call." : status === "unavailable" ? "Video isn't available right now." : "We couldn't connect your call."}
              </p>
              <p className="text-sm text-white/80">
                {status === "left" ? "Your visit is still open. You can rejoin or keep talking by chat." : "You can try again, or keep talking with your clinician by chat."}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {status !== "unavailable" && <button type="button" onClick={rejoin} className={smallPrimary}><RefreshIcon className="size-4" />{status === "left" ? "Rejoin" : "Try again"}</button>}
                <button type="button" onClick={onUseChat} className={secondaryButton}><ChatIcon className="size-4" />Use chat</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

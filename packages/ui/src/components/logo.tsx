import { useId } from "react";
import { cn } from "../lib/cn";

/*
 * Health Aid "Embrace" mark: a figure whose open arms hold a medical cross.
 * Someone holding your health: care (the person) around health (the cross).
 */
const ARMS =
  "M5.5 15C5.5 28.5 13.5 39 24 39s18.5-10.5 18.5-24a2.5 2.5 0 0 0-5 0c0 10.3-5.8 17.5-13.5 17.5S10.5 25.3 10.5 15a2.5 2.5 0 0 0-5 0Z";

export interface LogoMarkProps {
  className?: string;
  /**
   * "color": brand colours on light backgrounds (default).
   * "white": for photos and brand-colour backgrounds.
   * "badge": white mark on a gradient tile, for app icons and very small sizes.
   */
  tone?: "color" | "white" | "badge";
}

export function LogoMark({ className, tone = "color" }: LogoMarkProps) {
  const id = useId().replace(/:/g, "");
  const gradient = `url(#${id}-g)`;
  const onDark = tone !== "color";
  const symbol = (
    <>
      <path d={ARMS} fill={onDark ? "#ffffff" : gradient} />
      <circle cx="24" cy="9" r="5.2" fill={onDark ? "#7fe3cc" : "#3fc1a5"} />
      <rect x="21.6" y="15.5" width="4.8" height="13" rx="2.4" fill={onDark ? "#ffffff" : "#2f88b9"} />
      <rect x="17.5" y="19.6" width="13" height="4.8" rx="2.4" fill={onDark ? "#ffffff" : "#2f88b9"} />
    </>
  );
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={cn("size-9 shrink-0", className)}>
      <defs>
        <linearGradient id={`${id}-g`} x1="6" y1="10" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4fb3d9" />
          <stop offset="0.6" stopColor="#2f88b9" />
          <stop offset="1" stopColor="#1a4d6c" />
        </linearGradient>
      </defs>
      {tone === "badge" ? (
        <>
          <rect width="48" height="48" rx="14" fill={gradient} />
          <g transform="translate(6.5 6.8) scale(0.73)">{symbol}</g>
        </>
      ) : (
        symbol
      )}
    </svg>
  );
}

export interface LogoProps extends LogoMarkProps {
  /** Text colour treatment: "dark" on light backgrounds, "light" on photos or brand colour. */
  variant?: "dark" | "light";
  showWordmark?: boolean;
}

export function Logo({ className, variant = "dark", tone, showWordmark = true }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark tone={tone ?? (variant === "light" ? "white" : "color")} />
      {showWordmark && (
        <span className={cn("text-xl leading-none tracking-tight", variant === "light" ? "text-white" : "text-brand-900")}>
          <span className="font-semibold">Health</span>
          <span className={cn("font-normal", variant === "light" ? "text-white/80" : "text-brand-500")}> Aid</span>
        </span>
      )}
    </span>
  );
}

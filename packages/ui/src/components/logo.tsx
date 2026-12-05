import { cn } from "../lib/cn";

/*
 * Health Aid mark: a flat shield (protection, public service) with the medical cross cut out of it.
 * One solid colour, no gradients, so it reads as official at any size and prints in one ink.
 * The cross is a cut-out, never red: the red cross is a protected emblem.
 */
const SHIELD = "M24 3.5 40.5 9.2v12.9c0 10.4-6.9 18.9-16.5 22.4C14.4 41 7.5 32.5 7.5 22.1V9.2L24 3.5Z";
const CROSS = "M20.75 12.5h6.5v7.25h7.25v6.5h-7.25v7.25h-6.5v-7.25H13.5v-6.5h7.25Z";

/** Brand blue for the mark and wordmark (brand-700). */
const INK = "#1d5d83";

export interface LogoMarkProps {
  className?: string;
  /**
   * "color": blue mark on light backgrounds (default).
   * "white": white mark for photos and dark or brand-colour backgrounds.
   * "badge": white mark on a solid blue tile, for app icons and very small sizes.
   */
  tone?: "color" | "white" | "badge";
}

export function LogoMark({ className, tone = "color" }: LogoMarkProps) {
  const mark = <path d={`${SHIELD}${CROSS}`} fillRule="evenodd" fill={tone === "color" ? INK : "#ffffff"} />;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={cn("size-9 shrink-0", className)}>
      {tone === "badge" ? (
        <>
          <rect width="48" height="48" rx="11" fill={INK} />
          <g transform="translate(7.2 7.2) scale(0.7)">{mark}</g>
        </>
      ) : (
        mark
      )}
    </svg>
  );
}

export interface LogoProps extends LogoMarkProps {
  /** "dark" on light backgrounds, "light" on photos or brand colour. */
  variant?: "dark" | "light";
  showWordmark?: boolean;
}

export function Logo({ className, variant = "dark", tone, showWordmark = true }: LogoProps) {
  const light = variant === "light";
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark tone={tone ?? (light ? "white" : "color")} className="size-8" />
      {showWordmark && (
        <span className={cn("text-[21px] font-bold leading-none tracking-[-0.02em]", light ? "text-white" : "text-[#1d5d83]")}>
          Health Aid
        </span>
      )}
    </span>
  );
}

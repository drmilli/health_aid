import { cn } from "../lib/cn";

// Plain <img>: shared by both apps, small static files, no image optimisation needed.

/*
 * Health Aid logo: the "HA" cross-and-leaf icon and the "Healthaid" wordmark, cut from the
 * approved artwork. Each app serves the files from /brand. The icon's white "H" and leaf line are
 * see-through, so on dark backgrounds the logo sits on a white pill to keep the artwork as drawn.
 */
const MARK = { src: "/brand/mark.png", width: 202, height: 160 };
const WORDMARK = { src: "/brand/wordmark.png", width: 501, height: 112 };

export interface LogoMarkProps {
  className?: string;
  /** Kept for older callers; the icon always uses its own colours. */
  tone?: "color" | "white" | "badge";
}

/** The icon on its own. Decorative: pair it with a visible name or an aria-label. */
export function LogoMark({ className }: LogoMarkProps) {
  return <img src={MARK.src} width={MARK.width} height={MARK.height} alt="" aria-hidden="true" className={cn("h-9 w-auto shrink-0", className)} />;
}

export interface LogoProps extends LogoMarkProps {
  /** "dark" on light backgrounds; "light" on photos and dark backgrounds (adds a white pill). */
  variant?: "dark" | "light";
  showWordmark?: boolean;
}

export function Logo({ className, variant = "dark", showWordmark = true }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="Health Aid"
      className={cn(
        "inline-flex items-center gap-1.5 sm:gap-2",
        variant === "light" && "rounded-full bg-white py-1.5 pl-2 pr-3 shadow-sm sm:pl-2.5 sm:pr-3.5",
        className,
      )}
    >
      <img src={MARK.src} width={MARK.width} height={MARK.height} alt="" className="h-8 w-auto shrink-0 sm:h-10" />
      {showWordmark && <img src={WORDMARK.src} width={WORDMARK.width} height={WORDMARK.height} alt="" className="h-[21px] w-auto sm:h-[27px]" />}
    </span>
  );
}

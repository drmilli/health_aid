import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@health-aid/ui";
import { ArrowRight } from "./icons";

const tones = {
  /** Bright lime with dark text: the main action, on any background. */
  lime: { pill: "bg-accent-400 text-brand-950 hover:bg-accent-300", dot: "bg-brand-950 text-accent-400" },
  /** Deep green: a strong action on light backgrounds. */
  dark: { pill: "bg-brand-900 text-white hover:bg-brand-800", dot: "bg-accent-400 text-brand-950" },
  /** Outlined: a quieter, secondary action. */
  outline: { pill: "border border-border bg-surface text-brand-800 hover:border-brand-300 hover:bg-brand-50", dot: "bg-brand-900 text-accent-400" },
} as const;

/** Rounded pill link with a round arrow badge. */
export function PillLink({
  href,
  children,
  tone = "lime",
  size = "md",
  className,
}: {
  href: string;
  children: ReactNode;
  tone?: keyof typeof tones;
  size?: "sm" | "md";
  className?: string;
}) {
  const t = tones[tone];
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex shrink-0 items-center gap-3 rounded-full font-medium transition-colors",
        size === "md" ? "py-1.5 pl-5 pr-1.5 text-sm" : "py-1 pl-4 pr-1 text-sm",
        t.pill,
        className,
      )}
    >
      {children}
      <span className={cn("grid place-items-center rounded-full transition-transform group-hover:translate-x-0.5 group-hover:-rotate-45", size === "md" ? "size-8" : "size-7", t.dot)}>
        <ArrowRight className={size === "md" ? "size-4" : "size-3.5"} />
      </span>
    </Link>
  );
}

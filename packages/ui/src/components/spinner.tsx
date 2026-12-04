import { cn } from "../lib/cn";

export interface SpinnerProps {
  size?: "sm" | "md";
  /** Accessible label; pass "" when a parent already announces loading. */
  label?: string;
  className?: string;
}

export function Spinner({ size = "md", label = "Loading", className }: SpinnerProps) {
  return (
    <span role={label ? "status" : undefined} className={cn("inline-flex items-center", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "animate-spin rounded-full border-2 border-current border-t-transparent",
          size === "sm" ? "size-4" : "size-6",
        )}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

import { cn } from "@health-aid/ui";

/** Small leaf in front of each label. */
function Leaf({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path fill="currentColor" d="M14 2C7 2 2.5 5.6 2.5 10.6c0 1.2.4 2.3 1 3.1.6-2.6 2.5-5 5.5-6.6-2.3 1.9-3.8 4.1-4.3 6.6.7.3 1.5.4 2.3.4C12.2 14.1 14 8.8 14 2Z" />
    </svg>
  );
}

/** The small typewriter-style label above a heading. */
export function Eyebrow({ children, className, light = false }: { children: string; className?: string; light?: boolean }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em]",
        light ? "text-accent-400" : "text-brand-600",
        className,
      )}
    >
      <Leaf className="size-3.5 shrink-0" />
      {children}
    </p>
  );
}

import { cn } from "@health-aid/ui";
import { Sparkle } from "./icons";

export function Eyebrow({ children, className, light = false }: { children: string; className?: string; light?: boolean }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em]",
        light ? "text-white/80" : "text-brand-500",
        className,
      )}
    >
      <Sparkle className="size-3" />
      {children}
    </p>
  );
}

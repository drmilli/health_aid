import { cn } from "@health-aid/ui";

export function Eyebrow({ children, className, light = false }: { children: string; className?: string; light?: boolean }) {
  return (
    <p
      className={cn(
        "text-xs font-semibold uppercase tracking-[0.12em]",
        light ? "text-white/80" : "text-brand-700",
        className,
      )}
    >
      {children}
    </p>
  );
}

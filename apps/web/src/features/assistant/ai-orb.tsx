import { cn } from "@health-aid/ui";
import { AssistantIcon } from "@health-aid/ui/icons";

/** The assistant's avatar: a flat brand mark, no glow. */
export function AiOrb({ size = "lg", className }: { size?: "sm" | "lg"; className?: string }) {
  const large = size === "lg";
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center bg-brand-900 text-white", large ? "size-14 rounded-2xl" : "size-8 rounded-full", className)}
    >
      <AssistantIcon className={large ? "size-7" : "size-4"} />
    </span>
  );
}

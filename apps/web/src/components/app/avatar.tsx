import type { Gender } from "@health-aid/types";
import { cn } from "@health-aid/ui";

export function InitialsAvatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase())
    .slice(0, 2)
    .join("");
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800",
        className,
      )}
    >
      {initials || "?"}
    </span>
  );
}

const genderLook: Record<Gender | "unknown", { emoji: string; tone: string }> = {
  female: { emoji: "👩🏾", tone: "bg-peach-200" },
  male: { emoji: "👨🏾", tone: "bg-accent-400" },
  other: { emoji: "🧑🏾", tone: "bg-olive-200" },
  prefer_not_to_say: { emoji: "🧑🏾", tone: "bg-olive-200" },
  unknown: { emoji: "🧑🏾", tone: "bg-olive-200" },
};

/** The signed-in person's picture: a friendly emoji that follows the gender on their profile. */
export function ProfileAvatar({ gender, className }: { gender: Gender | null | undefined; className?: string }) {
  const look = genderLook[gender ?? "unknown"];
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-11 shrink-0 place-items-center rounded-full text-2xl leading-none ring-2 ring-white", look.tone, className)}
    >
      {look.emoji}
    </span>
  );
}

import { cn } from "@health-aid/ui";
import { Eyebrow } from "./eyebrow";

export function SectionHeading({
  eyebrow,
  title,
  intro,
  id,
  center = false,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  id?: string;
  center?: boolean;
}) {
  return (
    <div className={cn(center && "text-center")}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2
        id={id}
        className={cn("mt-4 max-w-xl text-3xl font-medium leading-tight tracking-tight text-brand-900 sm:text-4xl", center && "mx-auto")}
      >
        {title}
      </h2>
      {intro && <p className={cn("mt-4 max-w-lg text-sm leading-relaxed text-text-muted", center && "mx-auto")}>{intro}</p>}
    </div>
  );
}

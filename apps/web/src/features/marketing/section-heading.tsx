import { cn } from "@health-aid/ui";
import { Eyebrow } from "./eyebrow";
import { Headline } from "./headline";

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
        className={cn("mt-4 max-w-xl text-4xl font-medium leading-[1.05] text-brand-900 sm:text-5xl", center && "mx-auto")}
      >
        <Headline text={title} accentClassName="text-brand-600" />
      </h2>
      {intro && <p className={cn("mt-4 max-w-lg text-sm leading-relaxed text-text-muted", center && "mx-auto")}>{intro}</p>}
    </div>
  );
}

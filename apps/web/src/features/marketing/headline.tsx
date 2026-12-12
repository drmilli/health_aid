import { Fragment } from "react";
import { cn } from "@health-aid/ui";

/**
 * Renders a heading's text with the words between underscores in italics, e.g.
 * "Your _trusted_ partner" → Your <em>trusted</em> partner. Underscores never show.
 */
export function Headline({ text, accentClassName }: { text: string; accentClassName?: string }) {
  return (
    <>
      {text.split(/_([^_]+)_/).map((part, index) =>
        index % 2 === 1 ? (
          <em key={index} className={cn("font-normal italic", accentClassName)}>
            {part}
          </em>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** Plain text of a headline, for metadata and alt text. */
export const plainHeadline = (text: string) => text.replace(/_([^_]+)_/g, "$1");

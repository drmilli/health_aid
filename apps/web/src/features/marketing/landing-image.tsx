import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import type { ReactNode } from "react";
import { cn, LogoMark } from "@health-aid/ui";

type Tone = "sky" | "soft" | "deep";

const fallbacks: Record<Tone, string> = {
  sky: "#2f6f95",
  soft: "#eef3f6",
  deep: "#153f59",
};

export interface LandingImageProps {
  /** File name inside public/images/landing/, e.g. "hero.jpg". */
  file: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  tone?: Tone;
  /** CSS object-position for cropping, e.g. "50% 20%" to keep faces in frame. */
  position?: string;
  /** Where the development-only "add photo" hint sits. */
  hintClassName?: string;
  children?: ReactNode;
}

/**
 * Photo slot. Drop a licensed image into public/images/landing/<file> and it is used;
 * otherwise a flat brand colour is shown (with a hint in development only).
 */
export function LandingImage({ file, alt, className, sizes = "100vw", priority, tone = "soft", hintClassName = "left-3 top-3", position, children }: LandingImageProps) {
  const src = `/images/landing/${file}`;
  const present = existsSync(path.join(process.cwd(), "public", "images", "landing", file));
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {present ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" style={position ? { objectPosition: position } : undefined} />
      ) : (
        <div role="img" aria-label={alt} className="absolute inset-0" style={{ background: fallbacks[tone] }}>
          <LogoMark
            tone={tone === "soft" ? "color" : "white"}
            className="absolute -bottom-6 -right-6 size-40 opacity-15"
          />
          {process.env.NODE_ENV !== "production" && (
            <span
              title={`Add a photo at apps/web/public/images/landing/${file}`}
              className={cn("absolute z-10 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-medium text-white", hintClassName)}
            >
              Photo: {file}
            </span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

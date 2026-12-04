import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@health-aid/ui";
import { ChevronLeft } from "./icons";

/**
 * Screen title bar. On phones it's a compact app bar with an optional back button;
 * on desktop it becomes a page title.
 */
export function ScreenHeader({
  title,
  backHref,
  actions,
  className,
}: {
  title: string;
  backHref?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-16 items-center gap-3 bg-surface-muted/85 px-4 backdrop-blur-xl lg:static lg:h-auto lg:bg-transparent lg:px-0 lg:pb-6 lg:pt-0 lg:backdrop-blur-none",
        className,
      )}
    >
      {backHref && (
        <Link
          href={backHref}
          aria-label="Back"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-text ring-1 ring-border hover:bg-surface-muted"
        >
          <ChevronLeft className="size-5" />
        </Link>
      )}
      <h1
        className={cn(
          "flex-1 truncate text-[17px] font-semibold tracking-tight text-text lg:text-[28px]",
          backHref && "text-center lg:text-left",
        )}
      >
        {title}
      </h1>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : backHref && <span className="size-10 lg:hidden" />}
    </header>
  );
}

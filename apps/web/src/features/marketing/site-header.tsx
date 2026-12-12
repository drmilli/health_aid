import Link from "next/link";
import { cn, Logo } from "@health-aid/ui";
import { nav } from "./content";
import { Menu } from "./icons";
import { PillLink } from "./pill-link";

/** `overlay` sits on the hero photo; `solid` is used on inner marketing pages. */
export function SiteHeader({ variant = "solid" }: { variant?: "overlay" | "solid" }) {
  const overlay = variant === "overlay";
  return (
    <header className={cn("relative z-20", !overlay && "border-b border-border bg-surface")}>
      <div
        className={cn(
          "flex items-center justify-between gap-4",
          overlay
            ? "mx-3 mt-3 h-16 rounded-full bg-brand-950/40 pl-2 pr-2 ring-1 ring-white/15 backdrop-blur-md sm:mx-5 sm:mt-5 sm:pl-6"
            : "mx-auto h-20 max-w-7xl px-4 sm:px-6",
        )}
      >
        <Link href="/" aria-label="Health Aid home" className="shrink-0">
          <Logo variant={overlay ? "light" : "dark"} />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8 text-sm">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "transition-colors",
                    overlay ? "font-medium text-white/90 hover:text-accent-400" : "font-medium text-text-muted hover:text-brand-600",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PillLink href="/sign-in" tone={overlay ? "sage" : "dark"} className="max-[379px]:gap-0 max-[379px]:pl-1.5">
            <span className="hidden sm:inline">Book appointment</span>
            {/* Very narrow phones: just the arrow, with the name kept for screen readers. */}
            <span className="sr-only min-[380px]:not-sr-only sm:hidden">Book</span>
          </PillLink>

          {/* Mobile menu: native disclosure, works without JavaScript. */}
          <details className="group relative lg:hidden">
            <summary
              aria-label="Menu"
              className={cn(
                "grid size-10 cursor-pointer list-none place-items-center rounded-full [&::-webkit-details-marker]:hidden",
                overlay ? "bg-brand-950/60 text-white ring-1 ring-white/15" : "bg-surface-muted text-text",
              )}
            >
              <Menu className="size-5" />
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 top-12 w-56 rounded-2xl bg-surface p-2 shadow-lg ring-1 ring-border">
              <ul>
                {nav.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="block rounded-lg px-3 py-2.5 text-sm text-text hover:bg-surface-muted">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

import Link from "next/link";
import { cn, Logo } from "@health-aid/ui";
import { nav } from "./content";
import { ArrowRight, Menu } from "./icons";

/** `overlay` sits on the hero photo; `solid` is used on inner marketing pages. */
export function SiteHeader({ variant = "solid" }: { variant?: "overlay" | "solid" }) {
  const overlay = variant === "overlay";
  return (
    <header className={cn("relative z-20", !overlay && "border-b border-border bg-surface")}>
      <div className={cn("flex h-20 items-center justify-between gap-4", overlay ? "px-5 sm:px-8" : "mx-auto max-w-7xl px-4 sm:px-6")}>
        <Link href="/" aria-label="Health Aid home">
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
                    overlay ? "text-white/85 hover:text-white" : "text-text-muted hover:text-brand-700",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/sign-in"
            className={cn(
              "group inline-flex items-center gap-3 rounded-full py-1.5 pl-4 sm:pl-5 pr-1.5 text-sm font-medium shadow-sm transition",
              overlay ? "bg-white text-brand-900 hover:bg-brand-50" : "bg-brand-600 text-white hover:bg-brand-700",
            )}
          >
            <span className="hidden sm:inline">Book appointment</span>
            <span className="sm:hidden">Book</span>
            <span
              className={cn(
                "grid size-8 place-items-center rounded-full transition-transform group-hover:translate-x-0.5",
                overlay ? "bg-brand-600 text-white" : "bg-white text-brand-700",
              )}
            >
              <ArrowRight className="size-4" />
            </span>
          </Link>

          {/* Mobile menu: native disclosure, works without JavaScript. */}
          <details className="group relative lg:hidden">
            <summary
              aria-label="Menu"
              className={cn(
                "grid size-10 cursor-pointer list-none place-items-center rounded-full [&::-webkit-details-marker]:hidden",
                overlay ? "bg-white/15 text-white backdrop-blur" : "bg-surface-muted text-text",
              )}
            >
              <Menu className="size-5" />
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 top-12 w-56 rounded-2xl border border-border bg-surface p-2 shadow-xl">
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

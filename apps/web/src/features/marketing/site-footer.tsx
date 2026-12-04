import Link from "next/link";
import { Logo } from "@health-aid/ui";
import { footer } from "./content";
import { ArrowRight } from "./icons";

export function SiteFooter() {
  return (
    <footer className="bg-brand-800 text-white">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-20 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="max-w-sm text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{footer.title}</h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">{footer.body}</p>
            <Link
              href={footer.cta.href}
              className="group mt-8 inline-flex items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-sm font-medium text-brand-900 transition hover:bg-brand-50"
            >
              {footer.cta.label}
              <span className="grid size-8 place-items-center rounded-full bg-brand-600 text-white transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="size-4" />
              </span>
            </Link>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
            {footer.columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm font-medium">{column.title}</h3>
                <ul className="mt-4 space-y-3 text-sm text-white/70">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="hover:text-white">{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-16 flex flex-col gap-4 border-t border-white/15 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <Logo variant="light" />
          <div className="text-xs text-white/60 sm:text-right">
            <p>{footer.disclaimer}</p>
            <p className="mt-1">© {new Date().getFullYear()} Health Aid. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

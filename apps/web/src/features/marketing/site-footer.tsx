import Link from "next/link";
import { Logo } from "@health-aid/ui";
import { footer } from "./content";
import { Headline } from "./headline";
import { PillLink } from "./pill-link";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-brand-950 text-white">
      <span aria-hidden="true" className="absolute -left-20 top-0 size-80 rounded-full bg-accent-400/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-20 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="max-w-sm text-4xl font-medium leading-[1.05] sm:text-5xl"><Headline text={footer.title} accentClassName="text-accent-400" /></h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">{footer.body}</p>
            <PillLink href={footer.cta.href} className="mt-8">{footer.cta.label}</PillLink>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
            {footer.columns.map((column) => (
              <div key={column.title}>
                <h3 className="font-mono text-xs uppercase tracking-[0.08em] text-accent-400">{column.title}</h3>
                <ul className="mt-4 space-y-3 text-sm text-white/70">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="transition-colors hover:text-accent-400">{link.label}</Link>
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

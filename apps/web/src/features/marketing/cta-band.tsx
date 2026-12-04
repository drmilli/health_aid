import Link from "next/link";
import { LogoMark } from "@health-aid/ui";
import { ArrowRight } from "./icons";

export function CtaBand({
  title = "Ready to take charge of your health?",
  body = "Create a free account to find verified providers and book care in minutes.",
  cta = { href: "/sign-up", label: "Get started" },
}: {
  title?: string;
  body?: string;
  cta?: { href: string; label: string };
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-400 to-brand-700 px-6 py-14 text-white sm:px-12">
        <LogoMark tone="white" className="absolute -bottom-10 -right-6 size-56 opacity-10" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="max-w-lg text-2xl font-medium leading-tight tracking-tight sm:text-3xl">{title}</h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">{body}</p>
          </div>
          <Link
            href={cta.href}
            className="group inline-flex shrink-0 items-center gap-3 self-start rounded-full bg-white py-1.5 pl-5 pr-1.5 text-sm font-medium text-brand-900 transition hover:bg-brand-50 md:self-auto"
          >
            {cta.label}
            <span className="grid size-8 place-items-center rounded-full bg-brand-600 text-white transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="size-4" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

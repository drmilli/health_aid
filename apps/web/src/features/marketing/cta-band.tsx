import { Headline } from "./headline";
import { PillLink } from "./pill-link";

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
      <div className="relative overflow-hidden rounded-[28px] bg-brand-950 px-6 py-14 text-white sm:px-12">
        <span aria-hidden="true" className="absolute -right-10 -top-20 size-72 rounded-full bg-accent-400/25 blur-3xl" />
        <span aria-hidden="true" className="absolute -bottom-24 left-1/3 size-64 rounded-full bg-sun-400/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="max-w-lg text-3xl font-medium leading-tight sm:text-4xl"><Headline text={title} accentClassName="text-accent-400" /></h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">{body}</p>
          </div>
          <PillLink href={cta.href} className="self-start md:self-auto">{cta.label}</PillLink>
        </div>
      </div>
    </section>
  );
}

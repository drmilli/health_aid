import { ai } from "./content";
import { Eyebrow } from "./eyebrow";
import { Alert, Chat, Check, Lock, Search, Stethoscope, Tag } from "./icons";
import { LandingImage } from "./landing-image";
import { Headline } from "./headline";

const guardIcons = { stethoscope: Stethoscope, tag: Tag, alert: Alert, lock: Lock };

/** Large photo tile with the assistant conversation floating over it. */
function ConversationTile() {
  const { photo, preview } = ai;
  return (
    <LandingImage
      file={photo.file}
      alt={photo.alt}
      tone="sky"
      position="50% 30%"
      sizes="(min-width: 1024px) 40vw, 100vw"
      className="min-h-[560px] rounded-3xl lg:col-span-5 lg:row-span-2"
    >
      <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 via-brand-900/10 to-transparent" />
      <p className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-accent-400 px-3 py-1.5 text-xs font-medium text-brand-950">
        {photo.label}
      </p>
      <figure className="absolute inset-x-4 bottom-4 space-y-2.5 sm:inset-x-5 sm:bottom-5">
        <figcaption className="sr-only">Illustrative example of AI specialist guidance, not a real conversation.</figcaption>
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-900/85 px-4 py-3 text-sm text-white">
          {preview.question}
        </p>
        <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-white p-4 text-sm text-text">
          <p className="text-[11px] font-medium text-text-muted">
            {preview.disclaimer}
          </p>
          <p className="mt-2 leading-relaxed">{preview.answer}</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {preview.specialties.map((specialty) => (
              <li key={specialty} className="rounded-full px-3 py-1 text-xs font-medium text-brand-900 ring-1 ring-border">
                {specialty}
              </li>
            ))}
          </ul>
        </div>
      </figure>
    </LandingImage>
  );
}

function SearchTile() {
  const { search } = ai;
  return (
    <article className="grid gap-6 rounded-3xl bg-sun-100 p-6 sm:p-8 md:grid-cols-2 md:items-center lg:col-span-7">
      <div>
        <h3 className="text-xl font-medium text-brand-900">{search.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">{search.body}</p>
      </div>
      <div aria-hidden="true" className="rounded-2xl bg-white p-3 ring-1 ring-border">
        <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 ring-1 ring-border text-sm text-text">
          <Search className="size-4 shrink-0 text-text-muted" />
          <span className="truncate">{search.query}</span>
        </div>
        <ul className="mt-2 divide-y divide-border">
          {search.results.map((result) => (
            <li key={result.name} className="flex items-center gap-3 px-1 py-2.5">
              <span className="size-8 shrink-0 rounded-full bg-brand-100" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-text">{result.name}</span>
                <span className="block text-xs text-text-muted">{result.meta}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[11px] font-medium text-success-700">
                <Check className="size-3" /> Verified
              </span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function SummaryTile() {
  const { summary } = ai;
  return (
    <article className="flex flex-col rounded-3xl bg-surface p-6 ring-1 ring-border sm:p-8 lg:col-span-4">
      <div aria-hidden="true" className="rounded-2xl bg-surface-muted p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-text">Intake summary</span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-brand-900 ring-1 ring-border">For your clinician</span>
        </div>
        <dl className="mt-3 space-y-2.5">
          {summary.rows.map((row, index) => (
            <div key={row} className="flex items-center gap-3">
              <dt className="w-24 shrink-0 text-[11px] text-text-muted">{row}</dt>
              <dd className="h-2 rounded-full bg-brand-200" style={{ width: `${[70, 40, 55][index]}%` }} />
            </div>
          ))}
        </dl>
      </div>
      <h3 className="mt-6 text-xl font-medium text-brand-900">{summary.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-text-muted">{summary.body}</p>
    </article>
  );
}

function SupportTile() {
  const { support } = ai;
  return (
    <article className="flex flex-col justify-between gap-6 rounded-3xl bg-brand-950 p-6 text-white sm:p-8 lg:col-span-3">
      <Chat className="size-6 text-white/80" />
      <p aria-hidden="true" className="w-fit rounded-2xl rounded-bl-md bg-white/10 px-3.5 py-2 text-sm">
        {support.question}
      </p>
      <div>
        <h3 className="text-xl font-medium">{support.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/80">{support.body}</p>
      </div>
    </article>
  );
}

export function AiSection() {
  return (
    <section aria-labelledby="ai-title" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Eyebrow>{ai.eyebrow}</Eyebrow>
            <span className="rounded-full bg-sun-400 px-2.5 py-0.5 text-xs font-medium text-sun-800">{ai.status}</span>
          </div>
          <h2 id="ai-title" className="mt-4 max-w-xl text-4xl font-medium leading-[1.05] text-brand-900 sm:text-5xl">
            <Headline text={ai.title} accentClassName="text-brand-600" />
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-text-muted lg:justify-self-end">{ai.intro}</p>
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-12">
        <ConversationTile />
        <SearchTile />
        <SummaryTile />
        <SupportTile />
      </div>

      <ul aria-label="AI safeguards" className="mt-5 grid gap-px overflow-hidden rounded-3xl bg-border ring-1 ring-border sm:grid-cols-2 lg:grid-cols-4">
        {ai.guardrails.map((rule) => {
          const Icon = guardIcons[rule.icon];
          return (
            <li key={rule.text} className="flex items-center gap-3 bg-surface px-5 py-4 text-sm text-text">
              <Icon className="size-5 shrink-0 text-brand-700" />
              {rule.text}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@health-aid/ui";
import { FilterIcon, SearchIcon } from "@/components/app/icons";
import { ScreenHeader } from "@/components/app/screen-header";
import { ActiveSpecialty, MatchingSpecialties, SpecialtyBrowser } from "@/features/catalog/specialty-browser";
import { specialtyBySlug, specialtyLabel } from "@/features/catalog/specialties";
import { listProviders } from "@/features/providers/api";
import { feeLabel } from "@/features/providers/format";
import { ProviderCard } from "@/features/providers/provider-card";

export const metadata: Metadata = { title: "Find care" };

type Params = { q?: string; specialty?: string; maxFee?: string; minRating?: string; language?: string; city?: string; bookable?: string };

const select = "h-11 w-full rounded-2xl border border-border bg-surface px-3 text-sm";

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const { q = "", specialty } = params;
  let providers: Awaited<ReturnType<typeof listProviders>> = [];
  let failed = false;
  try {
    providers = await listProviders({ q, specialty });
  } catch {
    failed = true;
  }

  const languages = [...new Set(providers.flatMap((item) => item.languages))].sort();
  const cities = [...new Set(providers.map((item) => item.city).filter((city): city is string => Boolean(city)))].sort();
  const maxFee = Number(params.maxFee) || null;
  const minRating = Number(params.minRating) || null;
  const results = providers.filter(
    (item) =>
      (!maxFee || (item.feeKobo !== null && item.feeKobo <= maxFee)) &&
      (!minRating || (item.rating !== null && item.rating >= minRating)) &&
      (!params.language || item.languages.includes(params.language)) &&
      (!params.city || item.city === params.city) &&
      (!params.bookable || item.feeKobo !== null),
  );
  const activeFilters = [params.maxFee, params.minRating, params.language, params.city, params.bookable].filter(Boolean).length;
  const active = specialtyBySlug(specialty);
  const specialtyName = active ? specialtyLabel(active) : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl pb-6 lg:px-10 lg:pt-10">
      <ScreenHeader title="Find care" backHref="/dashboard" />
      <div className="space-y-5 px-4 lg:px-0">
        <form role="search" className="flex gap-2">
          {specialty && <input type="hidden" name="specialty" value={specialty} />}
          <label className="flex flex-1 items-center gap-3 rounded-full bg-surface px-5 shadow-sm ring-1 ring-border focus-within:ring-2 focus-within:ring-brand-400">
            <SearchIcon className="size-5 text-text-muted" />
            <span className="sr-only">Search doctors and specialties</span>
            <input name="q" type="search" defaultValue={q} placeholder="Search a doctor or need, e.g. skin, heart" className="h-12 w-full bg-transparent text-base outline-none placeholder:text-text-muted" />
          </label>
          <button type="submit" className="rounded-full bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">Search</button>
        </form>

        {active ? <ActiveSpecialty slug={active.slug} /> : q ? <MatchingSpecialties query={q} /> : <SpecialtyBrowser />}

        <details className="group rounded-3xl bg-surface ring-1 ring-border" open={activeFilters > 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-medium text-brand-800">
            <FilterIcon className="size-4" />Filters{activeFilters > 0 && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">{activeFilters}</span>}
            <span className="ml-auto text-xs text-text-muted group-open:hidden">Location, price, rating, language</span>
          </summary>
          <form className="grid gap-3 border-t border-border p-5 sm:grid-cols-2 lg:grid-cols-5">
            {q && <input type="hidden" name="q" value={q} />}
            {specialty && <input type="hidden" name="specialty" value={specialty} />}
            <label className="text-xs font-medium text-text-muted">Location
              <select name="city" defaultValue={params.city ?? ""} className={`${select} mt-1`}><option value="">Anywhere</option>{cities.map((city) => <option key={city}>{city}</option>)}</select>
            </label>
            <label className="text-xs font-medium text-text-muted">Max fee
              <select name="maxFee" defaultValue={params.maxFee ?? ""} className={`${select} mt-1`}><option value="">Any price</option>{[1500000, 2000000, 3000000].map((kobo) => <option key={kobo} value={kobo}>Up to {feeLabel(kobo)}</option>)}</select>
            </label>
            <label className="text-xs font-medium text-text-muted">Rating
              <select name="minRating" defaultValue={params.minRating ?? ""} className={`${select} mt-1`}><option value="">Any rating</option><option value="4.5">4.5 and up</option><option value="4.8">4.8 and up</option></select>
            </label>
            <label className="text-xs font-medium text-text-muted">Language
              <select name="language" defaultValue={params.language ?? ""} className={`${select} mt-1`}><option value="">Any language</option>{languages.map((language) => <option key={language}>{language}</option>)}</select>
            </label>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="bookable" value="1" defaultChecked={Boolean(params.bookable)} className="size-4 accent-brand-600" />Online booking</label>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded-full bg-brand-600 py-2 text-sm font-semibold text-white">Apply</button>
                <Link href={`/search${specialty ? `?specialty=${specialty}` : ""}`} className="rounded-full px-3 py-2 text-sm font-medium text-brand-600">Clear</Link>
              </div>
            </div>
          </form>
        </details>

        {!active && !q && <h2 className="font-display text-2xl font-semibold text-text">All doctors</h2>}
        <p className="text-sm text-text-muted" aria-live="polite">
          {results.length} {results.length === 1 ? "doctor" : "doctors"}
          {specialtyName ? ` in ${specialtyName}` : ""}
          {q ? ` matching “${q}”` : ""}
        </p>

        {results.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {results.map((provider) => <li key={provider.id}><ProviderCard provider={provider} /></li>)}
          </ul>
        ) : (
          <EmptyState
            title={failed ? "Couldn't load providers" : "No doctors found"}
            description={failed ? "We couldn't reach the directory. Check your connection and try again." : "Try another specialty, search term or fewer filters. More verified providers are joining Health Aid."}
          />
        )}

      </div>
    </div>
  );
}

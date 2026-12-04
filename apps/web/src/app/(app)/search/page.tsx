import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@health-aid/ui";
import { BuildingIcon, CartIcon, FilterIcon, FlaskIcon, HeartIcon, PillIcon, SearchIcon, VideoIcon } from "@/components/app/icons";
import { ScreenHeader } from "@/components/app/screen-header";
import { SpecialtyChips } from "@/features/catalog/specialty-chips";
import { specialtyBySlug } from "@/features/catalog/specialties";
import { facilities, products, services } from "@/features/commerce/catalog";
import { ServiceCard } from "@/features/commerce/service-card";
import { ProductCard } from "@/features/commerce/visuals";
import { listProviders } from "@/features/providers/api";
import { feeLabel } from "@/features/providers/format";
import { ProviderCard } from "@/features/providers/provider-card";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Find care" };

type Params = { q?: string; specialty?: string; maxFee?: string; minRating?: string; language?: string; city?: string; bookable?: string };

const categories = [
  { href: "/facilities", label: "Facilities", icon: BuildingIcon },
  { href: "/labs", label: "Labs & imaging", icon: FlaskIcon },
  { href: "/pharmacy", label: "Pharmacy", icon: PillIcon },
  { href: "/wellness", label: "Wellness", icon: HeartIcon },
  { href: "/shop", label: "Equipment", icon: CartIcon },
];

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
  const specialtyName = specialtyBySlug(specialty)?.name;

  const term = q.trim().toLowerCase();
  const otherMatches = env.demoMode && term.length > 1
    ? {
        services: services.filter((item) => item.name.toLowerCase().includes(term)).slice(0, 4),
        products: products.filter((item) => item.name.toLowerCase().includes(term)).slice(0, 4),
        facilities: facilities.filter((item) => `${item.name} ${item.services.join(" ")}`.toLowerCase().includes(term)).slice(0, 3),
      }
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl pb-6 lg:px-10 lg:pt-10">
      <ScreenHeader title="Find care" backHref="/dashboard" />
      <div className="space-y-5 px-4 lg:px-0">
        <form role="search" className="flex gap-2">
          {specialty && <input type="hidden" name="specialty" value={specialty} />}
          <label className="flex flex-1 items-center gap-3 rounded-full bg-surface px-5 shadow-sm ring-1 ring-border focus-within:ring-2 focus-within:ring-brand-400">
            <SearchIcon className="size-5 text-text-muted" />
            <span className="sr-only">Search doctors, services, medicines and products</span>
            <input name="q" type="search" defaultValue={q} placeholder="Doctors, tests, medicines…" className="h-12 w-full bg-transparent text-base outline-none placeholder:text-text-muted" />
          </label>
          <button type="submit" className="rounded-full bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">Search</button>
        </form>

        {env.demoMode && (
          <nav aria-label="Browse" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <Link href="/consult/now" className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white"><VideoIcon className="size-4" />See a doctor now</Link>
            {categories.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-surface px-4 py-2.5 text-sm font-medium text-brand-800 ring-1 ring-border hover:ring-brand-200"><Icon className="size-4 text-brand-500" />{label}</Link>
            ))}
          </nav>
        )}

        <SpecialtyChips active={specialty} />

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

        {otherMatches && (otherMatches.services.length > 0 || otherMatches.products.length > 0 || otherMatches.facilities.length > 0) && (
          <section aria-labelledby="other-matches" className="space-y-4 pt-2">
            <h2 id="other-matches" className="text-lg font-semibold text-brand-900">More results for “{q}”</h2>
            {otherMatches.facilities.length > 0 && (
              <ul className="grid gap-3 md:grid-cols-3">
                {otherMatches.facilities.map((facility) => (
                  <li key={facility.id}><Link href={`/facilities/${facility.id}`} className="flex items-center gap-3 rounded-3xl bg-surface p-4 ring-1 ring-border hover:ring-brand-200"><BuildingIcon className="size-5 text-brand-500" /><span className="text-sm font-medium">{facility.name}</span></Link></li>
                ))}
              </ul>
            )}
            {otherMatches.services.length > 0 && <ul className="grid gap-3 md:grid-cols-2">{otherMatches.services.map((service) => <li key={service.id}><ServiceCard service={service} /></li>)}</ul>}
            {otherMatches.products.length > 0 && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{otherMatches.products.map((product) => <li key={product.id}><ProductCard product={product} /></li>)}</ul>}
          </section>
        )}
      </div>
    </div>
  );
}

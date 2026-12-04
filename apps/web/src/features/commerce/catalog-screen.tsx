"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { SearchIcon } from "@/components/app/icons";
import { Body, Screen, Segmented } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { EmptyState } from "@health-aid/ui";
import { type Product } from "./catalog";
import { LiveCartButton } from "./cart-button";
import { ProductCard } from "./visuals";

export function CatalogScreen<T extends string>({
  title,
  tabs,
  filter,
  items,
  intro,
  placeholder,
}: {
  title: string;
  tabs: { value: T; label: string }[];
  filter: (product: Product, tab: T) => boolean;
  items: Product[];
  intro?: ReactNode;
  placeholder: string;
}) {
  const [tab, setTab] = useState<T>(tabs[0]!.value);
  const [query, setQuery] = useState("");
  const visible = useMemo(
    () => items.filter((item) => filter(item, tab) && item.name.toLowerCase().includes(query.trim().toLowerCase())),
    [items, filter, tab, query],
  );

  return (
    <Screen wide>
      <ScreenHeader title={title} backHref="/dashboard" actions={<LiveCartButton />} />
      <Body>
        <label className="flex h-12 items-center gap-3 rounded-full bg-surface px-5 shadow-sm ring-1 ring-border focus-within:ring-2 focus-within:ring-brand-400">
          <SearchIcon className="size-5 text-text-muted" />
          <span className="sr-only">Search {title.toLowerCase()}</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder={placeholder} className="h-11 w-full bg-transparent outline-none placeholder:text-text-muted" />
        </label>
        {intro}
        <Segmented label="Categories" items={tabs} value={tab} onChange={setTab} />
        {visible.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {visible.map((product) => (
              <li key={product.id}><ProductCard product={product} /></li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Nothing found" description="Try another search or category." action={<Link href="/support" className="text-sm font-medium text-brand-600">Ask support</Link>} />
        )}
      </Body>
    </Screen>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { BookIcon } from "@/components/app/icons";
import { Body, Screen } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { articles } from "@/features/commerce/catalog";

export const metadata: Metadata = { title: "Guides" };

export default function Page() {
  return (
    <Screen>
      <ScreenHeader title="Guides" backHref="/wellness" />
      <Body>
        <p className="text-sm text-text-muted">Short guides to using Health Aid. Health education articles, videos and checklists will be added after clinical review.</p>
        <ul className="space-y-3">
          {articles.map((article) => (
            <li key={article.slug}>
              <Link href={`/learn/${article.slug}`} className="flex gap-4 rounded-3xl bg-surface p-4 ring-1 ring-border hover:ring-brand-200">
                <BookIcon className="size-[22px] shrink-0 text-brand-700" />
                <span>
                  <span className="block font-semibold text-brand-900">{article.title}</span>
                  <span className="block text-sm text-text-muted">{article.summary}</span>
                  <span className="mt-1 block text-xs text-text-muted">{article.minutes} min read</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Body>
    </Screen>
  );
}

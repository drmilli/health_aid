import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Body, Screen } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { articleBySlug } from "@/features/commerce/catalog";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: articleBySlug(slug)?.title ?? "Guide" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = articleBySlug(slug);
  if (!article) notFound();
  return (
    <Screen>
      <ScreenHeader title="Guide" backHref="/learn" />
      <Body>
        <article className="rounded-3xl bg-surface p-6 ring-1 ring-border lg:p-10">
          <p className="text-xs font-medium uppercase tracking-wider text-brand-600">{article.minutes} min read</p>
          <h2 className="mt-2 text-2xl font-semibold text-brand-900 lg:text-3xl">{article.title}</h2>
          <p className="mt-2 text-text-muted">{article.summary}</p>
          <div className="mt-6 space-y-4 leading-relaxed text-text">
            {article.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </article>
      </Body>
    </Screen>
  );
}

// Public facts about the website, used for SEO, share previews and structured data.
// NEXT_PUBLIC_SITE_URL overrides the address (e.g. for a preview); it is not a secret.
export const site = {
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://healthaid.cc").replace(/\/+$/, ""),
  name: "Health Aid",
  title: "Health Aid: find, book and pay for trusted healthcare",
  description:
    "Find verified doctors, hospitals, labs and pharmacies in Nigeria. Book visits, see a clinician online by video, voice or chat, and keep your health records private and in one place.",
  locale: "en_NG",
} as const;

/** The share banner (src/app/opengraph-image.jpg), for pages that set their own share text. */
const shareImage = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Health Aid: find, book and pay for trusted healthcare" };

/**
 * Metadata for a public page. A page's own openGraph/twitter settings replace the site-wide ones
 * rather than adding to them, so this always includes the site name, banner and large card.
 */
export function pageMetadata(page: { title: string; description: string; path: string; shareTitle: string; shareDescription: string }) {
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      type: "website" as const,
      siteName: site.name,
      locale: site.locale,
      url: page.path,
      title: page.shareTitle,
      description: page.shareDescription,
      images: [shareImage],
    },
    twitter: { card: "summary_large_image" as const, title: page.shareTitle, description: page.shareDescription, images: [shareImage] },
  };
}

// Product-help guides shown under Guides (/learn).
// Add a guide about a feature only once that feature is live (see unavailablePrefixes in nav-items).

export interface Article {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  body: string[];
}

/** Product-help articles only. Clinical education content needs clinician review before it is added. */
export const articles: Article[] = [
  { slug: "prepare-for-telehealth", title: "Getting ready for a video consultation", summary: "A quiet spot, a charged phone and your questions written down.", minutes: 3, body: ["Find a quiet, private place with good light.", "Charge your phone or laptop and check your internet connection. If video struggles, you can switch to audio.", "Write down your questions and any medicines you take so you don't forget them.", "Health Aid is not an emergency service. If you need urgent help, contact local emergency services."] },
  { slug: "verified-providers", title: "What the verified badge means", summary: "Why every listing on Health Aid carries a verification badge.", minutes: 2, body: ["Providers and partners are listed only after Health Aid checks their licences and documents.", "Verification is repeated periodically. If something looks wrong, contact support."] },
];
export const articleBySlug = (slug: string) => articles.find((item) => item.slug === slug);

import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** The public pages search engines should list. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/specialties", priority: 0.8, changeFrequency: "monthly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
  ];
  return pages.map(({ path, priority, changeFrequency }) => ({ url: `${site.url}${path}`, lastModified: new Date(), changeFrequency, priority }));
}

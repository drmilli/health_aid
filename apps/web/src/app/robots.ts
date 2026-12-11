import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/**
 * Search engines may crawl everything except the API. Signed-in and sign-in pages carry a
 * "noindex" tag instead of being blocked here, so crawlers can see it and leave them out.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/v1/"],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}

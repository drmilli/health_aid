import {
  AboutSection,
  AiSection,
  ApproachSection,
  Hero,
  ServicesSection,
  TestimonialsSection,
  ValuesSection,
} from "@/features/marketing";
import { site } from "@/lib/site";

/** Tells search engines who runs the site; shown in results as the name, logo and description. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${site.url}/#organization`,
      name: site.name,
      url: site.url,
      logo: `${site.url}/icons/icon-512.png`,
      description: site.description,
      areaServed: { "@type": "Country", name: "Nigeria" },
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      name: site.name,
      url: site.url,
      inLanguage: "en-NG",
      publisher: { "@id": `${site.url}/#organization` },
    },
  ],
};

export default function HomePage() {
  return (
    <main id="main" className="flex-1">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <Hero />
      <AboutSection />
      <ValuesSection />
      <ApproachSection />
      <AiSection />
      <TestimonialsSection />
      <ServicesSection />
    </main>
  );
}

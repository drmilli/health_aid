import {
  AboutSection,
  AiSection,
  ApproachSection,
  Hero,
  ServicesSection,
  TestimonialsSection,
  ValuesSection,
} from "@/features/marketing";

export default function HomePage() {
  return (
    <main id="main" className="flex-1">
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

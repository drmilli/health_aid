import { testimonials, type Testimonial } from "./content";
import { Eyebrow } from "./eyebrow";
import { LandingImage } from "./landing-image";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

function QuoteCard({ item }: { item: Testimonial }) {
  return (
    <figure className="flex min-h-[300px] flex-col justify-between rounded-3xl bg-brand-50 p-7 ring-1 ring-brand-100">
      <div>
        <span aria-hidden="true" className="block font-[family-name:var(--font-display)] text-6xl leading-none text-brand-400">&ldquo;</span>
        <p className="font-[family-name:var(--font-display)] text-2xl font-medium text-brand-900">{item.title}</p>
        <blockquote className="mt-3 text-sm leading-relaxed text-text-muted">{item.quote}</blockquote>
      </div>
      <figcaption className="mt-8 flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-accent-400 text-sm font-medium text-brand-950">
          {initials(item.name)}
        </span>
        <span>
          <span className="block text-sm font-medium text-text">{item.name}</span>
          <span className="block text-xs text-text-muted">{item.role}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/** Shows only real, consented testimonials; hidden while there are none. */
export function TestimonialsSection() {
  if (testimonials.length === 0) return null;
  const [first, second, third] = testimonials;

  return (
    <section aria-labelledby="testimonials-title" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <div className="text-center">
        <Eyebrow>Testimonials</Eyebrow>
        <h2 id="testimonials-title" className="mx-auto mt-4 max-w-xl text-3xl font-medium tracking-tight text-brand-900 sm:text-4xl">
          Real stories from our community
        </h2>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {first && <QuoteCard item={first} />}
        {second && (
          // testimonial.jpg is a placeholder stock photo. Replace it with a consented photo of this person
          // before adding real testimonials: stock models must not appear to endorse Health Aid.
          <LandingImage file="testimonial.jpg" alt="" tone="deep" position="50% 20%" sizes="(min-width: 768px) 33vw, 100vw" className="min-h-[300px] rounded-3xl">
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-900/80 to-transparent p-6 pt-20 text-white">
              <p className="font-medium">{second.name}</p>
              <p className="text-xs text-white/80">{second.role}</p>
              <p className="mt-3 text-sm leading-relaxed text-white/90">{second.quote}</p>
            </div>
          </LandingImage>
        )}
        {third && <QuoteCard item={third} />}
      </div>
    </section>
  );
}

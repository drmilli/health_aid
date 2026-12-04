/**
 * Landing page copy. Claims here must be true for the product as built:
 * no invented statistics, ratings, user counts or compliance certifications.
 * Replace with approved marketing copy when available.
 */

export const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/specialties", label: "Specialties" },
  { href: "/#services", label: "Services" },
  { href: "/contact", label: "Contact" },
];

export const hero = {
  badge: "Verified partners only",
  title: "Your trusted partner in modern healthcare",
  cta: { href: "/sign-up", label: "Get started" },
  blurbTitle: "Care in one place",
  blurb:
    "Find verified hospitals, clinics, labs and pharmacies, consult a clinician online, and keep your records together, from anywhere.",
  stat: { value: "100%", label: "Verified listings", detail: "Every partner on Health Aid carries a verified-partner badge." },
  pills: ["Caring", "Private", "Personal", "Reliable"],
};

export const about = {
  eyebrow: "About us",
  statement:
    "Health Aid connects patients with verified providers, making it simpler to find, book, consult, buy and pay for healthcare, from the first question to full recovery.",
  impact: {
    value: "6",
    label: "Kinds of care in one place",
    items: ["Hospitals & clinics", "Laboratories", "Imaging centres", "Pharmacies", "Wellness", "Medical equipment"],
  },
  features: [
    {
      icon: "heart" as const,
      tag: "Connected care",
      title: "Smart care",
      body: "Bookings, consultations, prescriptions and results stay together, so every visit picks up where the last one ended.",
    },
    {
      icon: "shield" as const,
      tag: "Data privacy",
      title: "Private by default",
      body: "Your sensitive records are visible only to you and the treating providers you consent to.",
    },
  ],
};

export const values = {
  eyebrow: "Why choose us",
  title: "A simpler path to complete medical care",
  intro: "Patient-centred care through verified providers, clear prices and support at every step.",
  items: [
    { name: "Compassion", body: "Care that treats people with dignity, including discreet options for sensitive needs." },
    { name: "Collaboration", body: "Doctors, facilities, labs and pharmacies working from the same plan for you." },
    { name: "Transparency", body: "Clear prices, preparation guidance and verified credentials before you book." },
    { name: "Privacy", body: "You decide who can see your records, and you can revoke access at any time." },
    { name: "Accessibility", body: "Care from your phone or computer, designed to work on everyday connections." },
  ],
  commitment: "We're committed to delivering a high standard of care, with sensitivity.",
};

export const approach = {
  eyebrow: "Approach",
  title: "The Health Aid care model",
  intro: "Find the right provider, get seen, and follow through, without starting over at each step.",
  caption:
    "Our model brings clinicians, partner facilities and pharmacies into one connected journey, from first consultation to follow-up and recovery.",
};

export interface Testimonial {
  title: string;
  quote: string;
  name: string;
  role: string;
}

/** Real, consented patient testimonials only. The section is hidden in production while empty. */
export const testimonials: Testimonial[] = [];

/** Development-only layout samples. Never rendered in production builds. */
export const sampleTestimonials: Testimonial[] = [
  { title: "Sample review", quote: "Placeholder text to preview the layout. Replace with a real, consented testimonial.", name: "Sample Patient", role: "Patient" },
  { title: "Sample review", quote: "Placeholder text to preview the layout.", name: "Sample Caregiver", role: "Caregiver" },
  { title: "Sample review", quote: "Placeholder text to preview the layout. Replace with a real, consented testimonial.", name: "Sample Patient", role: "Patient" },
];

export const services = {
  eyebrow: "Services",
  title: "Care that fits around your life",
  intro: "Start with an online consultation or a visit to a verified facility. More services are on the way.",
  items: [
    {
      image: "service-telehealth.jpg",
      alt: "A woman on a video call from home with her laptop",
      title: "Online consultations",
      body: "See a clinician by video, audio or chat, with intake forms tailored to each specialty.",
      href: "/specialties",
      status: null,
    },
    {
      image: "service-clinic.jpg",
      alt: "A doctor going over a report with a patient",
      title: "Hospital & clinic visits",
      body: "Compare verified facilities, see prices and availability, and book a slot that suits you.",
      href: "/sign-in",
      status: null,
    },
    {
      image: "service-diagnostics.jpg",
      alt: "A scientist working at a microscope in a laboratory",
      title: "Lab tests & medicines",
      body: "Book tests with home collection, receive results securely, and order prescribed medicines.",
      href: "/about",
      status: "Coming soon",
    },
  ],
};

export const footer = {
  title: "Stay ahead of your health journey",
  body: "Create a free account to book care, keep your records together and manage care for your family.",
  cta: { href: "/sign-up", label: "Create your free account" },
  columns: [
    { title: "Explore", links: [{ href: "/", label: "Home" }, { href: "/about", label: "About" }, { href: "/specialties", label: "Specialties" }, { href: "/contact", label: "Contact" }] },
    { title: "Care", links: [{ href: "/specialties", label: "Online consultations" }, { href: "/#services", label: "Clinic visits" }, { href: "/#services", label: "Labs & medicines" }] },
    { title: "Account", links: [{ href: "/sign-in", label: "Sign in" }, { href: "/sign-up", label: "Create account" }, { href: "/contact", label: "Partner with us" }] },
  ],
  // Approved emergency guidance is pending (task.md); keep this generic until supplied.
  disclaimer: "Health Aid is not an emergency service.",
};

/**
 * AI section. Must match ENGINEERING.md section 9: assistive only, never diagnoses or
 * prescribes, labelled outputs, emergency redirect. AI is not live yet (deferred from Phase 1).
 * Interface snippets are illustrative previews, not real output or real providers.
 */
export const ai = {
  eyebrow: "AI assistance",
  status: "Coming soon",
  title: "Find the right care faster, with AI that knows its limits",
  intro:
    "Our assistant helps you search, choose the right specialist and get ready for your visit. Diagnosis and treatment always come from a qualified clinician.",
  photo: {
    file: "ai-assistant.jpg",
    alt: "A woman smiling at her phone while relaxing in an armchair at home",
    label: "Find the right specialist",
  },
  preview: {
    question: "I've had an itchy rash on my arm for about a week.",
    answer: "A dermatologist (skin specialist) may be a good place to start. A primary care doctor can also help.",
    specialties: ["Dermatology", "Primary care"],
    disclaimer: "AI suggestion · Not a diagnosis",
  },
  search: {
    title: "Smart search",
    body: "Describe what you need in your own words. We'll find matching verified providers, services and medicines.",
    query: "Children's doctor open Saturday",
    results: [
      { name: "Paediatrics", meta: "2.1 km · Sat 9:00" },
      { name: "Family medicine", meta: "3.4 km · Sat 10:30" },
    ],
  },
  summary: {
    title: "Ready for your visit",
    body: "Your intake answers are summarised for your clinician to review, so your time goes to you.",
    rows: ["Main concern", "How long", "Medicines"],
  },
  support: {
    title: "Help any time",
    body: "Ask about bookings, payments or your account.",
    question: "How do I reschedule?",
  },
  guardrails: [
    { icon: "stethoscope" as const, text: "Never diagnoses or prescribes" },
    { icon: "tag" as const, text: "Every AI answer is clearly labelled" },
    { icon: "alert" as const, text: "Emergencies go straight to emergency guidance" },
    { icon: "lock" as const, text: "No health data shared without your consent" },
  ],
};

/** Telehealth specialties (prd.md section 6). Launch availability is still being confirmed. */
export interface SpecialtyOption {
  slug: string;
  /** Plain-language name patients see everywhere. */
  name: string;
  /** Shorter plain label for chips. */
  short: string;
  /** The clinical name, shown as secondary detail and matched by search. */
  medical?: string;
  /** Who you'd see, in plain words ("a skin doctor"). */
  doctor: string;
  enhancedPrivacy?: boolean;
}

export const specialties: SpecialtyOption[] = [
  { slug: "primary-care", name: "General care", short: "General care", medical: "Family medicine", doctor: "a general doctor" },
  { slug: "internal-medicine", name: "Adult general care", short: "Adult care", medical: "Internal medicine", doctor: "an adult general doctor" },
  { slug: "counselling", name: "Counselling", short: "Counselling", doctor: "a counsellor", enhancedPrivacy: true },
  { slug: "psychiatry", name: "Mental health", short: "Mental health", medical: "Psychiatry", doctor: "a mental health doctor", enhancedPrivacy: true },
  { slug: "dental", name: "Teeth", short: "Teeth", medical: "Dentistry", doctor: "a dentist" },
  { slug: "eye-care", name: "Eyes", short: "Eyes", medical: "Ophthalmology", doctor: "an eye doctor" },
  { slug: "ent", name: "Ear, nose & throat", short: "Ear, nose & throat", medical: "ENT (otolaryngology)", doctor: "an ear, nose and throat doctor" },
  { slug: "dermatology", name: "Skin", short: "Skin", medical: "Dermatology", doctor: "a skin doctor" },
  { slug: "gynaecology", name: "Women's health & pregnancy", short: "Women's health", medical: "Gynaecology & obstetrics", doctor: "a women's health doctor", enhancedPrivacy: true },
  { slug: "sexual-health", name: "Sexual health", short: "Sexual health", medical: "Sexual & reproductive health", doctor: "a sexual health doctor", enhancedPrivacy: true },
  { slug: "urology", name: "Urinary & men's health", short: "Urinary health", medical: "Urology", doctor: "a urinary health doctor", enhancedPrivacy: true },
  { slug: "neurology", name: "Brain & nerves", short: "Brain & nerves", medical: "Neurology", doctor: "a brain and nerve doctor" },
  { slug: "surgery", name: "Surgery", short: "Surgery", medical: "General surgery", doctor: "a surgeon" },
  { slug: "physiotherapy", name: "Recovery & physio", short: "Physio", medical: "Physiotherapy & rehabilitation", doctor: "a physiotherapist" },
  { slug: "nursing", name: "Nursing care", short: "Nursing", doctor: "a nurse" },
];

export function specialtyBySlug(slug: string | null | undefined): SpecialtyOption | undefined {
  return specialties.find((item) => item.slug === slug);
}

/** Other clinical names the API may use for a specialty. */
const ALIASES: Record<string, string> = {
  "primary care": "primary-care",
  "general practice": "primary-care",
  "general medicine": "primary-care",
  gynecology: "gynaecology",
  obstetrics: "gynaecology",
  ophthalmology: "eye-care",
  otolaryngology: "ent",
  dentistry: "dental",
  "mental health": "psychiatry",
  physiotherapy: "physiotherapy",
  rehabilitation: "physiotherapy",
};

/**
 * Matches free-text specialty names from the API (often clinical, e.g. "Primary care" or
 * "Dermatology") to the plain-language catalogue entry, so patients see "General care" or "Skin".
 */
export function specialtyFromApi(value: string | null | undefined): SpecialtyOption | undefined {
  if (!value) return undefined;
  const text = value.trim().toLowerCase();
  const slug = text.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (
    specialtyBySlug(value) ??
    specialtyBySlug(slug) ??
    specialtyBySlug(ALIASES[text]) ??
    specialties.find((item) => [item.name, item.short, item.medical].some((name) => name?.toLowerCase() === text))
  );
}

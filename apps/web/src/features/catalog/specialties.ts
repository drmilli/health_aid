/** Telehealth specialties (prd.md section 6). Launch availability is still being confirmed. */
export interface SpecialtyOption {
  slug: string;
  name: string;
  /** Shorter label for chips. */
  short: string;
  enhancedPrivacy?: boolean;
}

export const specialties: SpecialtyOption[] = [
  { slug: "primary-care", name: "Primary care", short: "Primary care" },
  { slug: "internal-medicine", name: "Internal medicine", short: "Internal med." },
  { slug: "counselling", name: "Counselling", short: "Counselling", enhancedPrivacy: true },
  { slug: "psychiatry", name: "Psychiatry", short: "Psychiatry", enhancedPrivacy: true },
  { slug: "dental", name: "Dental", short: "Dental" },
  { slug: "eye-care", name: "Eye care", short: "Eye care" },
  { slug: "ent", name: "ENT", short: "ENT" },
  { slug: "dermatology", name: "Dermatology & skin care", short: "Dermatology" },
  { slug: "gynaecology", name: "Gynaecology & obstetrics", short: "Gynaecology", enhancedPrivacy: true },
  { slug: "sexual-health", name: "Sexual & reproductive health", short: "Sexual health", enhancedPrivacy: true },
  { slug: "urology", name: "Urology", short: "Urology", enhancedPrivacy: true },
  { slug: "neurology", name: "Neurology", short: "Neurology" },
  { slug: "surgery", name: "Surgery", short: "Surgery" },
  { slug: "physiotherapy", name: "Physiotherapy & rehabilitation", short: "Physiotherapy" },
  { slug: "nursing", name: "Nursing services", short: "Nursing" },
];

export function specialtyBySlug(slug: string | null | undefined): SpecialtyOption | undefined {
  return specialties.find((item) => item.slug === slug);
}

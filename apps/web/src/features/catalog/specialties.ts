/**
 * Medical specialties patients can search by. Each is shown as its medical name with the
 * everyday term in brackets, e.g. "Dermatology (skin)".
 * Slugs are stable: older links such as /search?specialty=dental keep working.
 */
export type SpecialtyGroup = "everyday" | "heart-blood" | "organs" | "brain-mind" | "women-children" | "senses" | "bones" | "surgery" | "tests";

export interface SpecialtyOption {
  slug: string;
  /** The medical name, e.g. "Dermatology". */
  medical: string;
  /** The everyday term shown in brackets, e.g. "skin". */
  common: string;
  /** Plain name used in short places such as provider cards ("Skin"). */
  name: string;
  /** Shorter plain label for chips. */
  short: string;
  /** Who you'd see, in plain words ("a skin doctor"). */
  doctor: string;
  emoji: string;
  group: SpecialtyGroup;
  /** Extra words people might search with. */
  keywords?: string[];
  enhancedPrivacy?: boolean;
}

export const specialtyGroups: { id: SpecialtyGroup; title: string }[] = [
  { id: "everyday", title: "Everyday care" },
  { id: "women-children", title: "Women, pregnancy & children" },
  { id: "brain-mind", title: "Brain & mind" },
  { id: "heart-blood", title: "Heart, lungs & blood" },
  { id: "organs", title: "Organs, hormones & immunity" },
  { id: "senses", title: "Eyes, ears, skin, teeth & feet" },
  { id: "bones", title: "Bones, joints & recovery" },
  { id: "surgery", title: "Surgery & anaesthesia" },
  { id: "tests", title: "Scans & lab tests" },
];

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type Seed = Omit<SpecialtyOption, "name" | "short"> & { name?: string; short?: string };
const seed: Seed[] = [
  { slug: "primary-care", medical: "Family Medicine", common: "general care for the whole family", name: "General care", short: "Family medicine", doctor: "a family doctor", emoji: "🏡", group: "everyday", keywords: ["gp", "general practice", "general doctor", "primary care"] },
  { slug: "internal-medicine", medical: "Internal Medicine", common: "general adult care", name: "Adult general care", short: "Internal medicine", doctor: "an adult general doctor", emoji: "🩺", group: "everyday", keywords: ["physician", "internist"] },
  { slug: "emergency-medicine", medical: "Emergency Medicine", common: "emergency care", name: "Emergency care", short: "Emergency", doctor: "an emergency doctor", emoji: "🚑", group: "everyday", keywords: ["urgent", "accident", "a&e"] },
  { slug: "infectious-disease", medical: "Infectious Disease", common: "infections", name: "Infections", short: "Infections", doctor: "an infection specialist", emoji: "🦠", group: "everyday", keywords: ["malaria", "typhoid", "fever", "hiv"] },
  { slug: "counselling", medical: "Counselling", common: "talking therapy", name: "Counselling", short: "Counselling", doctor: "a counsellor", emoji: "💬", group: "brain-mind", keywords: ["therapy", "therapist", "stress"], enhancedPrivacy: true },

  { slug: "gynaecology", medical: "Gynecology", common: "women's reproductive health", name: "Women's health", short: "Gynecology", doctor: "a women's health doctor", emoji: "🌸", group: "women-children", keywords: ["gynaecology", "period", "fertility", "womb"], enhancedPrivacy: true },
  { slug: "obstetrics", medical: "Obstetrics", common: "pregnancy and childbirth", name: "Pregnancy & childbirth", short: "Obstetrics", doctor: "a pregnancy doctor", emoji: "🤰", group: "women-children", keywords: ["antenatal", "pregnant", "midwife", "delivery"], enhancedPrivacy: true },
  { slug: "pediatrics", medical: "Pediatrics", common: "children", name: "Children", short: "Pediatrics", doctor: "a children's doctor", emoji: "🧸", group: "women-children", keywords: ["paediatrics", "child", "baby", "kids"] },
  { slug: "sexual-health", medical: "Sexual Health", common: "sexual and reproductive health", name: "Sexual health", short: "Sexual health", doctor: "a sexual health doctor", emoji: "🔒", group: "women-children", keywords: ["sti", "contraception"], enhancedPrivacy: true },
  { slug: "geriatrics", medical: "Geriatrics", common: "elderly care", name: "Elderly care", short: "Geriatrics", doctor: "an elderly care doctor", emoji: "👵🏾", group: "everyday", keywords: ["old age", "senior"] },

  { slug: "neurology", medical: "Neurology", common: "brain and nerves", name: "Brain & nerves", short: "Neurology", doctor: "a brain and nerve doctor", emoji: "🧠", group: "brain-mind", keywords: ["headache", "seizure", "stroke", "epilepsy"] },
  { slug: "psychiatry", medical: "Psychiatry", common: "mental health", name: "Mental health", short: "Psychiatry", doctor: "a mental health doctor", emoji: "🌿", group: "brain-mind", keywords: ["depression", "anxiety", "mental"], enhancedPrivacy: true },

  { slug: "cardiology", medical: "Cardiology", common: "heart", name: "Heart", short: "Cardiology", doctor: "a heart doctor", emoji: "❤️", group: "heart-blood", keywords: ["blood pressure", "hypertension", "chest pain"] },
  { slug: "pulmonology", medical: "Pulmonology", common: "lungs", name: "Lungs", short: "Pulmonology", doctor: "a lung doctor", emoji: "🫁", group: "heart-blood", keywords: ["asthma", "cough", "breathing"] },
  { slug: "hematology", medical: "Hematology", common: "blood", name: "Blood", short: "Hematology", doctor: "a blood doctor", emoji: "🩸", group: "heart-blood", keywords: ["haematology", "sickle cell", "anaemia", "anemia"] },

  { slug: "endocrinology", medical: "Endocrinology", common: "hormones and diabetes", name: "Hormones & diabetes", short: "Endocrinology", doctor: "a hormone and diabetes doctor", emoji: "⚖️", group: "organs", keywords: ["diabetes", "thyroid", "sugar"] },
  { slug: "gastroenterology", medical: "Gastroenterology", common: "stomach and gut", name: "Stomach & gut", short: "Gastroenterology", doctor: "a stomach and gut doctor", emoji: "🍽️", group: "organs", keywords: ["ulcer", "liver", "digestion", "belly"] },
  { slug: "nephrology", medical: "Nephrology", common: "kidneys", name: "Kidneys", short: "Nephrology", doctor: "a kidney doctor", emoji: "🫘", group: "organs", keywords: ["kidney", "dialysis"] },
  { slug: "urology", medical: "Urology", common: "urinary tract and male reproductive system", name: "Urinary & men's health", short: "Urology", doctor: "a urinary health doctor", emoji: "💧", group: "organs", keywords: ["prostate", "bladder", "men's health"], enhancedPrivacy: true },
  { slug: "rheumatology", medical: "Rheumatology", common: "joints and autoimmune disease", name: "Joints & autoimmune", short: "Rheumatology", doctor: "a joint and autoimmune doctor", emoji: "🤲🏾", group: "organs", keywords: ["arthritis", "lupus"] },
  { slug: "allergy-immunology", medical: "Allergy and Immunology", common: "allergies", name: "Allergies", short: "Allergy", doctor: "an allergy doctor", emoji: "🤧", group: "organs", keywords: ["allergy", "immune", "immunology"] },
  { slug: "oncology", medical: "Oncology", common: "cancer", name: "Cancer care", short: "Oncology", doctor: "a cancer doctor", emoji: "🎗️", group: "organs", keywords: ["tumour", "tumor", "chemotherapy"] },

  { slug: "eye-care", medical: "Ophthalmology", common: "eyes", name: "Eyes", short: "Ophthalmology", doctor: "an eye doctor", emoji: "👁️", group: "senses", keywords: ["eye", "vision", "glasses"] },
  { slug: "ent", medical: "Otolaryngology (ENT)", common: "ear, nose, and throat", name: "Ear, nose & throat", short: "ENT", doctor: "an ear, nose and throat doctor", emoji: "👂🏾", group: "senses", keywords: ["ent", "otolaryngology", "sinus", "hearing"] },
  { slug: "dermatology", medical: "Dermatology", common: "skin", name: "Skin", short: "Dermatology", doctor: "a skin doctor", emoji: "✨", group: "senses", keywords: ["rash", "acne", "eczema", "hair"] },
  { slug: "general-dental", medical: "General Dental Care", common: "check-ups, cleaning and fillings", name: "General dental care", short: "Dental care", doctor: "a dentist", emoji: "🪥", group: "everyday", keywords: ["dentist", "toothache", "scaling", "filling"] },
  { slug: "dental", medical: "Dentistry", common: "teeth", name: "Teeth", short: "Dentistry", doctor: "a dentist", emoji: "🦷", group: "senses", keywords: ["dentist", "tooth", "teeth", "braces"] },
  { slug: "podiatry", medical: "Podiatry", common: "feet", name: "Feet", short: "Podiatry", doctor: "a foot specialist", emoji: "🦶🏾", group: "senses", keywords: ["foot", "diabetic foot"] },

  { slug: "orthopedics", medical: "Orthopedics", common: "bones and joints", name: "Bones & joints", short: "Orthopedics", doctor: "a bone doctor", emoji: "🦴", group: "bones", keywords: ["orthopaedics", "fracture", "back pain"] },
  { slug: "physiotherapy", medical: "Physical Medicine and Rehabilitation (PM&R)", common: "rehabilitation", name: "Recovery & physio", short: "Rehabilitation", doctor: "a rehabilitation specialist", emoji: "🏃🏾", group: "bones", keywords: ["physiotherapy", "physio", "pm&r", "rehab"] },

  { slug: "surgery", medical: "General Surgery", common: "surgery", name: "Surgery", short: "General surgery", doctor: "a surgeon", emoji: "🏥", group: "surgery", keywords: ["operation", "hernia", "appendix"] },
  { slug: "plastic-surgery", medical: "Plastic Surgery", common: "cosmetic and reconstructive surgery", name: "Cosmetic & reconstructive surgery", short: "Plastic surgery", doctor: "a plastic surgeon", emoji: "🪞", group: "surgery", keywords: ["cosmetic", "reconstructive", "burns"] },
  { slug: "neurosurgery", medical: "Neurosurgery", common: "brain and spine surgery", name: "Brain & spine surgery", short: "Neurosurgery", doctor: "a brain and spine surgeon", emoji: "⚕️", group: "surgery", keywords: ["spine", "brain surgery"] },
  { slug: "anesthesiology", medical: "Anesthesiology", common: "pain control and sedation", name: "Pain control & sedation", short: "Anesthesiology", doctor: "a pain and sedation doctor", emoji: "💉", group: "surgery", keywords: ["anaesthesia", "pain"] },

  { slug: "radiology", medical: "Radiology", common: "imaging (X-ray, CT, MRI)", name: "Scans & imaging", short: "Radiology", doctor: "a scans doctor", emoji: "🩻", group: "tests", keywords: ["x-ray", "xray", "ct", "mri", "ultrasound", "scan"] },
  { slug: "pathology", medical: "Pathology", common: "lab diagnosis from tissue and blood samples", name: "Lab diagnosis", short: "Pathology", doctor: "a lab doctor", emoji: "🔬", group: "tests", keywords: ["lab", "laboratory", "biopsy", "blood test"] },

  { slug: "nursing", medical: "Nursing Care", common: "nurses at home or in clinic", name: "Nursing care", short: "Nursing", doctor: "a nurse", emoji: "🧑🏾‍⚕️", group: "everyday", keywords: ["nurse", "home care"] },
];

export const specialties: SpecialtyOption[] = seed.map((item) => ({ ...item, name: item.name ?? cap(item.common), short: item.short ?? item.medical }));

/** "Dermatology (skin)": the label used on Find care. */
export function specialtyLabel(item: SpecialtyOption): string {
  return `${item.medical} (${item.common})`;
}

/** Most-booked specialties, shown first on Find care. */
export const popularSpecialtySlugs = ["primary-care", "general-dental", "pediatrics", "gynaecology", "dermatology", "psychiatry", "cardiology", "eye-care"];

export function specialtyBySlug(slug: string | null | undefined): SpecialtyOption | undefined {
  return specialties.find((item) => item.slug === slug);
}

/** True when any of the specialty's names or keywords contain the search text. */
export function specialtyMatches(item: SpecialtyOption, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return [item.medical, item.common, item.name, item.short, ...(item.keywords ?? [])].some((text) => text.toLowerCase().includes(q));
}

/** Other clinical names the API may use for a specialty. */
const ALIASES: Record<string, string> = {
  "primary care": "primary-care",
  "general practice": "primary-care",
  "general medicine": "primary-care",
  "family medicine": "primary-care",
  gynecology: "gynaecology",
  "gynaecology & obstetrics": "gynaecology",
  obstetrics: "obstetrics",
  paediatrics: "pediatrics",
  haematology: "hematology",
  orthopaedics: "orthopedics",
  anaesthesiology: "anesthesiology",
  anaesthesia: "anesthesiology",
  ophthalmology: "eye-care",
  otolaryngology: "ent",
  dentistry: "dental",
  "general dentistry": "general-dental",
  "mental health": "psychiatry",
  physiotherapy: "physiotherapy",
  rehabilitation: "physiotherapy",
  "physical medicine and rehabilitation": "physiotherapy",
  allergy: "allergy-immunology",
  immunology: "allergy-immunology",
};

/**
 * Matches free-text specialty names from the API (often clinical, e.g. "Primary care" or
 * "Dermatology") to the catalogue entry.
 */
export function specialtyFromApi(value: string | null | undefined): SpecialtyOption | undefined {
  if (!value) return undefined;
  const text = value.trim().toLowerCase();
  const slug = text.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (
    specialtyBySlug(value) ??
    specialtyBySlug(slug) ??
    specialtyBySlug(ALIASES[text]) ??
    specialties.find((item) => [item.name, item.short, item.medical].some((name) => name.toLowerCase() === text))
  );
}

/**
 * Preview assistant: deterministic, rule-based replies that run entirely in the browser.
 * Nothing the user types is stored or sent anywhere. It stands in for the planned NVIDIA-hosted
 * assistant (docs/decisions/nvidia-evaluation.md) and follows ENGINEERING.md section 9:
 * assistive only, never diagnoses or prescribes, labels every answer, and redirects emergencies.
 */

export type AssistantReply =
  | { kind: "emergency"; text: string }
  | { kind: "specialty"; text: string; suggestions: { slug: string; label: string }[] }
  | { kind: "decline"; text: string; suggestions: { slug: string; label: string }[] }
  | { kind: "info"; text: string; links?: { href: string; label: string }[] };

// Approved emergency/crisis wording and partner escalation protocol are pending (task.md).
// Keep this generic and conservative until they are supplied.
const EMERGENCY = [
  "chest pain", "can't breathe", "cant breathe", "cannot breathe", "difficulty breathing", "not breathing",
  "unconscious", "fainted", "seizure", "fitting", "stroke", "face drooping", "severe bleeding", "bleeding heavily",
  "suicide", "kill myself", "end my life", "self harm", "self-harm", "overdose", "poison", "choking",
];

const MEDICINE = ["medicine", "medication", "drug", "tablet", "pill", "dose", "dosage", "prescribe", "prescription", "antibiotic", "vitamin", "supplement", "what should i take", "treatment for"];

const SPECIALTY_RULES: { words: string[]; slug: string; label: string; doctor: string }[] = [
  { words: ["rash", "skin", "itch", "acne", "eczema", "hair loss", "nail", "spots"], slug: "dermatology", label: "Skin", doctor: "a skin doctor" },
  { words: ["tooth", "teeth", "gum", "dental", "jaw"], slug: "dental", label: "Teeth", doctor: "a dentist" },
  { words: ["eye", "vision", "blurry", "sight"], slug: "eye-care", label: "Eyes", doctor: "an eye doctor" },
  { words: ["ear", "throat", "nose", "sinus", "tonsil", "hearing"], slug: "ent", label: "Ear, nose & throat", doctor: "an ear, nose and throat doctor" },
  { words: ["anxious", "anxiety", "stress", "depress", "sad", "lonely", "panic", "grief", "can't sleep", "insomnia"], slug: "counselling", label: "Counselling", doctor: "a counsellor" },
  { words: ["period", "pregnan", "menstrua", "fertility", "vaginal", "antenatal"], slug: "gynaecology", label: "Women's health", doctor: "a women's health doctor" },
  { words: ["back pain", "joint", "knee", "sprain", "injury", "muscle", "posture", "stiff"], slug: "physiotherapy", label: "Physio", doctor: "a physiotherapist" },
  { words: ["headache", "migraine", "numb", "tingling", "dizzy", "memory"], slug: "neurology", label: "Brain & nerves", doctor: "a brain and nerve doctor" },
  { words: ["blood pressure", "diabetes", "sugar level", "cholesterol"], slug: "internal-medicine", label: "Adult care", doctor: "an adult general doctor" },
];

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Word-start matching so "ear" doesn't match "heart" or "year". Words of three letters or fewer must match whole
 * (optionally plural); longer stems match as prefixes ("depress" → "depressed").
 */
const includesAny = (text: string, words: string[]) =>
  words.some((word) => {
    const pattern = word.length <= 3 ? `\\b${escape(word)}s?\\b` : `\\b${escape(word)}`;
    return new RegExp(pattern).test(text);
  });

/** Interim emergency wording; replace with the approved text and local contacts once signed off (task.md). */
export const EMERGENCY_TEXT =
  "This could be an emergency. Please contact your local emergency services or go to the nearest hospital now. If you're thinking about harming yourself, reach out to someone you trust and get urgent help immediately. Health Aid is not an emergency service.";

export function reply(input: string): AssistantReply {
  const text = input.toLowerCase();

  if (includesAny(text, EMERGENCY)) {
    return {
      kind: "emergency",
      text: EMERGENCY_TEXT,
    };
  }

  if (includesAny(text, MEDICINE)) {
    return {
      kind: "decline",
      text: "I can't recommend medicines, doses or treatments. A qualified clinician can assess you and prescribe safely if you need it. You can book a consultation now.",
      suggestions: [{ slug: "primary-care", label: "General care" }],
    };
  }

  if (includesAny(text, ["reschedule", "cancel", "booking", "appointment"])) {
    return {
      kind: "info",
      text: "You can see, cancel or rejoin your appointments from Bookings. To change a time, cancel and choose a new slot from the provider's page.",
      links: [{ href: "/bookings", label: "Open bookings" }],
    };
  }

  if (includesAny(text, ["pay", "refund", "receipt", "wallet", "charge"])) {
    return {
      kind: "info",
      text: "Payments are made in naira when you book, and receipts appear in your Wallet. For a refund question, our support team can help.",
      links: [{ href: "/wallet", label: "Open wallet" }, { href: "/support", label: "Contact support" }],
    };
  }

  const matches = SPECIALTY_RULES.filter((rule) => includesAny(text, rule.words));
  if (matches.length) {
    const first = matches[0]!;
    const suggestions = [...matches.slice(0, 2).map(({ slug, label }) => ({ slug, label })), { slug: "primary-care", label: "General care" }];
    return {
      kind: "specialty",
      text: `Seeing ${first.doctor} may be a good place to start. A general doctor can also check you and refer you if needed. If your symptoms are severe or getting worse quickly, seek urgent care.`,
      suggestions: suggestions.filter((item, index, all) => all.findIndex((other) => other.slug === item.slug) === index),
    };
  }

  if (includesAny(text, ["fever", "cough", "cold", "tired", "pain", "sick", "unwell", "vomit", "diarr", "stomach"])) {
    return {
      kind: "specialty",
      text: "A general doctor is a good first step for this. They can assess you and refer you to a specialist if needed. If your symptoms are severe or getting worse quickly, seek urgent care.",
      suggestions: [{ slug: "primary-care", label: "General care" }],
    };
  }

  return {
    kind: "info",
    text: "I can help you find the right kind of specialist, search for providers, or answer questions about bookings and payments. Try describing what you're feeling, or what you need help with.",
  };
}

export const starterPrompts = [
  "I've had an itchy rash for a week",
  "Which doctor should I see for back pain?",
  "I've been feeling anxious lately",
  "How do I reschedule a booking?",
];

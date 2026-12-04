import type { Provider } from "./types";

type SampleProvider = Omit<Provider, "specialtyLabel" | "source">;

/**
 * SYNTHETIC DEMO DATA. Names, facilities, ratings and fees are invented and must never
 * be shown as real providers. Photos are Pexels stock models (see features/providers/PHOTO_CREDITS.md).
 * Replace with the directory API when it exists.
 */
export const sampleProviderRecords: SampleProvider[] = [
  {
    id: "p1", name: "Dr. Adaeze Okonkwo", title: "General practitioner", specialty: "primary-care",
    facility: "Demo Family Clinic", city: "Lekki, Lagos", photo: "/images/providers/p1.jpg", verified: true,
    rating: 4.9, reviewCount: 128, yearsExperience: 9, feeKobo: 1500000, languages: ["English", "Igbo"],
    formats: ["video", "audio", "chat"],
    about: "Sample profile. A family doctor focused on everyday health concerns, preventive care and follow-up for long-term conditions.",
  },
  {
    id: "p2", name: "Dr. Tunde Bakare", title: "Consultant physician", specialty: "internal-medicine",
    facility: "Demo Medical Centre", city: "Ikeja, Lagos", photo: "/images/providers/p2.jpg", verified: true,
    rating: 4.8, reviewCount: 96, yearsExperience: 14, feeKobo: 2500000, languages: ["English", "Yoruba"],
    formats: ["video", "audio", "in_person"],
    about: "Sample profile. Experienced in adult chronic conditions such as high blood pressure and diabetes, with in-person and online follow-up.",
  },
  {
    id: "p3", name: "Dr. Halima Sani", title: "Obstetrician & gynaecologist", specialty: "gynaecology",
    facility: "Demo Women's Clinic", city: "Wuse, Abuja", photo: "/images/providers/p3.jpg", verified: true,
    rating: 4.9, reviewCount: 74, yearsExperience: 11, feeKobo: 3000000, languages: ["English", "Hausa"],
    formats: ["video", "audio", "chat"],
    about: "Sample profile. Women's health and antenatal follow-up, with discreet, private consultations.",
  },
  {
    id: "p4", name: "Dr. Chinedu Eze", title: "Dermatologist", specialty: "dermatology",
    facility: "Demo Skin Clinic", city: "Victoria Island, Lagos", photo: "/images/providers/p4.jpg", verified: true,
    rating: 4.7, reviewCount: 61, yearsExperience: 7, feeKobo: 2000000, languages: ["English", "Igbo"],
    formats: ["video", "chat"],
    about: "Sample profile. Photo-based assessment of skin, hair and nail concerns, with referral when an in-person examination is needed.",
  },
  {
    id: "p5", name: "Ngozi Obi", title: "Licensed counsellor", specialty: "counselling",
    facility: "Demo Wellbeing Practice", city: "Online", photo: "/images/providers/p5.jpg", verified: true,
    rating: 5.0, reviewCount: 43, yearsExperience: 6, feeKobo: 1200000, languages: ["English", "Pidgin"],
    formats: ["video", "audio", "chat"],
    about: "Sample profile. A calm, confidential space to talk through stress, anxiety, grief and life changes.",
  },
  {
    id: "p6", name: "Dr. Funmi Adeyemi", title: "Dental surgeon", specialty: "dental",
    facility: "Demo Dental Studio", city: "Yaba, Lagos", photo: "/images/providers/p6.jpg", verified: true,
    rating: 4.8, reviewCount: 88, yearsExperience: 10, feeKobo: 1800000, languages: ["English", "Yoruba"],
    formats: ["video", "in_person"],
    about: "Sample profile. Dental advice and assessment online, with procedures at the partner clinic.",
  },
  {
    id: "p7", name: "Blessing Okafor", title: "Physiotherapist", specialty: "physiotherapy",
    facility: "Demo Rehab Centre", city: "Port Harcourt", photo: "/images/providers/p7.jpg", verified: true,
    rating: 4.9, reviewCount: 57, yearsExperience: 8, feeKobo: 1400000, languages: ["English"],
    formats: ["video", "in_person"],
    about: "Sample profile. Exercise programmes and progress tracking for back pain, injuries and recovery after surgery.",
  },
  {
    id: "p8", name: "Dr. Zainab Bello", title: "Neurologist", specialty: "neurology",
    facility: "Demo Neuro Clinic", city: "Kano", photo: "/images/providers/p8.jpg", verified: true,
    rating: 4.8, reviewCount: 39, yearsExperience: 12, feeKobo: 3500000, languages: ["English", "Hausa"],
    formats: ["video", "audio"],
    about: "Sample profile. Consultation and follow-up for headaches, migraines and nerve symptoms, with referral for tests.",
  },
];

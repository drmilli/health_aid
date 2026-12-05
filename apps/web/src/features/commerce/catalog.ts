/**
 * SYNTHETIC SAMPLE CATALOGUE for demo mode only.
 * Every facility, product, service, price and result here is made up so the screens can be explored.
 * Nothing here is a real listing, price, certification or medical result, and none of it ships to production:
 * every screen that uses it is wrapped in <PreviewGate>, which shows "coming soon" when demo mode is off.
 */

export type FacilityKind = "hospital" | "clinic" | "lab" | "imaging" | "pharmacy";

export interface Facility {
  id: string;
  name: string;
  kind: FacilityKind;
  area: string;
  city: string;
  /** Position on the schematic map, 0–100. Not real coordinates. */
  map: { x: number; y: number };
  hours: string;
  rating: number;
  reviewCount: number;
  services: string[];
  payments: string[];
  about: string;
  distanceKm: number;
}

export const facilityKindLabel: Record<FacilityKind, string> = {
  hospital: "Hospital",
  clinic: "Clinic",
  lab: "Laboratory",
  imaging: "Imaging centre",
  pharmacy: "Pharmacy",
};

const cards = ["Card", "Bank transfer", "Mobile money"];

export const facilities: Facility[] = [
  { id: "f1", name: "Demo General Hospital", kind: "hospital", area: "Ikeja", city: "Lagos", map: { x: 30, y: 28 }, hours: "Open 24 hours", rating: 4.6, reviewCount: 212, services: ["Emergency", "Surgery", "Maternity", "Adult general care"], payments: cards, about: "Sample listing. A multi-specialty hospital used to demonstrate facility profiles.", distanceKm: 3.2 },
  { id: "f2", name: "Demo Family Clinic", kind: "clinic", area: "Lekki", city: "Lagos", map: { x: 72, y: 62 }, hours: "Mon–Sat · 8:00 AM – 8:00 PM", rating: 4.8, reviewCount: 96, services: ["General care", "Children's health", "Vaccinations"], payments: cards, about: "Sample listing. A neighbourhood clinic for everyday care.", distanceKm: 6.8 },
  { id: "f3", name: "Demo Diagnostics Lab", kind: "lab", area: "Yaba", city: "Lagos", map: { x: 44, y: 48 }, hours: "Mon–Sat · 7:00 AM – 6:00 PM", rating: 4.7, reviewCount: 140, services: ["Blood tests", "Home sample collection", "Health packages"], payments: cards, about: "Sample listing. Laboratory offering at-centre and home sample collection.", distanceKm: 2.1 },
  { id: "f4", name: "Demo Imaging Centre", kind: "imaging", area: "Victoria Island", city: "Lagos", map: { x: 58, y: 70 }, hours: "Mon–Fri · 8:00 AM – 5:00 PM", rating: 4.5, reviewCount: 58, services: ["X-ray", "Ultrasound", "CT scan", "MRI scan"], payments: cards, about: "Sample listing. Imaging centre with digital report delivery.", distanceKm: 5.4 },
  { id: "f5", name: "Demo Care Pharmacy", kind: "pharmacy", area: "Surulere", city: "Lagos", map: { x: 36, y: 60 }, hours: "Daily · 8:00 AM – 10:00 PM", rating: 4.9, reviewCount: 175, services: ["Prescriptions", "Delivery", "Pickup"], payments: cards, about: "Sample listing. Licensed pharmacy partner with delivery and pickup.", distanceKm: 1.6 },
  { id: "f6", name: "Demo Eye & Dental Clinic", kind: "clinic", area: "Ikoyi", city: "Lagos", map: { x: 64, y: 40 }, hours: "Mon–Sat · 9:00 AM – 6:00 PM", rating: 4.6, reviewCount: 71, services: ["Dental cleaning", "Eye checks", "Referrals"], payments: cards, about: "Sample listing. Dental and eye care referrals from telehealth consults.", distanceKm: 4.3 },
];

export const facilityById = (id: string) => facilities.find((item) => item.id === id);

/* ---------------------------------------------------------------- products */

export type ProductCategory = "medicine" | "equipment" | "consumable" | "hygiene";

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  /** Price in kobo. */
  priceKobo: number;
  pack: string;
  seller: string;
  prescriptionOnly?: boolean;
  coldChain?: boolean;
  rentalPerMonthKobo?: number;
  installation?: boolean;
  warranty?: string;
  specs?: Record<string, string>;
  description: string;
  rating: number;
  reviewCount: number;
}

export const categoryLabel: Record<ProductCategory, string> = {
  medicine: "Medicines",
  equipment: "Equipment",
  consumable: "Consumables",
  hygiene: "Hygiene & wellness",
};

export const products: Product[] = [
  { id: "m1", name: "Paracetamol 500 mg tablets", category: "medicine", priceKobo: 80000, pack: "Pack of 24", seller: "Demo Care Pharmacy", description: "Sample listing. Over-the-counter pain and fever relief. Follow the pack leaflet or your pharmacist's advice.", rating: 4.8, reviewCount: 312 },
  { id: "m2", name: "Oral rehydration salts", category: "medicine", priceKobo: 50000, pack: "10 sachets", seller: "Demo Care Pharmacy", description: "Sample listing. Over-the-counter rehydration sachets.", rating: 4.7, reviewCount: 96 },
  { id: "m3", name: "Loratadine 10 mg tablets", category: "medicine", priceKobo: 150000, pack: "Pack of 10", seller: "Demo Care Pharmacy", description: "Sample listing. Over-the-counter antihistamine.", rating: 4.6, reviewCount: 64 },
  { id: "m4", name: "Amoxicillin 500 mg capsules", category: "medicine", priceKobo: 250000, pack: "Pack of 15", seller: "Demo Care Pharmacy", prescriptionOnly: true, description: "Sample listing. Prescription-only antibiotic. A pharmacist verifies your prescription before dispatch.", rating: 4.5, reviewCount: 41 },
  { id: "m5", name: "Amlodipine 5 mg tablets", category: "medicine", priceKobo: 300000, pack: "Pack of 28", seller: "Demo Care Pharmacy", prescriptionOnly: true, description: "Sample listing. Prescription-only. Refill reminders available for repeat prescriptions.", rating: 4.7, reviewCount: 38 },
  { id: "m6", name: "Insulin pen (sample)", category: "medicine", priceKobo: 1200000, pack: "1 pen", seller: "Demo Care Pharmacy", prescriptionOnly: true, coldChain: true, description: "Sample listing. Prescription-only and cold-chain: delivered in temperature-controlled packaging.", rating: 4.8, reviewCount: 22 },
  { id: "e1", name: "Digital blood pressure monitor", category: "equipment", priceKobo: 2500000, pack: "1 unit", seller: "Demo Medical Supplies", warranty: "1-year warranty", specs: { Cuff: "22–42 cm upper arm", Memory: "2 × 60 readings", Power: "4 × AA or USB" }, description: "Sample listing. Upper-arm monitor for home use, with usage guide.", rating: 4.7, reviewCount: 128 },
  { id: "e2", name: "Fingertip pulse oximeter", category: "equipment", priceKobo: 1200000, pack: "1 unit", seller: "Demo Medical Supplies", warranty: "6-month warranty", specs: { Display: "OLED", Power: "2 × AAA" }, description: "Sample listing. Spot-check oxygen saturation and pulse rate.", rating: 4.6, reviewCount: 84 },
  { id: "e3", name: "Glucometer starter kit", category: "equipment", priceKobo: 1800000, pack: "Meter + 10 strips", seller: "Demo Medical Supplies", warranty: "1-year warranty", specs: { Result: "About 5 seconds", Memory: "500 readings" }, description: "Sample listing. Blood glucose meter with lancets and strips.", rating: 4.5, reviewCount: 66 },
  { id: "e4", name: "Folding wheelchair", category: "equipment", priceKobo: 9500000, pack: "1 unit", seller: "Demo Medical Supplies", rentalPerMonthKobo: 1500000, installation: true, warranty: "1-year frame warranty", specs: { "Seat width": "46 cm", "Max load": "100 kg", Weight: "15 kg" }, description: "Sample listing. Available to buy or rent, with setup on delivery.", rating: 4.4, reviewCount: 19 },
  { id: "e5", name: "Compressor nebuliser", category: "equipment", priceKobo: 3500000, pack: "1 unit", seller: "Demo Medical Supplies", warranty: "1-year warranty", specs: { Power: "Mains", Noise: "Under 55 dB" }, description: "Sample listing. Home nebuliser with mask kit.", rating: 4.6, reviewCount: 31 },
  { id: "c1", name: "Glucose test strips", category: "consumable", priceKobo: 900000, pack: "Box of 50", seller: "Demo Medical Supplies", description: "Sample listing. Compatible with the starter kit meter.", rating: 4.7, reviewCount: 52 },
  { id: "c2", name: "Nitrile examination gloves", category: "consumable", priceKobo: 650000, pack: "Box of 100", seller: "Demo Medical Supplies", description: "Sample listing. Powder-free, medium.", rating: 4.5, reviewCount: 44 },
  { id: "h1", name: "Hand sanitiser 500 ml", category: "hygiene", priceKobo: 280000, pack: "1 bottle", seller: "Demo Care Pharmacy", description: "Sample listing. Alcohol-based hand rub.", rating: 4.6, reviewCount: 120 },
  { id: "h2", name: "Reusable sanitary pads", category: "hygiene", priceKobo: 450000, pack: "Pack of 4", seller: "Demo Care Pharmacy", description: "Sample listing. Washable cotton pads.", rating: 4.8, reviewCount: 73 },
  { id: "h3", name: "Daily multivitamin", category: "hygiene", priceKobo: 520000, pack: "30 tablets", seller: "Demo Care Pharmacy", description: "Sample listing. Wellness supplement.", rating: 4.4, reviewCount: 58 },
];

export const productById = (id: string) => products.find((item) => item.id === id);

/* ---------------------------------------------------------------- bookable services */

export type ServiceKind = "lab" | "package" | "imaging" | "preventive" | "nursing" | "physio" | "wellness";

export interface Service {
  id: string;
  name: string;
  kind: ServiceKind;
  facilityId: string;
  priceKobo: number;
  homeVisitFeeKobo?: number;
  /** Where it can be done. */
  modes: ("center" | "home" | "video")[];
  turnaround?: string;
  preparation: string[];
  includes?: string[];
  description: string;
  rating: number;
  reviewCount: number;
}

export const serviceKindLabel: Record<ServiceKind, string> = {
  lab: "Lab test",
  package: "Health package",
  imaging: "Imaging",
  preventive: "Preventive care",
  nursing: "Home nursing",
  physio: "Physiotherapy",
  wellness: "Beauty & wellness",
};

const labPrep = ["The lab confirms any preparation, such as fasting, when you book.", "Bring a valid ID and your booking reference."];

export const services: Service[] = [
  { id: "s1", name: "Full blood count", kind: "lab", facilityId: "f3", priceKobo: 800000, homeVisitFeeKobo: 300000, modes: ["center", "home"], turnaround: "Results in 24 hours", preparation: labPrep, description: "Sample listing. A common blood test.", rating: 4.7, reviewCount: 88 },
  { id: "s2", name: "Malaria parasite test", kind: "lab", facilityId: "f3", priceKobo: 500000, homeVisitFeeKobo: 300000, modes: ["center", "home"], turnaround: "Results same day", preparation: labPrep, description: "Sample listing.", rating: 4.8, reviewCount: 132 },
  { id: "s3", name: "Lipid profile", kind: "lab", facilityId: "f3", priceKobo: 1200000, homeVisitFeeKobo: 300000, modes: ["center", "home"], turnaround: "Results in 24 hours", preparation: labPrep, description: "Sample listing.", rating: 4.6, reviewCount: 47 },
  { id: "s4", name: "Fasting blood glucose", kind: "lab", facilityId: "f3", priceKobo: 400000, homeVisitFeeKobo: 300000, modes: ["center", "home"], turnaround: "Results same day", preparation: ["This test usually needs fasting. The lab confirms exact instructions when you book.", "Bring a valid ID and your booking reference."], description: "Sample listing.", rating: 4.7, reviewCount: 61 },
  { id: "s5", name: "Basic wellness screen", kind: "package", facilityId: "f3", priceKobo: 3500000, homeVisitFeeKobo: 300000, modes: ["center", "home"], turnaround: "Results in 48 hours", preparation: labPrep, includes: ["Full blood count", "Fasting blood glucose", "Lipid profile", "Urinalysis"], description: "Sample package bundling common screening tests.", rating: 4.8, reviewCount: 54 },
  { id: "s6", name: "Women's health package", kind: "package", facilityId: "f3", priceKobo: 4500000, modes: ["center"], turnaround: "Results in 72 hours", preparation: labPrep, includes: ["Full blood count", "Thyroid panel", "Pelvic ultrasound"], description: "Sample package.", rating: 4.7, reviewCount: 29 },
  { id: "s7", name: "Chest X-ray", kind: "imaging", facilityId: "f4", priceKobo: 1500000, modes: ["center"], turnaround: "Report in 24 hours", preparation: ["Wear comfortable clothing without metal.", "Tell the radiographer if you may be pregnant."], description: "Sample listing. Report and image link delivered to your records.", rating: 4.5, reviewCount: 36 },
  { id: "s8", name: "Pelvic ultrasound", kind: "imaging", facilityId: "f4", priceKobo: 2000000, modes: ["center"], turnaround: "Report same day", preparation: ["The centre confirms any preparation when you book."], description: "Sample listing.", rating: 4.6, reviewCount: 25 },
  { id: "s9", name: "Brain MRI", kind: "imaging", facilityId: "f4", priceKobo: 18000000, modes: ["center"], turnaround: "Report in 48 hours", preparation: ["Remove all metal objects.", "Tell the centre about implants or devices before your visit."], description: "Sample listing. Usually needs a doctor's request.", rating: 4.4, reviewCount: 12 },
  { id: "s10", name: "Hepatitis B vaccination", kind: "preventive", facilityId: "f2", priceKobo: 1000000, modes: ["center"], preparation: ["Bring your vaccination card if you have one."], description: "Sample listing. Dose recorded in your vaccination records.", rating: 4.8, reviewCount: 40 },
  { id: "s11", name: "Dental cleaning", kind: "preventive", facilityId: "f6", priceKobo: 1500000, modes: ["center"], preparation: [], description: "Sample listing.", rating: 4.7, reviewCount: 33 },
  { id: "s12", name: "Eye check", kind: "preventive", facilityId: "f6", priceKobo: 800000, modes: ["center"], preparation: ["Bring your current glasses or lenses."], description: "Sample listing.", rating: 4.6, reviewCount: 27 },
  { id: "s13", name: "Home nursing visit", kind: "nursing", facilityId: "f2", priceKobo: 1500000, modes: ["home"], preparation: ["Share any care notes or medication list with the nurse."], description: "Sample listing. A nurse is dispatched to your address; visit notes are added to your records.", rating: 4.9, reviewCount: 18 },
  { id: "s14", name: "Wound dressing at home", kind: "nursing", facilityId: "f2", priceKobo: 1000000, modes: ["home"], preparation: [], description: "Sample listing.", rating: 4.8, reviewCount: 14 },
  { id: "s15", name: "Back care programme", kind: "physio", facilityId: "f1", priceKobo: 4000000, modes: ["video", "center"], includes: ["Assessment", "6 guided sessions", "Home exercise plan", "Progress notes"], preparation: ["Wear clothing you can move in."], description: "Sample programme with exercise plans and progress tracking.", rating: 4.7, reviewCount: 21 },
  { id: "s16", name: "Massage therapy", kind: "wellness", facilityId: "f2", priceKobo: 2000000, modes: ["center", "home"], preparation: [], description: "Sample listing. Beauty and wellness services are kept separate from clinical care.", rating: 4.6, reviewCount: 39 },
  { id: "s17", name: "Skin care facial", kind: "wellness", facilityId: "f2", priceKobo: 1800000, modes: ["center"], preparation: [], description: "Sample listing.", rating: 4.5, reviewCount: 22 },
];

export const serviceById = (id: string) => services.find((item) => item.id === id);
export const servicesOf = (...kinds: ServiceKind[]) => services.filter((item) => kinds.includes(item.kind));

/* ---------------------------------------------------------------- learn */

export interface Article {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  body: string[];
}

/** Product-help articles only. Clinical education content needs clinician review before it is added. */
export const articles: Article[] = [
  { slug: "prepare-for-telehealth", title: "Getting ready for a video consultation", summary: "A quiet spot, a charged phone and your questions written down.", minutes: 3, body: ["Find a quiet, private place with good light.", "Charge your phone or laptop and check your internet connection. If video struggles, you can switch to audio.", "Write down your questions and any medicines you take so you don't forget them.", "Health Aid is not an emergency service. If you need urgent help, contact local emergency services."] },
  { slug: "home-sample-collection", title: "What to expect from home sample collection", summary: "How booking, collection and results delivery work.", minutes: 2, body: ["Pick a test, a time slot and your address.", "The lab confirms any preparation, such as fasting, before the visit.", "Your results arrive securely in Records, and you can choose to share them with a doctor."] },
  { slug: "your-records", title: "Keeping your health records in one place", summary: "Visits, prescriptions, results and vaccinations, shared only when you choose.", minutes: 2, body: ["Records collects your visit summaries, prescriptions, results and vaccinations.", "You decide who sees them. Sharing is time-limited and you can revoke it at any time."] },
  { slug: "verified-providers", title: "What the verified badge means", summary: "Why every listing on Health Aid carries a verification badge.", minutes: 2, body: ["Providers and partners are listed only after Health Aid checks their licences and documents.", "Verification is repeated periodically. If something looks wrong, contact support."] },
];
export const articleBySlug = (slug: string) => articles.find((item) => item.slug === slug);

export type ConsultFormat = "video" | "audio" | "chat" | "in_person";

/**
 * Provider as the patient app displays it. The live directory (`PublicProvider`) does not yet
 * return photos, ratings, fees, facilities or availability, so those are nullable and the UI
 * hides them when absent.
 */
export interface Provider {
  id: string;
  name: string;
  title: string | null;
  /** Specialty from the directory API (catalogue slug when it maps to one). */
  specialty: string;
  specialtyLabel: string;
  facility: string | null;
  city: string | null;
  photo: string | null;
  verified: boolean;
  rating: number | null;
  reviewCount: number | null;
  yearsExperience: number | null;
  /** Consultation fee in kobo (integer minor units). */
  feeKobo: number | null;
  languages: string[];
  formats: ConsultFormat[];
  about: string;
  source: "directory";
  /** Live providers: the bookable service used for fee, formats and slots. */
  serviceId?: string | null;
}

export interface DaySlots {
  /** Local calendar date in Africa/Lagos, YYYY-MM-DD. */
  date: string;
  /** `slotId` is set for live slots; booking reserves that exact slot. */
  times: { time: string; available: boolean; slotId?: string }[];
}

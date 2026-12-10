import { catalogueApi, isApiError, telehealthApi, type ConsultationMode, type ConsultationRecord, type IntakeForm, type ServiceListing } from "@health-aid/types";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

export const telehealth = telehealthApi(apiClient);
const catalogue = catalogueApi(apiClient);

/** Visits open 30 minutes before a booked start time (the API's rule). */
export const OPENS_BEFORE_MS = 30 * 60_000;

export const live = (state: ConsultationRecord["state"]) => state === "queued" || state === "waiting" || state === "active";

/** The patient's visit for this booking (or, without a booking, their live on-demand visit for this service). */
export async function findVisit(target: { bookingId?: string; serviceId?: string }): Promise<ConsultationRecord | null> {
  for (let offset = 0; offset < 500; offset += 50) {
    const page = await telehealth.mine(offset);
    const found = page.items.find((visit) =>
      target.bookingId ? visit.bookingId === target.bookingId : !visit.bookingId && visit.serviceId === target.serviceId && live(visit.state),
    );
    if (found) return found;
    if (page.items.length < page.limit) return null;
  }
  return null;
}

export async function service(serviceId: string): Promise<ServiceListing> {
  return catalogue.service(serviceId);
}

/** Free online services patients can join without booking. */
export async function freeOnlineServices(): Promise<ServiceListing[]> {
  const page = await catalogue.search({ mode: "telehealth", maxPriceMinor: 0, available: undefined, offset: 0 });
  return page.items.filter((item) => item.price_minor === 0);
}

/** The health form for this service: the one its specialty pins, otherwise the newest version. */
export async function intakeForm(listing: ServiceListing): Promise<IntakeForm | null> {
  const { items } = await telehealth.forms(listing.id);
  return items.find((form) => form.id === listing.specialty_intake_form_id) ?? (listing.specialty_intake_form_id ? null : items[0] ?? null);
}

export const modeLabel: Record<ConsultationMode, string> = { video: "Video", audio: "Audio only", chat: "Chat" };

/** Online formats this service allows (in-person visits don't use the visit room). */
export function onlineModes(listing: ServiceListing): ConsultationMode[] {
  const allowed = listing.allowed_modes?.filter((mode): mode is ConsultationMode => mode !== "in_person");
  return allowed?.length ? allowed : ["video", "audio", "chat"];
}

export const visitState: Record<ConsultationRecord["state"], { title: string; detail: string }> = {
  queued: { title: "You're in the queue", detail: "Your clinician will accept your visit shortly, then you can chat. Keep this page open." },
  waiting: { title: "Your clinician is getting ready", detail: "They've accepted your visit and will start it in a moment." },
  active: { title: "Your visit has started", detail: "" },
  completed: { title: "Your visit has ended", detail: "Your clinician's summary and any prescriptions will appear in your health records once they've reviewed them." },
  cancelled: { title: "This visit was cancelled", detail: "If you still need care, you can book another visit." },
};

export function visitErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === "CONFLICT") return "This visit can't be started right now. It may be outside its time, already started, or you may have another visit in progress.";
    if (error.code === "SERVICE_UNAVAILABLE") return "Online visits aren't available right now. Please try again shortly.";
    if (error.code === "INVALID_REQUEST") return "Please answer all the required questions and agree to the consent.";
  }
  return apiErrorMessage(error);
}

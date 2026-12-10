import { isApiError, pharmacyApi, recordFilesApi, type PharmacyOrder, type PharmacyProduct } from "@health-aid/types";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

export const pharmacy = pharmacyApi(apiClient);
const records = recordFilesApi(apiClient);
const PAGE = 50;

/** Every product currently listed by verified pharmacies. */
export async function allProducts(): Promise<PharmacyProduct[]> {
  const all: PharmacyProduct[] = [];
  for (let offset = 0; offset < 2000; offset += PAGE) {
    const page = await pharmacy.catalogue(offset);
    all.push(...page.items);
    if (page.items.length < page.limit) break;
  }
  return all;
}

export async function allOrders(): Promise<PharmacyOrder[]> {
  const all: PharmacyOrder[] = [];
  for (let offset = 0; offset < 1000; offset += PAGE) {
    const page = await pharmacy.list(offset);
    all.push(...page.items);
    if (page.items.length < page.limit) break;
  }
  return all;
}

export interface PrescriptionChoice {
  consultationId: string;
  artifactId: string;
  reviewedAt: string | null;
  prescriber: string | null;
  items: { code: string; name: string; strength: string; quantity: number }[];
}

/** Reviewed prescriptions from the patient's own records, newest visit first. */
export async function myPrescriptions(): Promise<PrescriptionChoice[]> {
  const visits = (await records.timeline(0)).items;
  const choices: PrescriptionChoice[] = [];
  for (const visit of visits) {
    const { artifacts } = await records.consultation(visit.id, 0);
    for (const artifact of artifacts.items) {
      if (artifact.kind !== "prescription") continue;
      const content = artifact.content as { items?: Array<Record<string, unknown>>; issuer?: { display_name?: string } };
      choices.push({
        consultationId: visit.id,
        artifactId: artifact.id,
        reviewedAt: artifact.reviewed_at,
        prescriber: content.issuer?.display_name ?? visit.providerName ?? null,
        items: (content.items ?? []).map((item) => ({
          code: String(item.code ?? ""),
          name: String(item.name ?? item.code ?? ""),
          strength: String(item.strength ?? ""),
          quantity: Number(item.quantity ?? 0),
        })),
      });
    }
  }
  return choices;
}

/** True when the prescription covers every prescription-only line, in at least the quantity ordered. */
export function covers(choice: PrescriptionChoice, lines: { sku: string; quantity: number }[]): boolean {
  return lines.every((line) => choice.items.some((item) => item.code === line.sku && item.quantity >= line.quantity));
}

export const orderState: Record<PharmacyOrder["state"], { label: string; detail: string; tone: "brand" | "warning" | "success" | "muted" | "danger" }> = {
  submitted: { label: "Being checked", detail: "A pharmacist is checking your order. You'll be notified when you can pay.", tone: "warning" },
  verified: { label: "Ready to pay", detail: "A pharmacist has approved your order. Pay within 24 hours to keep it.", tone: "brand" },
  rejected: { label: "Not approved", detail: "The pharmacist couldn't approve this order. You haven't been charged.", tone: "danger" },
  cancelled: { label: "Cancelled", detail: "This order was cancelled. You haven't been charged.", tone: "muted" },
  ready: { label: "Being prepared", detail: "Paid. The pharmacy is preparing your order.", tone: "brand" },
  dispatched: { label: "On the way", detail: "Your order is out for delivery.", tone: "brand" },
  completed: { label: "Completed", detail: "Collected or delivered.", tone: "success" },
};

const paidAwaitingPharmacy = { label: "Paid", detail: "Paid. The pharmacy will start preparing your order soon.", tone: "success" } as const;

/** What to tell the patient: an approved order stays "verified" after payment until the pharmacy starts preparing it. */
export function displayState(order: PharmacyOrder) {
  return order.state === "verified" && order.paid_at ? paidAwaitingPharmacy : orderState[order.state];
}

/** Orders can be paid only after pharmacist approval and within 24 hours of placing them. */
export function canPay(order: PharmacyOrder): boolean {
  return order.state === "verified" && !order.paid_at && new Date(order.created_at).getTime() > Date.now() - 86_400_000;
}

export function canCancel(order: PharmacyOrder): boolean {
  return (order.state === "submitted" || order.state === "verified") && !order.paid_at;
}

export function pharmacyErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === "FORBIDDEN") return "A medicine in your basket needs a prescription that covers it. Choose one from your records.";
    if (error.code === "CONFLICT") return "Something changed: an item may be out of stock, or this order can no longer be changed. Refresh and try again.";
  }
  return apiErrorMessage(error);
}

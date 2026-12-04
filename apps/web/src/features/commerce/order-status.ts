import type { Tone } from "@/components/app/kit";
import type { OrderStatus } from "./store-provider";

export const orderStatus: Record<OrderStatus, { label: string; tone: Tone }> = {
  awaiting_prescription: { label: "Needs prescription", tone: "warning" },
  pharmacist_review: { label: "Pharmacist review", tone: "warning" },
  processing: { label: "Processing", tone: "brand" },
  out_for_delivery: { label: "Out for delivery", tone: "violet" },
  delivered: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "muted" },
};

export const orderSteps: { status: OrderStatus; label: string; detail: string }[] = [
  { status: "pharmacist_review", label: "Pharmacist check", detail: "Prescription and safety review" },
  { status: "processing", label: "Packed", detail: "Seller prepares your order" },
  { status: "out_for_delivery", label: "On the way", detail: "Rider is heading to you" },
  { status: "delivered", label: "Delivered", detail: "Enjoy, and leave a review" },
];

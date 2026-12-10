import type { DirectoryStatus } from "@health-aid/types";
import { apiErrorMessage } from "@/lib/api-errors";

export const statusLabel: Record<DirectoryStatus, string> = {
  draft: "Not sent for review",
  pending: "Waiting for review",
  verified: "Verified",
  rejected: "Rejected",
  suspended: "Suspended",
};

export const statusTone: Record<string, string> = {
  draft: "bg-surface-muted text-text-muted",
  pending: "bg-warning-50 text-warning-700",
  verified: "bg-success-50 text-success-700",
  active: "bg-success-50 text-success-700",
  rejected: "bg-danger-50 text-danger-600",
  suspended: "bg-danger-50 text-danger-600",
};

export const categoryLabel: Record<string, string> = {
  hospital: "Hospital",
  clinic: "Clinic",
  laboratory: "Lab",
  imaging: "Scans and imaging",
  pharmacy: "Pharmacy",
  equipment_vendor: "Equipment shop",
  logistics: "Delivery",
};

export const roleLabel: Record<string, string> = {
  admin: "Administrator",
  provider: "Clinician",
  facility_admin: "Partner manager",
  vendor: "Vendor",
  patient: "Patient",
  caregiver: "Caregiver",
};

/** Error wording for admin screens. */
export const adminError = (error: unknown) =>
  apiErrorMessage(error, {
    CONFLICT: "This record changed in the meantime. It has been reloaded; please check and try again.",
    FORBIDDEN: "You can't do this here. For example, you can't review your own profile or organisation, or change another administrator's account.",
    NOT_FOUND: "We couldn't find that record.",
  });

export const caseHint = "Your internal reference for the checks behind this decision, such as a ticket number. Don't paste documents, links or personal details.";

/** YYYY-MM-DD, `days` from today. */
export const dateFromToday = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

export const field = "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
export const fieldLabel = "mb-1 block text-xs font-medium text-text-muted";
export const chip = "inline-flex rounded-full px-2.5 py-1 text-xs font-medium";
export const panel = "rounded-2xl bg-surface p-5 ring-1 ring-border";

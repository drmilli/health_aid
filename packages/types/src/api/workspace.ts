import type { ApiClient } from "./client";

const enc = encodeURIComponent;

export interface ProviderPatient { patientId: string; name: string | null; visits: number; lastVisit: string | null; nextVisit: string | null }
export interface MedicationLine { code: string; dose: string; route: string; frequency: string; duration: string; quantity: number }
export interface ProviderArtifact {
  id: string;
  status: "draft" | "reviewed";
  content: { items?: MedicationLine[]; instructions?: string; targetOrganizationId?: string; reason?: string };
  createdAt: string;
  reviewedAt: string | null;
  patientId: string;
  patientName: string | null;
  targetName: string | null;
}
export interface ProviderEarning {
  id: string;
  amountMinor: number;
  paidAt: string;
  service: string;
  visitAt: string;
  payoutStatus: "held" | "approved" | "paid" | "blocked" | null;
  netMinor: number | null;
  commissionMinor: number | null;
  availableAt: string | null;
}
export interface ProviderReview { id: string; rating: number; body: string; month: string; service: string }
export interface ProviderOffering { id: string; name: string; description: string; mode: "in_person" | "telehealth"; category: "clinical" | "wellness"; priceMinor: number; active: boolean; openSlots: number }

export interface PartnerOrganization { id: string; name: string; category: string | null; status: string | null; city: string | null; roles: string[] }
export interface PartnerSummary {
  profile: {
    id: string; name: string; category: string | null; status: string | null; description: string | null; address: string | null; city: string | null; state: string | null;
    contactEmail: string | null; contactPhone: string | null; registrationNumber: string | null;
  };
  counts: { pharmacyOrdersOpen: number; equipmentOrdersOpen: number; testsOpen: number; upcomingBookings: number; pharmacyProducts: number; equipmentProducts: number; services: number };
  payouts: { pendingMinor: number; paidMinor: number };
}
export interface PartnerMedicine { id: string; sku: string; name: string; strength: string; prescriptionRequired: boolean; restricted: boolean; coldChain: boolean; priceMinor: number; stock: number; active: boolean; version: number }
export interface PartnerEquipment {
  id: string; sku: string; name: string; category: string | null; specifications: Record<string, unknown>; certificationReference: string; warrantyMonths: number;
  usageGuide: string; returnsPolicy: string; priceMinor: number; rentalDailyMinor: number; depositMinor: number; stock: number; complianceApproved: boolean;
  installationAvailable: boolean; active: boolean; version: number;
}
export type MedicineInput = Omit<PartnerMedicine, "id" | "version"> & { version?: number };
export type EquipmentInput = Omit<PartnerEquipment, "id" | "version" | "complianceApproved" | "category"> & { category?: string; version?: number };
export interface PartnerBookings {
  services: { id: string; name: string; mode: string; category: string; priceMinor: number; active: boolean; clinician: string }[];
  bookings: { id: string; startsAt: string; endsAt: string; service: string; mode: string; clinician: string; patientFirstName: string | null }[];
}
export interface PartnerOrderRow { id: string; state: string; mode: string; total_minor: number; version: number; created_at: string; quantity?: number; rental_days?: number | null; product_name?: string }
export interface PartnerSettlement { id: string; gross_minor: number; commission_minor: number; net_minor: number; available_at: string; status: string; paid_at: string | null }
export interface FinancialPolicyRow { id: string; commissionBps: number; settlementDelayDays: number; evidenceReference: string; createdAt: string; createdBy: string | null }
export interface AdminOrderRow { kind: "pharmacy" | "equipment" | "tests"; id: string; state: string; totalMinor: number | null; createdAt: string; partner: string }
export interface AdminAnalytics { period: string; suppressionThreshold: number; totals: Record<string, number | null> }

type Page<T> = { items: T[]; offset: number; limit: number };

/** Portal-only reads and partner actions: the clinician, partner and admin workspaces. */
export function workspaceApi(c: ApiClient) {
  const org = (id: string) => enc(id);
  return {
    provider: {
      patients: () => c.request<{ items: ProviderPatient[] }>("/workspace/provider/patients"),
      artifacts: (kind: "prescription" | "referral") => c.request<{ items: ProviderArtifact[] }>(`/workspace/provider/artifacts?kind=${kind}`),
      earnings: () => c.request<{ items: ProviderEarning[]; totals: { grossMinor: number; paidOutMinor: number; pendingMinor: number } }>("/workspace/provider/earnings"),
      reviews: () => c.request<{ items: ProviderReview[]; average: number | null; count: number }>("/workspace/provider/reviews"),
      services: () => c.request<{ items: ProviderOffering[] }>("/workspace/provider/services"),
    },
    partner: {
      organizations: () => c.request<{ items: PartnerOrganization[] }>("/workspace/partner/organizations"),
      summary: (id: string) => c.request<PartnerSummary>(`/workspace/partner/${org(id)}/summary`),
      inventory: (id: string) => c.request<{ medicines: PartnerMedicine[]; equipment: PartnerEquipment[] }>(`/workspace/partner/${org(id)}/inventory`),
      bookings: (id: string) => c.request<PartnerBookings>(`/workspace/partner/${org(id)}/bookings`),
      saveMedicine: (id: string, body: MedicineInput, productId?: string) =>
        c.request<{ id: string }>(`/pharmacy/partners/${org(id)}/products${productId ? `/${enc(productId)}` : ""}`, { method: productId ? "PUT" : "POST", body }),
      saveEquipment: (id: string, body: EquipmentInput, productId?: string) =>
        c.request<{ id: string }>(`/equipment/partners/${org(id)}/products${productId ? `/${enc(productId)}` : ""}`, { method: productId ? "PUT" : "POST", body }),
      pharmacyOrders: (id: string, offset = 0) => c.request<Page<PartnerOrderRow>>(`/pharmacy/partners/${org(id)}/orders?offset=${offset}`),
      pharmacyReview: (id: string, orderId: string, body: { version: number; action: "verify" | "reject"; evidenceReference: string }) =>
        c.request<PartnerOrderRow>(`/pharmacy/partners/${org(id)}/orders/${enc(orderId)}/review`, {
          method: "POST",
          body: { ...body, allergyCheckCompleted: true, interactionCheckCompleted: true, prescriptionValidityChecked: true },
        }),
      pharmacyTransition: (id: string, orderId: string, body: { version: number; action: "cancel" | "ready" | "dispatch" | "complete"; evidenceReference: string }) =>
        c.request<PartnerOrderRow>(`/pharmacy/partners/${org(id)}/orders/${enc(orderId)}/transition`, { method: "POST", body }),
      equipmentOrders: (id: string, offset = 0) => c.request<Page<PartnerOrderRow>>(`/equipment/partners/${org(id)}/orders?offset=${offset}`),
      equipmentTransition: (
        id: string,
        orderId: string,
        body: { version: number; action: "cancel" | "dispatch" | "deliver" | "install" | "receive_return"; evidenceReference: string },
      ) => c.request<PartnerOrderRow>(`/equipment/partners/${org(id)}/orders/${enc(orderId)}/transition`, { method: "POST", body }),
      settlements: (id: string, offset = 0) => c.request<Page<PartnerSettlement>>(`/organizations/${org(id)}/settlements?offset=${offset}`),
    },
    admin: {
      policies: () => c.request<{ items: FinancialPolicyRow[]; totals: { grossMinor: number; commissionMinor: number; owedMinor: number } }>("/workspace/admin/policies"),
      orders: (kind?: "pharmacy" | "equipment" | "tests") =>
        c.request<{ items: AdminOrderRow[]; counts: { pharmacy: number; equipment: number; tests: number } }>(`/workspace/admin/orders${kind ? `?kind=${kind}` : ""}`),
      analytics: () => c.request<AdminAnalytics>("/scale/admin/analytics"),
      savePolicy: (body: { commissionBps: number; settlementDelayDays: number; evidenceReference: string }) =>
        c.request<{ id: string }>("/admin/finance/policies", { method: "POST", body }),
    },
  };
}

export interface FamilyLink {
  id: string;
  label: string;
  state: "invited" | "accepted" | "revoked";
  expires_at: string;
  version: number;
  direction: "shared_by_me" | "shared_with_me";
  other_first_name: string | null;
}
export interface FamilyAppointment { id: string; status: string; starts_at: string; ends_at: string }

/** Family sharing: a patient lets a relative or carer see their appointment times (never clinical details). */
export function familyApi(c: ApiClient) {
  return {
    list: () => c.request<Page<FamilyLink>>("/scale/family"),
    invite: (body: { caregiverEmail: string; label: string; expiresAt: string }) => c.request<FamilyLink>("/scale/family", { method: "POST", body }),
    accept: (id: string, version: number) => c.request<FamilyLink>(`/scale/family/${enc(id)}/accept`, { method: "POST", body: { version } }),
    revoke: (id: string, version: number) => c.request<FamilyLink>(`/scale/family/${enc(id)}/revoke`, { method: "POST", body: { version } }),
    appointments: (id: string) => c.request<Page<FamilyAppointment>>(`/scale/family/${enc(id)}/appointments`),
  };
}

import type { ApiClient } from "./client";
import type { HistoryPage } from "./users";
export type DirectoryStatus =
  "draft" | "pending" | "verified" | "rejected" | "suspended";
export type PartnerCategory =
  | "hospital"
  | "clinic"
  | "laboratory"
  | "imaging"
  | "pharmacy"
  | "equipment_vendor"
  | "logistics";
export type MembershipRole = "facility_admin" | "provider" | "vendor";
export interface ProviderInput {
  displayName: string;
  biography: string;
  specialty: string;
  languages: string[];
  employmentType: "employed" | "independent";
  licenceNumber: string;
  licensingBody: string;
  jurisdiction: "NG";
  licenceExpiresOn: string;
}
export interface PartnerInput {
  name: string;
  category: PartnerCategory;
  description: string;
  address: string;
  city: string;
  state: string;
  countryCode: "NG";
  contactEmail: string;
  contactPhone: string;
  registrationNumber: string;
}
export interface DirectoryRevision {
  id: string;
  version: number;
  status: DirectoryStatus;
}
/** One row of the admin verification list; pending first. `detail` is the specialty or partner category. */
export interface DirectoryQueueItem extends DirectoryRevision {
  updated_at: string;
  name: string;
  detail: string;
  licence_expires_on: string | null;
  verification_expires_at: string | null;
}
export interface DirectoryReviewInput {
  version: number;
  decision: "verified" | "rejected" | "suspended";
  evidenceReference: string;
  evidenceChecked: true;
  verificationExpiresAt?: string;
}
export interface PublicProvider extends Pick<
  ProviderInput,
  "displayName" | "biography" | "specialty" | "languages" | "employmentType"
> {
  id: string;
  verified: true;
}
export interface PublicPartner extends Pick<
  PartnerInput,
  | "name"
  | "category"
  | "description"
  | "address"
  | "city"
  | "state"
  | "countryCode"
> {
  id: string;
  verified: true;
}
export interface DirectoryReview {
  id: string;
  decision: DirectoryReviewInput["decision"];
  reviewed_version: number;
  evidence_reference: string;
  created_at: string;
}
interface PrivateProfileBase {
  status: DirectoryStatus;
  version: number;
  verification_expires_at: string | null;
  created_at: string;
  updated_at: string;
  reviews: DirectoryReview[];
}
export interface PrivateProvider extends PrivateProfileBase {
  id: string;
  user_id: string;
  display_name: string;
  biography: string;
  specialty: string;
  languages: string[];
  employment_type: ProviderInput["employmentType"];
  licence_number: string;
  licensing_body: string;
  jurisdiction: "NG";
  licence_expires_on: string;
}
export interface PrivatePartner extends PrivateProfileBase {
  organization_id: string;
  name: string;
  category: PartnerCategory;
  description: string;
  address: string;
  city: string;
  state: string;
  country_code: "NG";
  contact_email: string;
  contact_phone: string;
  registration_number: string;
}
export function directoryApi(client: ApiClient) {
  const id = encodeURIComponent;
  return {
    providers: (offset = 0) =>
      client.request<HistoryPage<PublicProvider>>(
        `/directory/providers?offset=${offset}`,
        { auth: false },
      ),
    provider: (value: string) =>
      client.request<PublicProvider>(`/directory/providers/${id(value)}`, {
        auth: false,
      }),
    partners: (offset = 0) =>
      client.request<HistoryPage<PublicPartner>>(
        `/directory/partners?offset=${offset}`,
        { auth: false },
      ),
    partner: (value: string) =>
      client.request<PublicPartner>(`/directory/partners/${id(value)}`, {
        auth: false,
      }),
    createProvider: (body: ProviderInput & { userId: string }) =>
      client.request<DirectoryRevision>("/directory/admin/providers", {
        method: "POST",
        body,
      }),
    createPartner: (body: PartnerInput) =>
      client.request<DirectoryRevision>("/directory/admin/partners", {
        method: "POST",
        body,
      }),
    adminProvider: (value: string) =>
      client.request<PrivateProvider>(
        `/directory/admin/providers/${id(value)}`,
      ),
    adminPartner: (value: string) =>
      client.request<PrivatePartner>(`/directory/admin/partners/${id(value)}`),
    queue: (kind: "providers" | "partners", offset = 0) =>
      client.request<HistoryPage<DirectoryQueueItem>>(
        `/directory/admin/${kind}?offset=${offset}`,
      ),
    updateProvider: (
      value: string,
      body: ProviderInput & { version: number },
    ) =>
      client.request<DirectoryRevision>(
        `/directory/admin/providers/${id(value)}`,
        { method: "PUT", body },
      ),
    updatePartner: (value: string, body: PartnerInput & { version: number }) =>
      client.request<DirectoryRevision>(
        `/directory/admin/partners/${id(value)}`,
        { method: "PUT", body },
      ),
    submit: (kind: "providers" | "partners", value: string, version: number) =>
      client.request<DirectoryRevision>(
        `/directory/admin/${kind}/${id(value)}/submit`,
        { method: "POST", body: { version } },
      ),
    review: (
      kind: "providers" | "partners",
      value: string,
      body: DirectoryReviewInput,
    ) =>
      client.request<DirectoryRevision>(
        `/directory/admin/${kind}/${id(value)}/review`,
        { method: "POST", body },
      ),
    ownProvider: () =>
      client.request<PrivateProvider>("/directory/provider/me/profile"),
    updateOwnProvider: (body: ProviderInput & { version: number }) =>
      client.request<DirectoryRevision>("/directory/provider/me/profile", {
        method: "PUT",
        body,
      }),
    submitOwnProvider: (version: number) =>
      client.request<DirectoryRevision>("/directory/provider/me/submit", {
        method: "POST",
        body: { version },
      }),
    organization: (value: string) =>
      client.request<PrivatePartner>(
        `/directory/organizations/${id(value)}/profile`,
      ),
    updateOrganization: (
      value: string,
      body: PartnerInput & { version: number },
    ) =>
      client.request<DirectoryRevision>(
        `/directory/organizations/${id(value)}/profile`,
        { method: "PUT", body },
      ),
    submitOrganization: (value: string, version: number) =>
      client.request<DirectoryRevision>(
        `/directory/organizations/${id(value)}/submit`,
        { method: "POST", body: { version } },
      ),
    members: (value: string, offset = 0) =>
      client.request<{
        items: {
          userId: string;
          status: "active" | "revoked";
          roles: MembershipRole[];
        }[];
        offset: number;
        limit: number;
      }>(
        `/directory/admin/organizations/${id(value)}/members?offset=${offset}`,
      ),
    setMember: (organizationId: string, userId: string, role: MembershipRole) =>
      client.request<void>(
        `/directory/admin/organizations/${id(organizationId)}/members/${id(userId)}`,
        { method: "PUT", body: { role } },
      ),
    revokeMember: (organizationId: string, userId: string) =>
      client.request<void>(
        `/directory/admin/organizations/${id(organizationId)}/members/${id(userId)}`,
        { method: "DELETE" },
      ),
  };
}

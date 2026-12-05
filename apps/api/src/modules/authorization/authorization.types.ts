export const roles = [
  "patient",
  "caregiver",
  "provider",
  "facility_admin",
  "vendor",
  "admin",
] as const;
export type Role = (typeof roles)[number];
export const permissions = [
  "access:read:self",
  "consultation:access",
  "booking:manage:self",
  "provider:manage:self",
  "profile:read:self",
  "profile:write:self",
  "profile:onboard:self",
  "session:logout:self",
  "organization:read",
  "organization:manage",
  "organization:services:manage",
  "organization:bookings:manage",
  "organization:inventory:manage",
  "clinical:read:own",
  "clinical:read:treating",
  "clinical:write:treating",
  "admin:verification:manage",
  "admin:users:manage",
  "admin:disputes:manage",
  "admin:finance:manage",
  "admin:operations:manage",
] as const;
export type Permission = (typeof permissions)[number];
export type OrganizationRole = "facility_admin" | "provider" | "vendor";
export interface AuthorizationPolicy {
  /** Every listed permission is required. Never accept this policy from client input. */
  permissions: Permission[];
  /** Allowed roles use OR within this policy; separate class/method policies use AND. */
  roles?: Role[];
  organizationParam?: string;
  ownerParam?: string;
  requireOnboarding?: boolean;
}
export interface OrganizationMembership {
  organizationId: string;
  roles: OrganizationRole[];
}
export interface PatientResource {
  id: string;
  patientUserId: string;
  sensitive: boolean;
  kind:
    | "records"
    | "attachments"
    | "exports"
    | "chat"
    | "summaries"
    | "notifications";
}
/** Evidence must be loaded by the owning domain from trusted storage at access time. */
export interface TreatingAccessEvidence {
  providerUserId: string;
  patientUserId: string;
  resourceId: string;
  resourceKind: PatientResource["kind"];
  action: "read" | "write";
  providerVerified: boolean;
  licenceValidUntil: number;
  activeRelationship: boolean;
  consentGranted: boolean;
  consentRevoked: boolean;
  consentExpiresAt: number;
}

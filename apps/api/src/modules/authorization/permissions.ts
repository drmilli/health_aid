import type { OrganizationRole, Permission, Role } from "./authorization.types";
export const staffRoles: readonly Role[] = [
  "provider",
  "facility_admin",
  "vendor",
  "admin",
];
const self: Permission[] = ["access:read:self", "session:logout:self"];
export const rolePermissions: Readonly<Record<Role, readonly Permission[]>> = {
  patient: [
    ...self,
    "consultation:access",
    "booking:manage:self",
    "profile:read:self",
    "profile:write:self",
    "profile:onboard:self",
    "clinical:read:own",
  ],
  caregiver: [...self, "profile:read:self", "profile:onboard:self"],
  provider: [
    ...self,
    "consultation:access",
    "provider:manage:self",
    "organization:read",
    "clinical:read:treating",
    "clinical:write:treating",
  ],
  facility_admin: [
    ...self,
    "organization:read",
    "organization:manage",
    "organization:services:manage",
    "organization:bookings:manage",
  ],
  vendor: [...self, "organization:read", "organization:inventory:manage"],
  admin: [
    ...self,
    "admin:verification:manage",
    "admin:users:manage",
    "admin:disputes:manage",
    "admin:finance:manage",
    "admin:operations:manage",
  ],
};
export const organizationPermissions: Readonly<
  Record<OrganizationRole, readonly Permission[]>
> = {
  facility_admin: [
    "organization:read",
    "organization:manage",
    "organization:services:manage",
    "organization:bookings:manage",
  ],
  provider: ["organization:read"],
  vendor: ["organization:read", "organization:inventory:manage"],
};
export function effectivePermissions(roles: readonly Role[]): Permission[] {
  return [...new Set(roles.flatMap((role) => rolePermissions[role] ?? []))];
}

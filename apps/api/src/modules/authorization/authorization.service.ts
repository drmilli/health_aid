import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Identity } from "../auth/auth.types";
import { UsersService } from "../users";
import { AuthorizationRepository } from "./authorization.repository";
import {
  effectivePermissions,
  organizationPermissions,
  staffRoles,
} from "./permissions";
import type {
  AuthorizationPolicy,
  PatientResource,
  TreatingAccessEvidence,
} from "./authorization.types";
import { roles as knownRoles } from "./authorization.types";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
@Injectable()
export class AuthorizationService {
  constructor(
    private readonly repository: AuthorizationRepository,
    private readonly users: UsersService,
  ) {}
  private assertIdentity(identity: Identity): void {
    if (
      !identity.roles?.length ||
      identity.roles.some((role) => !knownRoles.includes(role))
    )
      throw new ForbiddenException();
    if (
      identity.roles.some((role) => staffRoles.includes(role)) &&
      identity.mfaVerified !== true
    )
      throw new ForbiddenException();
  }
  permissions(identity: Identity) {
    this.assertIdentity(identity);
    return effectivePermissions(identity.roles);
  }
  async assertPolicy(
    identity: Identity,
    policy: AuthorizationPolicy,
    params: Record<string, string | undefined>,
  ): Promise<void> {
    const permissions = this.permissions(identity);
    if (
      !policy.permissions.length ||
      !policy.permissions.every((permission) =>
        permissions.includes(permission),
      )
    )
      throw new ForbiddenException();
    if (
      policy.roles &&
      !policy.roles.some((role) => identity.roles.includes(role))
    )
      throw new ForbiddenException();
    if (policy.ownerParam && params[policy.ownerParam] !== identity.userId)
      throw new ForbiddenException();
    const organizationPermissionsRequired = policy.permissions.filter(
      (permission) => permission.startsWith("organization:"),
    );
    if (organizationPermissionsRequired.length && !policy.organizationParam)
      throw new ForbiddenException();
    if (policy.organizationParam) {
      const organizationId = params[policy.organizationParam];
      if (!organizationId || !uuid.test(organizationId))
        throw new ForbiddenException();
      const membership = await this.repository.membership(
        identity.userId,
        organizationId,
      );
      if (!membership) throw new ForbiddenException();
      // Both a global role and an active scoped role are necessary. No global admin bypass.
      const scoped = membership.roles
        .filter((role) => identity.roles.includes(role))
        .flatMap((role) => organizationPermissions[role] ?? []);
      if (
        !organizationPermissionsRequired.every((permission) =>
          scoped.includes(permission),
        )
      )
        throw new ForbiddenException();
    }
    if (
      policy.requireOnboarding &&
      !(await this.users.hasCurrentOnboarding(identity.userId))
    )
      throw new ForbiddenException();
  }
  /** Must be called on the server-loaded resource, never a descriptor from request data. */
  assertPatientResource(
    identity: Identity,
    resource: PatientResource,
    action: "read" | "write",
    evidence?: TreatingAccessEvidence,
    now = Date.now(),
  ): void {
    const permissions = this.permissions(identity);
    if (
      !uuid.test(resource.id) ||
      !uuid.test(resource.patientUserId) ||
      typeof resource.sensitive !== "boolean" ||
      ![
        "records",
        "attachments",
        "exports",
        "chat",
        "summaries",
        "notifications",
      ].includes(resource.kind) ||
      !["read", "write"].includes(action) ||
      !Number.isFinite(now)
    )
      throw new ForbiddenException();
    if (
      resource.patientUserId === identity.userId &&
      action === "read" &&
      permissions.includes("clinical:read:own")
    )
      return;
    // Patient identity alone never authorizes editing clinician-authored records.
    if (
      !permissions.includes(
        action === "read"
          ? "clinical:read:treating"
          : "clinical:write:treating",
      ) ||
      !evidence ||
      evidence.providerUserId !== identity.userId ||
      evidence.patientUserId !== resource.patientUserId ||
      evidence.resourceId !== resource.id ||
      evidence.resourceKind !== resource.kind ||
      evidence.action !== action ||
      evidence.providerVerified !== true ||
      !Number.isFinite(evidence.licenceValidUntil) ||
      evidence.licenceValidUntil <= now ||
      evidence.activeRelationship !== true ||
      evidence.consentGranted !== true ||
      evidence.consentRevoked !== false ||
      !Number.isFinite(evidence.consentExpiresAt) ||
      evidence.consentExpiresAt <= now
    )
      throw new ForbiddenException();
    // No caregiver, support, membership or arbitrary share-link override, including sensitive records.
  }
  async members(identity: Identity, organizationId: string, offset: number) {
    await this.assertPolicy(
      identity,
      { permissions: ["admin:verification:manage"] },
      {},
    );
    return this.repository.members(identity.userId, organizationId, offset);
  }
  async setMember(
    identity: Identity,
    organizationId: string,
    userId: string,
    role?: "facility_admin" | "provider" | "vendor",
  ) {
    await this.assertPolicy(
      identity,
      { permissions: ["admin:verification:manage"] },
      {},
    );
    return this.repository.setMember(
      identity.userId,
      organizationId,
      userId,
      role,
    );
  }
}

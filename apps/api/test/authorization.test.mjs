import "reflect-metadata";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { Reflector } from "@nestjs/core";
import { AuthorizationService } from "../dist/modules/authorization/authorization.service.js";
import { AuthorizationRepository } from "../dist/modules/authorization/authorization.repository.js";
import { UsersService } from "../dist/modules/users/users.service.js";
import { UsersRepository } from "../dist/modules/users/users.repository.js";
import { DefaultDenyGuard } from "../dist/common/guards/default-deny.guard.js";
import { Authorize } from "../dist/common/decorators/authorize.decorator.js";
import { Public } from "../dist/common/decorators/public.decorator.js";
import { roles } from "../dist/modules/authorization/authorization.types.js";

const patientId = randomUUID(),
  providerId = randomUUID(),
  resourceId = randomUUID();
const identity = (
  role,
  userId = role === "patient" ? patientId : providerId,
) => ({
  userId,
  sessionId: randomUUID(),
  email: "synthetic@example.test",
  roles: [role],
  mfaVerified: false,
});
const service = new AuthorizationService(
  { membership: async () => null },
  { hasCurrentOnboarding: async () => false },
);

test("role matrix denies unknown/empty roles and staff without MFA; no admin wildcard", () => {
  for (const role of roles) {
    const actor = identity(role);
    if (["patient", "caregiver"].includes(role))
      assert.ok(service.permissions(actor).includes("access:read:self"));
    else {
      assert.throws(() => service.permissions(actor));
      assert.ok(
        service
          .permissions({ ...actor, mfaVerified: true })
          .includes("access:read:self"),
      );
    }
  }
  assert.throws(() =>
    service.permissions({ ...identity("patient"), roles: ["root"] }),
  );
  assert.throws(() =>
    service.permissions({ ...identity("patient"), roles: [] }),
  );
  const admin = service.permissions({
    ...identity("admin"),
    mfaVerified: true,
  });
  assert.equal(admin.includes("clinical:read:treating"), false);
  assert.equal(admin.includes("clinical:read:own"), false);
  assert.equal(admin.includes("organization:manage"), false);
});

test("all clinical surfaces require own-patient read or exact consented verified treating-provider evidence", () => {
  const now = 1000;
  const provider = { ...identity("provider"), mfaVerified: true };
  for (const kind of [
    "records",
    "attachments",
    "exports",
    "chat",
    "summaries",
    "notifications",
  ]) {
    for (const sensitive of [true, false]) {
      const resource = {
        id: resourceId,
        patientUserId: patientId,
        kind,
        sensitive,
      };
      const evidence = {
        providerUserId: providerId,
        patientUserId: patientId,
        resourceId,
        resourceKind: kind,
        action: "read",
        providerVerified: true,
        licenceValidUntil: 2000,
        activeRelationship: true,
        consentGranted: true,
        consentRevoked: false,
        consentExpiresAt: 2000,
      };
      assert.doesNotThrow(() =>
        service.assertPatientResource(
          identity("patient"),
          resource,
          "read",
          undefined,
          now,
        ),
      );
      assert.throws(() =>
        service.assertPatientResource(
          identity("patient"),
          resource,
          "write",
          undefined,
          now,
        ),
      );
      assert.throws(() =>
        service.assertPatientResource(
          identity("patient", randomUUID()),
          resource,
          "read",
          undefined,
          now,
        ),
      );
      assert.doesNotThrow(() =>
        service.assertPatientResource(
          provider,
          resource,
          "read",
          evidence,
          now,
        ),
      );
      assert.throws(() =>
        service.assertPatientResource(
          provider,
          resource,
          "write",
          evidence,
          now,
        ),
      );
      assert.doesNotThrow(() =>
        service.assertPatientResource(
          provider,
          resource,
          "write",
          { ...evidence, action: "write" },
          now,
        ),
      );
      for (const role of ["caregiver", "facility_admin", "vendor", "admin"])
        assert.throws(() =>
          service.assertPatientResource(
            { ...identity(role), mfaVerified: true },
            resource,
            "read",
            evidence,
            now,
          ),
        );
      for (const patch of [
        { providerUserId: randomUUID() },
        { patientUserId: randomUUID() },
        { resourceId: randomUUID() },
        { resourceKind: "wrong" },
        { providerVerified: false },
        { licenceValidUntil: now },
        { licenceValidUntil: NaN },
        { activeRelationship: false },
        { consentGranted: false },
        { consentRevoked: true },
        { consentExpiresAt: now },
        { consentExpiresAt: NaN },
      ])
        assert.throws(() =>
          service.assertPatientResource(
            provider,
            resource,
            "read",
            { ...evidence, ...patch },
            now,
          ),
        );
      assert.throws(() =>
        service.assertPatientResource(
          provider,
          resource,
          "read",
          undefined,
          now,
        ),
      );
      assert.throws(() =>
        service.assertPatientResource(
          { ...provider, mfaVerified: false },
          resource,
          "read",
          evidence,
          now,
        ),
      );
    }
  }
});

test("live database membership/consent changes immediately alter authorization", async () => {
  const db = new PGlite();
  try {
    for (const file of [
      "0001_identity.sql",
      "0002_email_auth.sql",
      "0003_authorization.sql",
    ])
      await db.exec(
        await readFile(
          new URL(`../src/database/migrations/${file}`, import.meta.url),
          "utf8",
        ),
      );
    const query = (sql, params) => db.query(sql, params);
    const database = {
      pool: { query, connect: async () => ({ query, release() {} }) },
    };
    const users = new UsersService(new UsersRepository(database), {
      DATA_PROCESSING_CONSENT_VERSION: "v1",
    });
    const access = new AuthorizationService(
      new AuthorizationRepository(database),
      users,
    );
    await db.query(
      "INSERT INTO users(id,email,status) VALUES($1,'patient@example.test','active'),($2,'provider@example.test','active')",
      [patientId, providerId],
    );
    const org1 = randomUUID(),
      org2 = randomUUID();
    await db.query(
      "INSERT INTO organizations(id,name) VALUES($1,'One'),($2,'Two')",
      [org1, org2],
    );
    await db.query(
      "INSERT INTO organization_memberships(organization_id,user_id) VALUES($1,$2)",
      [org1, providerId],
    );
    const provider = { ...identity("provider"), mfaVerified: true };
    const policy = {
      permissions: ["organization:read"],
      organizationParam: "organizationId",
    };
    await assert.rejects(
      access.assertPolicy(provider, policy, { organizationId: org1 }),
    );
    await db.query(
      "INSERT INTO organization_membership_roles(organization_id,user_id,role) VALUES($1,$2,'provider')",
      [org1, providerId],
    );
    await access.assertPolicy(provider, policy, { organizationId: org1 });
    await assert.rejects(
      access.assertPolicy(provider, policy, { organizationId: org2 }),
    );
    await assert.rejects(
      access.assertPolicy(provider, policy, { organizationId: "not-a-uuid" }),
    );
    await assert.rejects(
      access.assertPolicy(provider, { permissions: ["organization:read"] }, {}),
    );
    await db.query(
      "UPDATE organization_memberships SET status='revoked' WHERE organization_id=$1",
      [org1],
    );
    await assert.rejects(
      access.assertPolicy(provider, policy, { organizationId: org1 }),
    );
    const patient = identity("patient");
    const care = {
      permissions: ["clinical:read:own"],
      requireOnboarding: true,
    };
    await assert.rejects(access.assertPolicy(patient, care, {}));
    await db.query(
      "INSERT INTO user_profiles(user_id,first_name,last_name,contact_phone) VALUES($1,'Test','Patient','+2348012345678')",
      [patientId],
    );
    await assert.rejects(access.assertPolicy(patient, care, {}));
    await db.query(
      "INSERT INTO consents(patient_user_id,type,version) VALUES($1,'data_processing','v1')",
      [patientId],
    );
    await access.assertPolicy(patient, care, {});
    await db.query(
      "UPDATE consents SET revoked_at=now() WHERE patient_user_id=$1",
      [patientId],
    );
    await assert.rejects(access.assertPolicy(patient, care, {}));
    await db.query(
      "UPDATE consents SET revoked_at=NULL,expires_at=granted_at+interval '1 millisecond' WHERE patient_user_id=$1",
      [patientId],
    );
    await assert.rejects(access.assertPolicy(patient, care, {}));
    await assert.rejects(
      access.assertPolicy(
        patient,
        { permissions: ["profile:read:self"], ownerParam: "userId" },
        { userId: providerId },
      ),
    );
    await access.assertPolicy(
      patient,
      { permissions: ["profile:read:self"], ownerParam: "userId" },
      { userId: patientId },
    );
  } finally {
    await db.close();
  }
});

test("class/method policies are cumulative; public annotation cannot override protected controller", async () => {
  class ProtectedController {
    method() {}
  }
  Authorize({ permissions: ["profile:read:self"] })(ProtectedController);
  Authorize({ permissions: ["admin:users:manage"] })(
    ProtectedController.prototype,
    "method",
    Object.getOwnPropertyDescriptor(ProtectedController.prototype, "method"),
  );
  const actor = identity("patient");
  const guard = new DefaultDenyGuard(
    new Reflector(),
    { authenticate: async () => actor },
    service,
  );
  const context = {
    getClass: () => ProtectedController,
    getHandler: () => ProtectedController.prototype.method,
    switchToHttp: () => ({
      getRequest: () => ({
        headers: { authorization: "Bearer synthetic", role: "admin" },
        params: {},
        body: { role: "admin" },
      }),
    }),
  };
  await assert.rejects(guard.canActivate(context));
  Public()(
    ProtectedController.prototype,
    "method",
    Object.getOwnPropertyDescriptor(ProtectedController.prototype, "method"),
  );
  await assert.rejects(guard.canActivate(context));
});

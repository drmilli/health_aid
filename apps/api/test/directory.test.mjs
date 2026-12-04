import "reflect-metadata";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Test } from "@nestjs/testing";
import { UnauthorizedException } from "@nestjs/common";
import { PGlite } from "@electric-sql/pglite";
import { AppModule } from "../dist/app.module.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { ENVIRONMENT, parseEnvironment } from "../dist/config/environment.js";
import { DatabaseService } from "../dist/database/database.service.js";
import { configureApplication } from "../dist/bootstrap.js";

test("provider and partner management: review, publication, membership and tenant isolation", async (t) => {
  const db = new PGlite();
  for (const file of [
    "0001_identity.sql",
    "0002_email_auth.sql",
    "0003_authorization.sql",
    "0004_profiles.sql",
    "0005_directory.sql",
  ])
    await db.exec(
      await readFile(
        new URL(`../src/database/migrations/${file}`, import.meta.url),
        "utf8",
      ),
    );
  const identities = {};
  for (const [key, role, mfa] of [
    ["admin", "admin", true],
    ["reviewer", "admin", true],
    ["provider", "provider", true],
    ["manager", "facility_admin", true],
    ["other", "facility_admin", true],
    ["patient", "patient", false],
    ["noMfa", "admin", false],
  ]) {
    const id = randomUUID();
    await db.query(
      `INSERT INTO users(id,email,status) VALUES($1,$2,'active')`,
      [id, `${key}@example.test`],
    );
    await db.query("INSERT INTO user_roles(user_id,role) VALUES($1,$2)", [
      id,
      role,
    ]);
    identities[key] = {
      userId: id,
      email: `${key}@example.test`,
      roles: [role],
      sessionId: randomUUID(),
      mfaVerified: mfa,
    };
  }
  const query = (sql, values) => db.query(sql, values);
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENVIRONMENT)
    .useValue(parseEnvironment({ NODE_ENV: "test" }))
    .overrideProvider(DatabaseService)
    .useValue({
      pool: { query, connect: async () => ({ query, release() {} }) },
    })
    // Only identity issuance is mocked; real permission, MFA, tenant guards and SQL run below.
    .overrideProvider(AuthService)
    .useValue({
      authenticate: async (token) => {
        if (!identities[token]) throw new UnauthorizedException();
        return identities[token];
      },
      hasActiveRole: async (id, role) =>
        (
          await db.query(
            `SELECT 1 FROM users u JOIN user_roles r ON r.user_id=u.id WHERE u.id=$1 AND u.status='active' AND r.role=$2`,
            [id, role],
          )
        ).rows.length > 0,
    })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureApplication(app);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    async function call(path, method = "GET", body, token) {
      const response = await fetch(`${base}/v1/directory${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: response.status,
        body: response.status === 204 ? undefined : await response.json(),
        cache: response.headers.get("cache-control"),
      };
    }
    const provider = {
      userId: identities.provider.userId,
      displayName: "Dr Synthetic",
      biography: "General practice.",
      specialty: "Primary care",
      languages: ["English"],
      employmentType: "independent",
      licenceNumber: "SYNTHETIC-001",
      licensingBody: "Test council",
      jurisdiction: "NG",
      licenceExpiresOn: "2099-12-31",
    };
    const partner = {
      name: "Synthetic Clinic",
      category: "clinic",
      description: "Outpatient clinic",
      address: "1 Test Street",
      city: "Lagos",
      state: "Lagos",
      countryCode: "NG",
      contactEmail: "clinic@example.test",
      contactPhone: "+2348012345678",
      registrationNumber: "SYNTHETIC-REG",
    };
    const review = {
      decision: "verified",
      evidenceReference: "case-synthetic-1",
      evidenceChecked: true,
      verificationExpiresAt: "2099-01-01T00:00:00Z",
    };
    let providerId, partnerId;
    await t.test(
      "management requires staff MFA; drafts and private credentials stay hidden",
      async () => {
        assert.equal(
          (await call("/admin/providers", "POST", provider)).status,
          401,
        );
        for (const actor of ["patient", "provider", "noMfa"])
          assert.equal(
            (await call("/admin/providers", "POST", provider, actor)).status,
            403,
          );
        assert.equal(
          (
            await call(
              "/admin/providers",
              "POST",
              { ...provider, status: "verified" },
              "admin",
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await call(
              "/admin/providers",
              "POST",
              { ...provider, userId: identities.patient.userId },
              "admin",
            )
          ).status,
          404,
        );
        const created = await call(
          "/admin/providers",
          "POST",
          provider,
          "admin",
        );
        assert.equal(created.status, 201);
        providerId = created.body.id;
        assert.equal(
          (await call("/admin/providers", "POST", provider, "admin")).status,
          409,
        );
        const createdPartner = await call(
          "/admin/partners",
          "POST",
          partner,
          "admin",
        );
        assert.equal(createdPartner.status, 201);
        partnerId = createdPartner.body.id;
        assert.equal((await call("/providers")).body.items.length, 0);
        assert.equal((await call(`/providers/${providerId}`)).status, 404);
        assert.equal(
          (await call("/admin/providers", "GET", undefined, "admin")).body.items
            .length,
          1,
        );
        assert.equal(
          (await call("/provider/me/profile", "GET", undefined, "provider"))
            .body.licence_number,
          provider.licenceNumber,
        );
        assert.equal(
          (await call("/provider/me/profile", "GET", undefined, "patient"))
            .status,
          403,
        );
      },
    );
    await t.test(
      "versioned verification, expiry and suspension control publication",
      async () => {
        assert.equal(
          (
            await call(
              `/admin/providers/${providerId}/review`,
              "POST",
              { ...review, version: 1 },
              "admin",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              "/provider/me/submit",
              "POST",
              { version: 1 },
              "provider",
            )
          ).status,
          201,
        );
        assert.equal(
          (
            await call(
              `/admin/providers/${providerId}/review`,
              "POST",
              { ...review, version: 1 },
              "admin",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/admin/providers/${providerId}/review`,
              "POST",
              {
                ...review,
                verificationExpiresAt: "2100-01-01T00:00:00Z",
                version: 2,
              },
              "admin",
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await call(
              `/admin/providers/${providerId}/review`,
              "POST",
              { ...review, version: 2, evidenceChecked: false },
              "admin",
            )
          ).status,
          400,
        );
        // Even a provider with an additional admin role cannot approve their own profile.
        identities.provider.roles.push("admin");
        assert.equal(
          (
            await call(
              `/admin/providers/${providerId}/review`,
              "POST",
              { ...review, version: 2 },
              "provider",
            )
          ).status,
          403,
        );
        identities.provider.roles = ["provider"];
        assert.equal(
          (
            await call(
              `/admin/providers/${providerId}/review`,
              "POST",
              { ...review, version: 2 },
              "admin",
            )
          ).status,
          201,
        );
        const listed = await call(`/providers/${providerId}`);
        assert.equal(listed.status, 200);
        assert.equal(listed.body.verified, true);
        assert.equal(listed.cache, "no-store");
        assert.equal(listed.body.licence_number, undefined);
        assert.equal(listed.body.user_id, undefined);
        assert.equal(listed.body.reviews, undefined);
        await db.query(
          `UPDATE provider_profiles SET verification_expires_at=now()-interval '1 minute' WHERE id=$1`,
          [providerId],
        );
        assert.equal((await call(`/providers/${providerId}`)).status, 404);
        await db.query(
          `UPDATE provider_profiles SET verification_expires_at='2099-01-01' WHERE id=$1`,
          [providerId],
        );
        await db.query(`UPDATE users SET status='suspended' WHERE id=$1`, [
          identities.provider.userId,
        ]);
        assert.equal((await call(`/providers/${providerId}`)).status, 404);
        await db.query(`UPDATE users SET status='active' WHERE id=$1`, [
          identities.provider.userId,
        ]);
        const updated = { ...provider };
        delete updated.userId;
        assert.equal(
          (
            await call(
              "/provider/me/profile",
              "PUT",
              { ...updated, version: 3, displayName: "Updated doctor" },
              "provider",
            )
          ).status,
          200,
        );
        assert.equal((await call(`/providers/${providerId}`)).status, 404);
        assert.equal(
          (
            await call(
              "/provider/me/profile",
              "PUT",
              { ...updated, version: 3 },
              "provider",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/admin/providers/${providerId}/review`,
              "POST",
              { ...review, decision: "suspended", version: 4 },
              "admin",
            )
          ).status,
          201,
        );
        assert.equal(
          (
            await call(
              "/provider/me/submit",
              "POST",
              { version: 5 },
              "provider",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              "/provider/me/profile",
              "PUT",
              { ...updated, version: 5 },
              "provider",
            )
          ).body.status,
          "suspended",
        );
      },
    );
    await t.test(
      "membership grants no global privileges; organizations remain isolated",
      async () => {
        const membership = `/admin/organizations/${partnerId}/members/${identities.manager.userId}`;
        assert.equal(
          (
            await call(
              `/organizations/${partnerId}/profile`,
              "GET",
              undefined,
              "manager",
            )
          ).status,
          403,
        );
        assert.equal(
          (await call(membership, "PUT", { role: "facility_admin" }, "manager"))
            .status,
          403,
        );
        assert.equal(
          (
            await call(
              `/admin/organizations/${partnerId}/members/${identities.patient.userId}`,
              "PUT",
              { role: "facility_admin" },
              "admin",
            )
          ).status,
          404,
        );
        assert.equal(
          (await call(membership, "PUT", { role: "facility_admin" }, "admin"))
            .status,
          204,
        );
        assert.equal(
          (
            await call(
              `/organizations/${partnerId}/profile`,
              "GET",
              undefined,
              "manager",
            )
          ).status,
          200,
        );
        assert.equal(
          (
            await call(
              `/organizations/${partnerId}/profile`,
              "GET",
              undefined,
              "other",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              `/organizations/${partnerId}/submit`,
              "POST",
              { version: 1 },
              "manager",
            )
          ).status,
          201,
        );
        // An affiliated admin cannot approve their own organization.
        await db.query(
          `INSERT INTO organization_memberships(organization_id,user_id) VALUES($1,$2)`,
          [partnerId, identities.admin.userId],
        );
        assert.equal(
          (
            await call(
              `/admin/partners/${partnerId}/review`,
              "POST",
              { ...review, version: 2 },
              "admin",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              `/admin/partners/${partnerId}/review`,
              "POST",
              { ...review, version: 2 },
              "reviewer",
            )
          ).status,
          201,
        );
        const listed = await call(`/partners/${partnerId}`);
        assert.equal(listed.status, 200);
        assert.equal(listed.body.registration_number, undefined);
        assert.equal(listed.body.contact_email, undefined);
        assert.equal(
          (
            await call(
              `/organizations/${partnerId}/profile`,
              "PUT",
              { ...partner, version: 3, name: "Updated Clinic" },
              "manager",
            )
          ).status,
          200,
        );
        assert.equal((await call(`/partners/${partnerId}`)).status, 404);
        assert.equal(
          (await call(membership, "DELETE", undefined, "admin")).status,
          204,
        );
        assert.equal(
          (
            await call(
              `/organizations/${partnerId}/profile`,
              "GET",
              undefined,
              "manager",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              `/organizations/${partnerId}/profile`,
              "PUT",
              { ...partner, version: 4 },
              "manager",
            )
          ).status,
          403,
        );
        const memberList = await call(
          `/admin/organizations/${partnerId}/members`,
          "GET",
          undefined,
          "admin",
        );
        assert.equal(memberList.status, 200);
        assert.equal(memberList.body.items.length, 2);
        assert.equal(
          (
            await call(
              `/admin/organizations/${partnerId}/members?offset=2`,
              "GET",
              undefined,
              "admin",
            )
          ).body.items.length,
          0,
        );
        assert.equal(
          (
            await call(
              `/admin/organizations/${partnerId}/members?offset=-1`,
              "GET",
              undefined,
              "admin",
            )
          ).status,
          400,
        );
        const audits = (
          await db.query(
            `SELECT * FROM audit_events WHERE resource_type IN ('provider','partner','membership')`,
          )
        ).rows;
        assert.ok(audits.length > 10);
        assert.doesNotMatch(
          JSON.stringify(audits),
          /SYNTHETIC-001|SYNTHETIC-REG|case-synthetic/,
        );
      },
    );
  } finally {
    await app.close();
    await db.close();
  }
});

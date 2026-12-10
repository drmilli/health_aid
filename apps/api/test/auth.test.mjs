import "reflect-metadata";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Test } from "@nestjs/testing";
import { PGlite } from "@electric-sql/pglite";
import { AppModule } from "../dist/app.module.js";
import { ENVIRONMENT, parseEnvironment } from "../dist/config/environment.js";
import { DatabaseService } from "../dist/database/database.service.js";
import { OTP_EMAIL } from "../dist/integrations/email/email.adapter.js";
import { configureApplication } from "../dist/bootstrap.js";

test("email OTP, sessions and onboarding end to end", async (t) => {
  const db = new PGlite();
  for (const file of [
    "0001_identity.sql",
    "0002_email_auth.sql",
    "0003_authorization.sql",
    "0004_profiles.sql",
    "0014_staff_passkeys.sql",
  ])
    await db.exec(
      await readFile(
        new URL(`../src/database/migrations/${file}`, import.meta.url),
        "utf8",
      ),
    );
  const mail = new Map();
  let failDelivery = false;
  const query = (sql, values) => db.query(sql, values);
  const database = {
    isReady: async () => true,
    pool: { query, connect: async () => ({ query, release() {} }) },
  };
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENVIRONMENT)
    .useValue(
      parseEnvironment({
        NODE_ENV: "test",
        AUTH_OTP_SECRET: "synthetic-test-secret-32-characters-long",
        DATA_PROCESSING_CONSENT_VERSION: "test-v1",
        SIGN_IN_TEST_EMAILS: "tester@example.test",
      }),
    )
    .overrideProvider(DatabaseService)
    .useValue(database)
    .overrideProvider(OTP_EMAIL)
    .useValue({
      send: async (email, code) => {
        if (failDelivery) throw new Error("provider secret");
        mail.set(email, code);
      },
    })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureApplication(app);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    async function call(path, body, token, headers = {}) {
      const response = await fetch(`${base}/v1${path}`, {
        method: headers.method ?? (body === undefined ? "GET" : "POST"),
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: response.status,
        body: response.status === 204 ? null : await response.json(),
        cookie: response.headers.get("set-cookie"),
        cache: response.headers.get("cache-control"),
      };
    }
    async function login(email) {
      assert.equal(
        (await call("/auth/email/request-otp", { email })).status,
        202,
      );
      const result = await call("/auth/email/verify-otp", {
        email,
        code: mail.get(email),
      });
      assert.equal(result.status, 200);
      return result;
    }
    await t.test(
      "test mode returns the code only for listed addresses, without emailing it",
      async () => {
        const requested = await call("/auth/email/request-otp", {
          email: "Tester@Example.test",
        });
        assert.equal(requested.status, 202);
        assert.match(requested.body.testCode, /^\d{6}$/);
        assert.equal(mail.has("tester@example.test"), false);
        const verified = await call("/auth/email/verify-otp", {
          email: "tester@example.test",
          code: requested.body.testCode,
        });
        assert.equal(verified.status, 200);
        const other = await call("/auth/email/request-otp", {
          email: "not-a-tester@example.test",
        });
        assert.equal(other.body.testCode, undefined);
        assert.ok(mail.has("not-a-tester@example.test"));
      },
    );
    let session;
    await t.test(
      "normalized email -> OTP -> patient session; no code or refresh token in JSON",
      async () => {
        const email = "patient@example.test";
        const requested = await call("/auth/email/request-otp", {
          email: " Patient@Example.test ",
        });
        assert.equal(requested.status, 202);
        assert.ok(mail.has(email));
        assert.equal(
          JSON.stringify(requested.body).includes(mail.get(email)),
          false,
        );
        assert.notEqual(
          (
            await db.query(
              "SELECT code_hash FROM email_otp_challenges WHERE email=$1",
              [email],
            )
          ).rows[0].code_hash,
          mail.get(email),
        );
        session = await call("/auth/email/verify-otp", {
          email,
          code: mail.get(email),
        });
        assert.equal(session.status, 200);
        assert.match(session.cookie, /HttpOnly/);
        assert.match(session.cookie, /SameSite=Strict/);
        assert.equal(session.body.refreshToken, undefined);
        assert.equal(session.cache, "no-store");
        assert.equal(
          (
            await call("/auth/email/verify-otp", {
              email,
              code: mail.get(email),
            })
          ).status,
          401,
        );
        assert.equal((await call("/users/me")).status, 401);
        const me = await call("/users/me", undefined, session.body.accessToken);
        assert.equal(me.body.onboardingRequired, true);
        const access = await call(
          "/authorization/me",
          undefined,
          session.body.accessToken,
          { "X-Role": "admin" },
        );
        assert.equal(access.status, 200);
        assert.deepEqual(access.body.roles, ["patient"]);
        assert.equal(
          access.body.permissions.includes("admin:users:manage"),
          false,
        );
        assert.equal(
          (
            await call(
              "/authorization/me/care-access",
              undefined,
              session.body.accessToken,
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              "/authorization/organizations/00000000-0000-0000-0000-000000000001/access",
              undefined,
              session.body.accessToken,
            )
          ).status,
          403,
        );

        assert.equal(me.body.email, email);
      },
    );
    await t.test(
      "profile validates consent, fields, ownership and unverified phone",
      async () => {
        const token = session.body.accessToken;
        const body = {
          firstName: "Ada",
          lastName: "Okafor",
          phoneNumber: "+2348012345678",
          dateOfBirth: "1990-02-10",
          gender: "female",
          city: "Lagos",
          consentVersion: "test-v1",
          dataProcessingConsent: true,
        };
        for (const patch of [
          { userId: "other" },
          { role: "admin" },
          { dataProcessingConsent: false },
          { consentVersion: "old" },
          { phoneNumber: "08012345678" },
          { dateOfBirth: "2999-01-01" },
          { dateOfBirth: "1990-02-30" },
          { firstName: " " },
        ])
          assert.equal(
            (await call("/users/me/onboarding", { ...body, ...patch }, token))
              .status,
            400,
          );
        assert.equal(
          (await call("/users/me/onboarding", body, token)).status,
          200,
        );
        assert.equal(
          (await call("/users/me/onboarding", body, token)).status,
          409,
        );
        const me = await call("/users/me", undefined, token);
        assert.equal(me.body.onboardingRequired, false);
        assert.equal(me.body.profile.firstName, "Ada");
        assert.equal(me.body.profile.phoneVerified, false);
        assert.equal(
          (await call("/authorization/me/care-access", undefined, token))
            .status,
          200,
        );
        await db.query(
          "UPDATE consents SET revoked_at=now() WHERE patient_user_id=$1",
          [session.body.userId],
        );
        assert.equal(
          (await call("/authorization/me/care-access", undefined, token))
            .status,
          403,
        );
        // Profile/self-service remains available so users can manage their account.
        assert.equal((await call("/users/me", undefined, token)).status, 200);
        await db.query(
          "UPDATE consents SET revoked_at=NULL WHERE patient_user_id=$1",
          [session.body.userId],
        );
        await db.query("DELETE FROM user_roles WHERE user_id=$1", [
          session.body.userId,
        ]);
        assert.equal(
          (await call("/authorization/me", undefined, token)).status,
          403,
        );
        await db.query(
          "INSERT INTO user_roles(user_id,role) VALUES($1,'patient')",
          [session.body.userId],
        );

        const other = await login("other@example.test");
        assert.equal(
          (await call("/users/me", undefined, other.body.accessToken)).body
            .profile,
          null,
        );
        assert.equal(
          (
            await db.query(
              "SELECT version FROM consents WHERE patient_user_id=$1 AND type='data_processing'",
              [session.body.userId],
            )
          ).rows.length,
          1,
        );
        const audits = (
          await db.query(
            "SELECT action FROM audit_events WHERE resource_id=$1",
            [session.body.userId],
          )
        ).rows;
        assert.ok(audits.some((row) => row.action === "read"));
        assert.ok(audits.some((row) => row.action === "write"));
      },
    );
    await t.test(
      "profile edits, consent lifecycle and privacy requests are owner-scoped",
      async () => {
        const token = session.body.accessToken;
        const patch = (body) =>
          call("/users/me", body, token, { method: "PATCH" });
        let profile = (await call("/users/me", undefined, token)).body.profile;
        assert.equal(profile.version, 1);
        for (const invalid of [
          { version: 1 },
          { version: 1, firstName: null },
          { version: 1, allergies: null },
          { version: 1, allergies: [""] },
          { version: 1, allergies: Array(51).fill("x") },
          { version: 1, dateOfBirth: "2999-01-01" },
          { version: 1, roles: ["admin"] },
          { version: 1, phoneVerified: true },
          { version: 1, dateOfBirth: "1990-02-30" },
        ]) {
          assert.equal((await patch(invalid)).status, 400);
        }
        await db.query(
          "UPDATE user_profiles SET phone_verified_at=now() WHERE user_id=$1",
          [session.body.userId],
        );
        assert.equal(
          (
            await patch({
              version: 1,
              firstName: " Adaeze ",
              phoneNumber: "+2348098765432",
              city: null,
              allergies: ["Penicillin"],
              chronicConditions: ["Asthma"],
            })
          ).status,
          200,
        );
        assert.equal(
          (await patch({ version: 1, firstName: "Stale" })).status,
          409,
        );
        profile = (await call("/users/me", undefined, token)).body.profile;
        assert.equal(profile.firstName, "Adaeze");
        assert.equal(profile.version, 2);
        assert.equal(profile.city, null);
        assert.equal(profile.phoneVerified, false);
        assert.deepEqual(profile.allergies, ["Penicillin"]);
        assert.deepEqual(profile.chronicConditions, ["Asthma"]);
        const other = await login("isolation@example.test");
        const otherToken = other.body.accessToken;
        assert.equal(
          (
            await call(
              "/users/me",
              { version: 2, firstName: "Intruder" },
              otherToken,
              { method: "PATCH" },
            )
          ).status,
          404,
        );
        const history = await call("/users/me/consents", undefined, token);
        assert.equal(history.cache, "no-store");
        const consentId = history.body.items[0].id;
        assert.equal(
          (
            await call(
              `/users/me/consents/${consentId}`,
              undefined,
              otherToken,
              { method: "DELETE" },
            )
          ).status,
          404,
        );
        assert.equal(
          (
            await call(`/users/me/consents/${consentId}`, undefined, token, {
              method: "DELETE",
            })
          ).status,
          204,
        );
        assert.equal((await patch({ version: 2, allergies: [] })).status, 403);
        assert.equal(
          (await call("/authorization/me/care-access", undefined, token))
            .status,
          403,
        );
        assert.equal((await call("/users/me", undefined, token)).status, 200);
        assert.equal(
          (
            await call(
              "/users/me/consents/data-processing",
              { consentVersion: "old", accepted: true },
              token,
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await call(
              "/users/me/consents/data-processing",
              { consentVersion: "test-v1", accepted: true },
              token,
            )
          ).status,
          201,
        );
        assert.equal(
          (await call("/authorization/me/care-access", undefined, token))
            .status,
          200,
        );
        assert.equal(
          (await patch({ version: 2, allergies: [], chronicConditions: [] }))
            .status,
          200,
        );
        for (const type of ["export", "deletion"]) {
          const request = await call(
            "/users/me/privacy-requests",
            { type },
            token,
          );
          assert.equal(request.status, 201);
          assert.equal(request.body.status, "pending");
          assert.equal(
            (await call("/users/me/privacy-requests", { type }, token)).body.id,
            request.body.id,
          );
          assert.equal(
            (
              await call(
                `/users/me/privacy-requests/${request.body.id}`,
                undefined,
                otherToken,
                { method: "DELETE" },
              )
            ).status,
            404,
          );
          assert.equal(
            (
              await call(
                `/users/me/privacy-requests/${request.body.id}`,
                undefined,
                token,
                { method: "DELETE" },
              )
            ).status,
            204,
          );
        }
        assert.equal(
          (await call("/users/me/privacy-requests", undefined, otherToken)).body
            .items.length,
          0,
        );
        assert.equal(
          (await call("/users/me/privacy-requests", undefined, token)).body
            .items.length,
          2,
        );
        assert.equal(
          (await call("/users/me/consents?offset=-1", undefined, token)).status,
          400,
        );
        assert.equal(
          (
            await call(
              "/users/me/privacy-requests",
              { type: "deletion", status: "completed" },
              token,
            )
          ).status,
          400,
        );
        const audits = (
          await db.query("SELECT * FROM audit_events WHERE actor_user_id=$1", [
            session.body.userId,
          ])
        ).rows;
        assert.ok(
          audits.some(
            (row) => row.resource_type === "consent" && row.action === "write",
          ),
        );
        assert.doesNotMatch(JSON.stringify(audits), /Penicillin|Asthma|Adaeze/);
      },
    );
    await t.test(
      "refresh rotation, CSRF rejection, replay revocation and logout",
      async () => {
        const cookie = session.cookie.split(";")[0];
        assert.equal(
          (
            await call("/auth/refresh", {}, undefined, {
              Cookie: cookie,
              Origin: "https://evil.example",
            })
          ).status,
          403,
        );
        const refreshed = await call("/auth/refresh", {}, undefined, {
          Cookie: cookie,
        });
        assert.equal(refreshed.status, 200);
        assert.equal(
          (await call("/users/me", undefined, session.body.accessToken)).status,
          401,
        );
        assert.equal(
          (await call("/users/me", undefined, refreshed.body.accessToken))
            .status,
          200,
        );
        assert.equal(
          (await call("/auth/refresh", {}, undefined, { Cookie: cookie }))
            .status,
          401,
        );
        assert.equal(
          (await call("/users/me", undefined, refreshed.body.accessToken))
            .status,
          401,
        );
        await db.query(
          "UPDATE email_otp_challenges SET created_at=now()-interval '2 minutes' WHERE email='patient@example.test'",
        );
        const next = await login("patient@example.test");
        assert.equal(
          (await call("/users/me", undefined, next.body.accessToken)).body
            .onboardingRequired,
          false,
        );
        assert.equal(
          (await call("/auth/logout", {}, next.body.accessToken)).status,
          204,
        );
        assert.equal(
          (await call("/users/me", undefined, next.body.accessToken)).status,
          401,
        );
      },
    );
    await t.test(
      "attempt limit, expiry, cooldown and hourly email rate limit",
      async () => {
        const email = "limits@example.test";
        await call("/auth/email/request-otp", { email });
        const code = mail.get(email);
        await call("/auth/email/request-otp", { email });
        assert.equal(mail.get(email), code);
        for (let i = 0; i < 5; i++)
          assert.equal(
            (
              await call("/auth/email/verify-otp", {
                email,
                code: code === "000000" ? "111111" : "000000",
              })
            ).status,
            401,
          );
        assert.equal(
          (await call("/auth/email/verify-otp", { email, code })).status,
          401,
        );
        await db.query(
          "UPDATE email_otp_challenges SET created_at=now()-interval '2 minutes' WHERE email=$1",
          [email],
        );
        await call("/auth/email/request-otp", { email });
        await db.query(
          "UPDATE email_otp_challenges SET expires_at=now()-interval '1 second' WHERE email=$1",
          [email],
        );
        assert.equal(
          (
            await call("/auth/email/verify-otp", {
              email,
              code: mail.get(email),
            })
          ).status,
          401,
        );
        for (let i = 0; i < 3; i++)
          await call("/auth/email/request-otp", { email });
        assert.equal(
          (await call("/auth/email/request-otp", { email })).status,
          429,
        );
      },
    );
    await t.test(
      "staff and suspended identities cannot sign in as patients",
      async () => {
        for (const [email, status, role] of [
          ["staff@example.test", "active", "admin"],
          ["suspended@example.test", "suspended", "patient"],
        ]) {
          const id = (
            await db.query(
              "INSERT INTO users(email,status) VALUES($1,$2) RETURNING id",
              [email, status],
            )
          ).rows[0].id;
          await db.query("INSERT INTO user_roles(user_id,role) VALUES($1,$2)", [
            id,
            role,
          ]);
          await call("/auth/email/request-otp", { email });
          assert.equal(
            (
              await call("/auth/email/verify-otp", {
                email,
                code: mail.get(email),
              })
            ).status,
            401,
          );
        }
      },
    );
    await t.test(
      "failed delivery invalidates challenge without leaking provider details",
      async () => {
        failDelivery = true;
        const result = await call("/auth/email/request-otp", {
          email: "failure@example.test",
        });
        assert.equal(result.status, 503);
        assert.doesNotMatch(JSON.stringify(result.body), /provider secret/);
        assert.ok(
          (
            await db.query(
              "SELECT consumed_at FROM email_otp_challenges WHERE email='failure@example.test'",
            )
          ).rows[0].consumed_at,
        );
      },
    );
  } finally {
    await app.close();
    await db.close();
  }
});

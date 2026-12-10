import "reflect-metadata";
import test from "node:test";
import assert from "node:assert/strict";
import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  sign,
} from "node:crypto";
import { readFile } from "node:fs/promises";
import { Test } from "@nestjs/testing";
import { PGlite } from "@electric-sql/pglite";
import { AppModule } from "../dist/app.module.js";
import { ENVIRONMENT, parseEnvironment } from "../dist/config/environment.js";
import { DatabaseService } from "../dist/database/database.service.js";
import { OTP_EMAIL } from "../dist/integrations/email/email.adapter.js";
import { configureApplication } from "../dist/bootstrap.js";
import { setupCodeHash } from "../dist/modules/auth/staff-setup-code.js";

const PORTAL = "http://localhost:3001";
const SECRET = "synthetic-test-secret-32-characters-long";
const b64url = (buffer) => Buffer.from(buffer).toString("base64url");
const sha256 = (data) => createHash("sha256").update(data).digest();

// Minimal CBOR encoder: unsigned/negative ints, byte strings, text strings and maps.
function cbor(value) {
  const head = (major, length) => {
    if (length < 24) return Buffer.from([(major << 5) | length]);
    if (length < 256) return Buffer.from([(major << 5) | 24, length]);
    const b = Buffer.alloc(3);
    b[0] = (major << 5) | 25;
    b.writeUInt16BE(length, 1);
    return b;
  };
  if (typeof value === "number")
    return value >= 0 ? head(0, value) : head(1, -1 - value);
  if (typeof value === "string")
    return Buffer.concat([
      head(3, Buffer.byteLength(value)),
      Buffer.from(value),
    ]);
  if (Buffer.isBuffer(value))
    return Buffer.concat([head(2, value.length), value]);
  const entries = value instanceof Map ? [...value] : Object.entries(value);
  return Buffer.concat([
    head(5, entries.length),
    ...entries.flatMap(([k, v]) => [cbor(k), cbor(v)]),
  ]);
}

/** A software passkey (ES256) good enough for the server's real verification. */
function softwarePasskey(rpId = "localhost") {
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "P-256",
  });
  const jwk = publicKey.export({ format: "jwk" });
  const credentialId = randomBytes(16);
  let counter = 0;
  const cose = cbor(
    new Map([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(jwk.x, "base64url")],
      [-3, Buffer.from(jwk.y, "base64url")],
    ]),
  );
  const clientData = (type, challenge, origin) =>
    Buffer.from(
      JSON.stringify({ type, challenge, origin, crossOrigin: false }),
    );
  return {
    id: b64url(credentialId),
    register(options, origin = PORTAL) {
      const count = Buffer.alloc(4);
      const idLength = Buffer.alloc(2);
      idLength.writeUInt16BE(credentialId.length);
      const authData = Buffer.concat([
        sha256(options.rp.id ?? rpId),
        Buffer.from([0x45]),
        count,
        Buffer.alloc(16),
        idLength,
        credentialId,
        cose,
      ]);
      return {
        id: b64url(credentialId),
        rawId: b64url(credentialId),
        type: "public-key",
        clientExtensionResults: {},
        response: {
          clientDataJSON: b64url(
            clientData("webauthn.create", options.challenge, origin),
          ),
          attestationObject: b64url(
            cbor({ fmt: "none", attStmt: {}, authData }),
          ),
          transports: ["internal"],
        },
      };
    },
    authenticate(options, origin = PORTAL) {
      counter += 1;
      const count = Buffer.alloc(4);
      count.writeUInt32BE(counter);
      const authData = Buffer.concat([
        sha256(rpId),
        Buffer.from([0x05]),
        count,
      ]);
      const clientDataJSON = clientData(
        "webauthn.get",
        options.challenge,
        origin,
      );
      const signature = sign(
        "sha256",
        Buffer.concat([authData, sha256(clientDataJSON)]),
        privateKey,
      );
      return {
        id: b64url(credentialId),
        rawId: b64url(credentialId),
        type: "public-key",
        clientExtensionResults: {},
        response: {
          clientDataJSON: b64url(clientDataJSON),
          authenticatorData: b64url(authData),
          signature: b64url(signature),
        },
      };
    },
  };
}

test("staff sign-in: emailed code, then a passkey registered with a one-time setup code", async (t) => {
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
        AUTH_OTP_SECRET: SECRET,
        DATA_PROCESSING_CONSENT_VERSION: "test-v1",
        CORS_ORIGINS: `http://localhost:3000,${PORTAL}`,
        WEBAUTHN_RP_ID: "localhost",
        WEBAUTHN_ORIGINS: PORTAL,
      }),
    )
    .overrideProvider(DatabaseService)
    .useValue(database)
    .overrideProvider(OTP_EMAIL)
    .useValue({ send: async (email, code) => void mail.set(email, code) })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureApplication(app);
  await app.listen(0, "127.0.0.1");
  const base = await app.getUrl();
  const call = async (path, body, { token, origin = PORTAL, cookie } = {}) => {
    const response = await fetch(`${base}/v1${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: response.status,
      body: response.status === 204 ? null : await response.json(),
      cookie: response.headers.get("set-cookie"),
    };
  };
  const ticketFor = async (email) => {
    // Each sign-in in this test is a fresh one: lift the one-code-a-minute and hourly limits.
    await db.query(
      "UPDATE email_otp_challenges SET created_at=now()-interval '2 minutes'",
    );
    await db.query("DELETE FROM auth_rate_limits");
    assert.equal(
      (await call("/auth/staff/email/request-otp", { email })).status,
      202,
    );
    const verified = await call("/auth/staff/email/verify-otp", {
      email,
      code: mail.get(email),
    });
    assert.equal(verified.status, 200);
    return verified.body;
  };

  const clinician = (
    await db.query(
      "INSERT INTO users(email,status) VALUES('clinician@example.test','active') RETURNING id",
    )
  ).rows[0].id;
  await db.query("INSERT INTO user_roles(user_id,role) VALUES($1,'provider')", [
    clinician,
  ]);
  const setupCode = "K7QM-2XRA-P9TD-XY";
  await db.query(
    "INSERT INTO staff_setup_codes(user_id,code_hash,expires_at,created_by) VALUES($1,$2,now()+interval '72 hours','test')",
    [clinician, setupCodeHash(SECRET, clinician, setupCode)],
  );
  const passkey = softwarePasskey();

  try {
    await t.test(
      "codes go only to staff, and the patient flow still refuses staff",
      async () => {
        assert.equal(
          (
            await call("/auth/staff/email/request-otp", {
              email: "someone@example.test",
            })
          ).status,
          202,
        );
        assert.equal(mail.has("someone@example.test"), false);
        assert.equal(
          (
            await call(
              "/auth/staff/email/request-otp",
              { email: "clinician@example.test" },
              { origin: "http://localhost:3000" },
            )
          ).status,
          403,
        );
        await call(
          "/auth/email/request-otp",
          { email: "clinician@example.test" },
          { origin: "http://localhost:3000" },
        );
        assert.equal(
          (
            await call(
              "/auth/email/verify-otp",
              {
                email: "clinician@example.test",
                code: mail.get("clinician@example.test"),
              },
              { origin: "http://localhost:3000" },
            )
          ).status,
          401,
        );
      },
    );

    let session;
    await t.test(
      "first sign-in registers a passkey only with the setup code",
      async () => {
        const { ticket, passkeyRegistered } = await ticketFor(
          "clinician@example.test",
        );
        assert.equal(passkeyRegistered, false);
        assert.equal(
          (
            await call("/auth/staff/passkeys/register/options", {
              ticket,
              setupCode: "AAAA-BBBB-CCCC",
            })
          ).status,
          401,
        );
        const options = await call("/auth/staff/passkeys/register/options", {
          ticket,
          setupCode: setupCode.toLowerCase(),
        });
        assert.equal(options.status, 200);
        assert.equal(
          options.body.authenticatorSelection.userVerification,
          "required",
        );
        // A response made for another site is refused.
        assert.equal(
          (
            await call("/auth/staff/passkeys/register/verify", {
              ticket,
              response: passkey.register(options.body, "https://evil.example"),
            })
          ).status,
          401,
        );
        session = await call("/auth/staff/passkeys/register/verify", {
          ticket,
          response: passkey.register(options.body),
        });
        assert.equal(session.status, 200);
        assert.match(session.cookie, /health_aid_staff_refresh=.*HttpOnly/);
        assert.match(session.cookie, /Path=\/v1\/auth\/staff/);
        assert.equal(session.body.refreshToken, undefined);
        assert.equal(
          (await db.query("SELECT count(*)::int AS n FROM staff_setup_codes"))
            .rows[0].n,
          0,
        );
        // The ticket is spent.
        assert.equal(
          (
            await call("/auth/staff/passkeys/register/verify", {
              ticket,
              response: passkey.register(options.body),
            })
          ).status,
          401,
        );
      },
    );

    await t.test(
      "the staff session carries MFA and stays out of patient endpoints",
      async () => {
        const me = await call("/auth/staff/me", undefined, {
          token: session.body.accessToken,
        });
        assert.equal(me.status, 200);
        assert.deepEqual(me.body.roles, ["provider"]);
        const access = await call("/authorization/me", undefined, {
          token: session.body.accessToken,
        });
        assert.equal(access.status, 200);
        assert.equal(
          (
            await call("/users/me", undefined, {
              token: session.body.accessToken,
              origin: "http://localhost:3000",
            })
          ).status,
          403,
        );
      },
    );

    await t.test(
      "later sign-ins use the passkey; the setup code can't be reused",
      async () => {
        const { ticket, passkeyRegistered } = await ticketFor(
          "clinician@example.test",
        );
        assert.equal(passkeyRegistered, true);
        assert.equal(
          (
            await call("/auth/staff/passkeys/register/options", {
              ticket,
              setupCode,
            })
          ).status,
          401,
        );
        const { ticket: next } = await ticketFor("clinician@example.test");
        const options = await call(
          "/auth/staff/passkeys/authenticate/options",
          { ticket: next },
        );
        assert.equal(options.status, 200);
        assert.deepEqual(
          options.body.allowCredentials.map((key) => key.id),
          [passkey.id],
        );
        const signedIn = await call(
          "/auth/staff/passkeys/authenticate/verify",
          { ticket: next, response: passkey.authenticate(options.body) },
        );
        assert.equal(signedIn.status, 200);
        assert.equal(
          (
            await call("/auth/staff/me", undefined, {
              token: signedIn.body.accessToken,
            })
          ).status,
          200,
        );
      },
    );

    await t.test(
      "a wrong signature, or a ticket reused past 5 tries, is refused",
      async () => {
        const { ticket } = await ticketFor("clinician@example.test");
        const options = await call(
          "/auth/staff/passkeys/authenticate/options",
          { ticket },
        );
        const other = softwarePasskey();
        const forged = {
          ...passkey.authenticate(options.body),
          response: other.authenticate(options.body).response,
        };
        assert.equal(
          (
            await call("/auth/staff/passkeys/authenticate/verify", {
              ticket,
              response: forged,
            })
          ).status,
          401,
        );
        for (let i = 0; i < 3; i++)
          await call("/auth/staff/passkeys/authenticate/verify", {
            ticket,
            response: forged,
          });
        assert.equal(
          (
            await call("/auth/staff/passkeys/authenticate/verify", {
              ticket,
              response: passkey.authenticate(options.body),
            })
          ).status,
          401,
        );
      },
    );

    await t.test("staff refresh rotates on the staff cookie only", async () => {
      const cookie = session.cookie.split(";")[0];
      assert.equal(
        (
          await call(
            "/auth/refresh",
            {},
            {
              origin: "http://localhost:3000",
              cookie: cookie.replace(
                "health_aid_staff_refresh",
                "health_aid_refresh",
              ),
            },
          )
        ).status,
        401,
      );
      const refreshed = await call("/auth/staff/refresh", {}, { cookie });
      assert.equal(refreshed.status, 200);
      // Replaying the old refresh token revokes the session.
      assert.equal(
        (await call("/auth/staff/refresh", {}, { cookie })).status,
        401,
      );
      assert.equal(
        (
          await call("/auth/staff/me", undefined, {
            token: refreshed.body.accessToken,
          })
        ).status,
        401,
      );
    });

    await t.test(
      "a staff session without MFA evidence, or after losing the staff role, is refused",
      async () => {
        const { ticket } = await ticketFor("clinician@example.test");
        const options = await call(
          "/auth/staff/passkeys/authenticate/options",
          { ticket },
        );
        const signedIn = await call(
          "/auth/staff/passkeys/authenticate/verify",
          { ticket, response: passkey.authenticate(options.body) },
        );
        await db.query(
          "UPDATE auth_sessions SET mfa_verified_at=NULL WHERE kind='staff'",
        );
        assert.equal(
          (
            await call("/auth/staff/me", undefined, {
              token: signedIn.body.accessToken,
            })
          ).status,
          401,
        );
        await db.query(
          "UPDATE auth_sessions SET mfa_verified_at=created_at WHERE kind='staff'",
        );
        assert.equal(
          (
            await call("/auth/staff/me", undefined, {
              token: signedIn.body.accessToken,
            })
          ).status,
          200,
        );
        assert.equal(
          (
            await call(
              "/auth/staff/logout",
              {},
              { token: signedIn.body.accessToken },
            )
          ).status,
          204,
        );
        assert.equal(
          (
            await call("/auth/staff/me", undefined, {
              token: signedIn.body.accessToken,
            })
          ).status,
          401,
        );
        const again = await ticketFor("clinician@example.test");
        const options2 = await call(
          "/auth/staff/passkeys/authenticate/options",
          { ticket: again.ticket },
        );
        const second = await call("/auth/staff/passkeys/authenticate/verify", {
          ticket: again.ticket,
          response: passkey.authenticate(options2.body),
        });
        await db.query("DELETE FROM user_roles WHERE user_id=$1", [clinician]);
        assert.equal(
          (
            await call("/auth/staff/me", undefined, {
              token: second.body.accessToken,
            })
          ).status,
          401,
        );
      },
    );
  } finally {
    await app.close();
  }
});

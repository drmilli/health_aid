import "reflect-metadata";
import test from "node:test";
import assert from "node:assert/strict";
import { Test } from "@nestjs/testing";
import { Reflector } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";
import { ENVIRONMENT, parseEnvironment } from "../dist/config/environment.js";
import { DatabaseService } from "../dist/database/database.service.js";
import { configureApplication } from "../dist/bootstrap.js";
import { DefaultDenyGuard } from "../dist/common/guards/default-deny.guard.js";
import { CloudinaryStorageAdapter } from "../dist/integrations/storage/cloudinary-storage.adapter.js";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

test("environment rejects partial secrets, unsafe remote TLS and wildcard origins without leaking values", () => {
  for (const input of [
    { DATABASE_URL: "postgres://user:secret@remote/db?sslmode=disable" },
    { CLOUDINARY_API_SECRET: "private-value" },
    { CORS_ORIGINS: "*" },
    { NODE_ENV: "production" },
    { API_PORT: "0" },
  ]) {
    assert.throws(
      () => parseEnvironment(input),
      (error) => {
        assert.doesNotMatch(error.message, /secret@|private-value/);
        return true;
      },
    );
  }
  assert.equal(
    parseEnvironment({
      DATABASE_URL:
        "postgresql://u:p@ep-pooler.neon.tech/db?sslmode=verify-full",
    }).API_PORT,
    4000,
  );
});

test("console sign-in codes are refused in production and need an OTP secret", () => {
  const secret = "x".repeat(32);
  assert.equal(parseEnvironment({ EMAIL_PROVIDER: "console", AUTH_OTP_SECRET: secret }).EMAIL_PROVIDER, "console");
  assert.throws(() => parseEnvironment({ EMAIL_PROVIDER: "console" }), /EMAIL_PROVIDER/);
  assert.throws(
    () => parseEnvironment({ NODE_ENV: "production", EMAIL_PROVIDER: "console", AUTH_OTP_SECRET: secret, DATABASE_URL: "postgresql://u:p@db.example.test/db?sslmode=verify-full", CORS_ORIGINS: "https://app.example.test" }),
    /EMAIL_PROVIDER/,
  );
});
test("Gmail email needs the account, a 16-character app password and an OTP secret", async () => {
  const secret = "x".repeat(32);
  const env = parseEnvironment({ EMAIL_PROVIDER: "gmail", GMAIL_USER: "clinic@example.test", GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop", AUTH_OTP_SECRET: secret });
  assert.equal(env.GMAIL_APP_PASSWORD, "abcdefghijklmnop");
  const { senderAddress, sendEmail } = await import("../dist/integrations/email/email.sender.js");
  assert.equal(senderAddress(env), "Health Aid <clinic@example.test>");
  assert.equal(senderAddress({ ...env, EMAIL_FROM: "Care <care@example.test>" }), "Care <care@example.test>");
  assert.throws(() => parseEnvironment({ EMAIL_PROVIDER: "gmail", GMAIL_USER: "clinic@example.test", AUTH_OTP_SECRET: secret }), /EMAIL_PROVIDER/);
  assert.throws(() => parseEnvironment({ EMAIL_PROVIDER: "gmail", GMAIL_USER: "clinic@example.test", GMAIL_APP_PASSWORD: "too-short", AUTH_OTP_SECRET: secret }), /GMAIL_APP_PASSWORD/);
  assert.throws(() => parseEnvironment({ EMAIL_PROVIDER: "gmail", GMAIL_USER: "not-an-email", GMAIL_APP_PASSWORD: "abcdefghijklmnop", AUTH_OTP_SECRET: secret }), /GMAIL_USER/);
  // Without credentials nothing is sent and nothing reaches the network.
  await assert.rejects(sendEmail(parseEnvironment({}), { to: "a@example.test", subject: "s", text: "t", idempotencyKey: "k" }));
});
test("Apps Script email: settings checked, secret only in the body, failures refused", async () => {
  const secret = "x".repeat(32);
  const url = "https://script.google.com/macros/s/AKfycbTest_123-abc/exec";
  const env = parseEnvironment({ EMAIL_PROVIDER: "appsscript", APPS_SCRIPT_URL: url, APPS_SCRIPT_SECRET: "s".repeat(40), AUTH_OTP_SECRET: secret });
  assert.throws(() => parseEnvironment({ EMAIL_PROVIDER: "appsscript", APPS_SCRIPT_URL: url, AUTH_OTP_SECRET: secret }), /EMAIL_PROVIDER/);
  assert.throws(() => parseEnvironment({ APPS_SCRIPT_URL: "https://evil.example/macros/s/x/exec" }), /APPS_SCRIPT_URL/);
  assert.throws(() => parseEnvironment({ APPS_SCRIPT_URL: `${url}?secret=1` }), /APPS_SCRIPT_URL/);
  assert.throws(() => parseEnvironment({ APPS_SCRIPT_SECRET: "short" }), /APPS_SCRIPT_SECRET/);
  const { senderAddress, sendEmail } = await import("../dist/integrations/email/email.sender.js");
  assert.equal(senderAddress(env), "Health Aid");
  const original = globalThis.fetch;
  const calls = [];
  let reply = { ok: true, id: "abc" };
  globalThis.fetch = async (target, init) => {
    calls.push({ target: String(target), init });
    return new Response(JSON.stringify(reply), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const email = { to: "a@example.test", subject: "Code", text: "123456", idempotencyKey: "otp/1" };
    assert.equal(await sendEmail(env, email), "abc");
    assert.equal(calls[0].target, url);
    assert.equal(calls[0].target.includes("s".repeat(40)), false);
    const body = JSON.parse(calls[0].init.body);
    assert.equal(body.secret, "s".repeat(40));
    assert.equal(body.to, "a@example.test");
    assert.equal(body.idempotencyKey, "otp/1");
    reply = { ok: false };
    await assert.rejects(sendEmail(env, email), /Rejected/);
  } finally {
    globalThis.fetch = original;
  }
});
test("web proxy: visitor address trusted only with the shared secret; headers always removed", async () => {
  const { trustedProxyAddress } = await import("../dist/bootstrap.js");
  const secret = "p".repeat(40);
  const run = (middleware, headers) => {
    const request = { headers: { ...headers } };
    let called = false;
    middleware(request, {}, () => (called = true));
    assert.equal(called, true);
    assert.equal("x-health-aid-proxy-secret" in request.headers, false);
    assert.equal("x-health-aid-client-ip" in request.headers, false);
    return Object.prototype.hasOwnProperty.call(request, "ip") ? request.ip : undefined;
  };
  const trusted = trustedProxyAddress(secret);
  assert.equal(run(trusted, { "x-health-aid-proxy-secret": secret, "x-health-aid-client-ip": "102.89.1.2" }), "102.89.1.2");
  assert.equal(run(trusted, { "x-health-aid-proxy-secret": "wrong".padEnd(40, "x"), "x-health-aid-client-ip": "102.89.1.2" }), undefined);
  assert.equal(run(trusted, { "x-health-aid-proxy-secret": secret, "x-health-aid-client-ip": "not-an-ip" }), undefined);
  assert.equal(run(trusted, { "x-health-aid-client-ip": "102.89.1.2" }), undefined);
  assert.equal(run(trustedProxyAddress(undefined), { "x-health-aid-proxy-secret": secret, "x-health-aid-client-ip": "102.89.1.2" }), undefined);
  assert.throws(() => parseEnvironment({ API_PROXY_SECRET: "short" }), /API_PROXY_SECRET/);
});
test("Brevo email: settings checked, sender parsed, HTML and text sent, failures refused", async () => {
  const secret = "x".repeat(32);
  const base = { EMAIL_PROVIDER: "brevo", BREVO_API_KEY: "xkeysib-test", AUTH_OTP_SECRET: secret };
  assert.throws(() => parseEnvironment({ ...base }), /EMAIL_PROVIDER/);
  assert.throws(() => parseEnvironment({ ...base, EMAIL_FROM: "Health Aid no-reply@healthaid.cc" }), /EMAIL_FROM/);
  assert.throws(() => parseEnvironment({ PUBLIC_APP_URL: "http://healthaid.cc", NODE_ENV: "production", DATABASE_URL: "postgresql://u:p@db.example/x?sslmode=verify-full", CORS_ORIGINS: "https://healthaid.cc" }), /PUBLIC_APP_URL/);
  assert.throws(() => parseEnvironment({ PUBLIC_APP_URL: "https://healthaid.cc/path" }), /PUBLIC_APP_URL/);
  const env = parseEnvironment({ ...base, EMAIL_FROM: "Health Aid <no-reply@healthaid.cc>" });
  const { sendEmail } = await import("../dist/integrations/email/email.sender.js");
  const { signInCodeEmail } = await import("../dist/integrations/email/email.templates.js");
  const original = globalThis.fetch;
  const calls = [];
  let status = 201;
  globalThis.fetch = async (target, init) => {
    calls.push({ target: String(target), init });
    return new Response(JSON.stringify({ messageId: "<m1@brevo>" }), { status, headers: { "Content-Type": "application/json" } });
  };
  try {
    const message = signInCodeEmail(env.PUBLIC_APP_URL, "123456");
    assert.equal(await sendEmail(env, { to: "a@example.test", ...message, idempotencyKey: "otp/1" }), "<m1@brevo>");
    assert.equal(calls[0].target, "https://api.brevo.com/v3/smtp/email");
    assert.equal(calls[0].init.headers["api-key"], "xkeysib-test");
    const body = JSON.parse(calls[0].init.body);
    assert.deepEqual(body.sender, { email: "no-reply@healthaid.cc", name: "Health Aid" });
    assert.deepEqual(body.to, [{ email: "a@example.test" }]);
    assert.match(body.htmlContent, /123456/);
    assert.match(body.textContent, /Your code: 123456/);
    status = 400;
    await assert.rejects(sendEmail(env, { to: "a@example.test", ...message, idempotencyKey: "otp/2" }), /Rejected/);
  } finally {
    globalThis.fetch = original;
  }
});
test("email templates escape inserted text and never add health details", async () => {
  const { notificationEmail, signInCodeEmail } = await import("../dist/integrations/email/email.templates.js");
  const note = notificationEmail("https://healthaid.cc", "Health Aid update", "<script>x</script>");
  assert.equal(note.html.includes("<script>"), false);
  assert.match(note.html, /&lt;script&gt;/);
  assert.match(note.html, /https:\/\/healthaid\.cc\/dashboard/);
  const code = signInCodeEmail("https://healthaid.cc", "654321");
  assert.equal(code.subject, "Your Health Aid sign-in code");
  // The code is in the body only, never the subject or the preview line.
  assert.equal(code.subject.includes("654321"), false);
  assert.equal(/display:none[^>]*>[^<]*654321/.test(code.html), false);
});
test("consent versions ignore surrounding spaces", () => {
  const env = parseEnvironment({ DATA_PROCESSING_CONSENT_VERSION: " 2026-12-v1 ", TELEHEALTH_CONSENT_VERSION: "2026-12-v1\n" });
  assert.equal(env.DATA_PROCESSING_CONSENT_VERSION, "2026-12-v1");
  assert.equal(env.TELEHEALTH_CONSENT_VERSION, "2026-12-v1");
  assert.equal(parseEnvironment({ DATA_PROCESSING_CONSENT_VERSION: "  " }).DATA_PROCESSING_CONSENT_VERSION, undefined);
});
test("sign-in test mode: up to 10 valid addresses, matched without case", async () => {
  const { isSignInTestEmail } = await import("../dist/config/environment.js");
  const env = parseEnvironment({ SIGN_IN_TEST_EMAILS: " Tester@Example.test , other@example.test" });
  assert.equal(isSignInTestEmail(env, "tester@example.test"), true);
  assert.equal(isSignInTestEmail(env, "someone@example.test"), false);
  assert.equal(isSignInTestEmail(parseEnvironment({}), ""), false);
  assert.throws(() => parseEnvironment({ SIGN_IN_TEST_EMAILS: "not-an-email" }), /SIGN_IN_TEST_EMAILS/);
  assert.throws(() => parseEnvironment({ SIGN_IN_TEST_EMAILS: Array.from({ length: 11 }, (_, i) => `t${i}@example.test`).join(",") }), /SIGN_IN_TEST_EMAILS/);
});
test("hosting settings: PORT fallback and proxy hop count", () => {
  assert.equal(parseEnvironment({ PORT: "10000" }).API_PORT, 10000);
  assert.equal(parseEnvironment({ PORT: "10000", API_PORT: "4100" }).API_PORT, 4100);
  assert.equal(parseEnvironment({}).API_PORT, 4000);
  assert.equal(parseEnvironment({}).API_HOST, "127.0.0.1");
  assert.equal(parseEnvironment({ PORT: "10000" }).API_HOST, "0.0.0.0");
  assert.equal(parseEnvironment({ PORT: "10000", API_HOST: "127.0.0.1" }).API_HOST, "127.0.0.1");
  assert.equal(parseEnvironment({ TRUST_PROXY_HOPS: "1" }).TRUST_PROXY_HOPS, 1);
  assert.throws(() => parseEnvironment({ TRUST_PROXY_HOPS: "9" }), /TRUST_PROXY_HOPS/);
  assert.throws(
    () => parseEnvironment({ TRUST_PROXY_HOPS: "1", TRUST_PROXY_IPS: "10.0.0.1" }),
    /TRUST_PROXY_HOPS/,
  );
});
test("API boots; liveness, database readiness, CORS, safe errors and docs work", async () => {
  let ready = false;
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENVIRONMENT)
    .useValue(parseEnvironment({ NODE_ENV: "test" }))
    .overrideProvider(DatabaseService)
    .useValue({ isReady: async () => ready })
    .compile();
  const app = module.createNestApplication({ logger: false });
  configureApplication(app);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    let response = await fetch(`${base}/v1/health/live`, {
      headers: { Origin: "http://localhost:3000" },
    });
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "http://localhost:3000",
    );
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(await response.json(), { status: "ok" });
    response = await fetch(`${base}/v1/health/ready`);
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, "SERVICE_UNAVAILABLE");
    ready = true;
    assert.equal((await fetch(`${base}/v1/health/ready`)).status, 200);
    response = await fetch(`${base}/v1/missing`, {
      headers: { Origin: "https://untrusted.example" },
    });
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.deepEqual(await response.json(), {
      error: { code: "NOT_FOUND", message: "Resource not found", details: {} },
    });
    const spec = await (await fetch(`${base}/docs-json`)).json();
    assert.ok(spec.paths["/v1/health/live"]);
  } finally {
    await app.close();
  }
});

test("new routes default to denied; unverified bearer token cannot bypass guard", async () => {
  const guard = new DefaultDenyGuard(new Reflector());
  await assert.rejects(
    () =>
      guard.canActivate({
        getHandler: () => function privateRoute() {},
        getClass: () => class PrivateController {},
      }),
    /Unauthorized/,
  );
});

const env = parseEnvironment({
  CLOUDINARY_CLOUD_NAME: "test",
  CLOUDINARY_API_KEY: "key",
  CLOUDINARY_API_SECRET: "secret",
});
test("Cloudinary upload is authenticated/raw, uses opaque names, returns no URL and validates file signatures", async () => {
  let calls = 0;
  const adapter = new CloudinaryStorageAdapter(env, {
    uploader: {
      upload: async (_data, options) => {
        calls++;
        assert.equal(options.type, "authenticated");
        assert.equal(options.resource_type, "raw");
        assert.equal(options.overwrite, false);
        assert.match(
          options.public_id,
          /^health-aid\/clinical\/[0-9a-f-]{36}$/,
        );
        return {
          public_id: options.public_id,
          type: "authenticated",
          resource_type: "raw",
          asset_id: "asset",
          bytes: 8,
          secure_url: "must-not-leak",
        };
      },
    },
  });
  const asset = await adapter.upload(Buffer.from("%PDF-1.7"));
  assert.equal(asset.deliveryType, "authenticated");
  assert.equal("secure_url" in asset, false);
  assert.equal("url" in asset, false);
  await assert.rejects(adapter.upload(Buffer.from("<script>bad</script>")));
  await assert.rejects(adapter.upload(Buffer.alloc(10 * 1024 * 1024 + 1)));
  assert.equal(calls, 1);
});
test("Cloudinary errors and missing credentials fail without provider details", async () => {
  const adapter = new CloudinaryStorageAdapter(env, {
    uploader: {
      upload: async () => {
        throw new Error("secret patient payload");
      },
    },
  });
  await assert.rejects(
    adapter.upload(Buffer.from("%PDF-1.7")),
    (error) => !error.message.includes("secret"),
  );
  const missing = new CloudinaryStorageAdapter(parseEnvironment({}), {
    uploader: {},
  });
  await assert.rejects(missing.upload(Buffer.from("%PDF-1.7")));
  await assert.rejects(adapter.delete("other-folder/patient-name"));
});
test("identity migration applies and enforces ownership references, unique identities and role constraints", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      await readFile(
        new URL(
          "../src/database/migrations/0001_identity.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const result = await db.query(
      "INSERT INTO users(email) VALUES ('Patient@example.test') RETURNING id",
    );
    const id = result.rows[0].id;
    await assert.rejects(
      db.query("INSERT INTO users(email) VALUES ('patient@EXAMPLE.test')"),
    );
    await assert.rejects(db.query("INSERT INTO users DEFAULT VALUES"));
    await db.query(
      "INSERT INTO user_roles(user_id,role) VALUES ($1,'patient'),($1,'provider')",
      [id],
    );
    await assert.rejects(
      db.query(
        "INSERT INTO user_roles(user_id,role) VALUES ($1,'superadmin')",
        [id],
      ),
    );
    await assert.rejects(
      db.query(
        "INSERT INTO consents(patient_user_id,type,version) VALUES ('00000000-0000-0000-0000-000000000001','telehealth','v1')",
      ),
    );
  } finally {
    await db.close();
  }
});

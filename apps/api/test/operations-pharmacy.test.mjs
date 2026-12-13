import { NotificationsService } from "../dist/modules/notifications/notifications.service.js";
import { NOTIFICATION_TRANSPORT } from "../dist/integrations/notifications/notification.transport.js";
import { AuthRepository } from "../dist/modules/auth/auth.repository.js";
import { PharmacyService } from "../dist/modules/pharmacy/pharmacy.service.js";
import { STORAGE } from "../dist/integrations/storage/storage.port.js";
import { FILE_SCANNER } from "../dist/integrations/storage/file-scanner.js";
import { PAYMENT_GATEWAY } from "../dist/integrations/payments/payment.gateway.js";
import { PaymentsRepository } from "../dist/modules/payments/payments.repository.js";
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
import { DatabaseService } from "../dist/database/database.service.js";
import { ENVIRONMENT, parseEnvironment } from "../dist/config/environment.js";
import { configureApplication } from "../dist/bootstrap.js";
import { VIDEO } from "../dist/integrations/video/video.adapter.js";
test("notifications, support, admin and pharmacy", async (t) => {
  const deliveries = [];
  let deliveryFailure = false;
  const assets = new Map();
  const verified = new Map();
  const leases = [],
    closed = [];
  const db = new PGlite();
  for (const file of [
    "0001_identity.sql",
    "0002_email_auth.sql",
    "0003_authorization.sql",
    "0004_profiles.sql",
    "0005_directory.sql",
    "0006_catalogue_bookings.sql",
    "0007_telehealth_clinical.sql",
    "0008_safeguards_finance_files.sql",
    "0009_operations_pharmacy.sql",
    "0010_care_wallet_logistics.sql",
    "0011_specialties_equipment_scale_ai.sql",
    "0012_service_ratings.sql",
    "0013_email_notifications_default.sql",
    "0014_staff_passkeys.sql",
    "0015_refunds_disputes.sql",
    "0016_wallet_topup_provider.sql",
    "0017_equipment_categories_hygiene.sql",
    "0018_hygiene_payment.sql",
  ])
    await db.exec(
      await readFile(
        new URL(`../src/database/migrations/${file}`, import.meta.url),
        "utf8",
      ),
    );
  const actors = {};
  for (const [name, role] of [
    ["admin", "admin"],
    ["finance2", "admin"],
    ["patient", "patient"],
    ["other", "patient"],
    ["provider", "provider"],
    ["manager", "facility_admin"],
  ]) {
    const userId = randomUUID();
    actors[name] = {
      userId,
      roles: [role],
      email: `${name}@example.test`,
      mfaVerified: role !== "patient",
      sessionId: randomUUID(),
    };
    await db.query(
      `INSERT INTO users(id,email,status) VALUES($1,$2,'active')`,
      [userId, actors[name].email],
    );
    await db.query("INSERT INTO user_roles(user_id,role) VALUES($1,$2)", [
      userId,
      role,
    ]);
    if (role === "patient") {
      await db.query(
        `INSERT INTO user_profiles(user_id,first_name,last_name,contact_phone) VALUES($1,'Test','Patient','+2348012345678')`,
        [userId],
      );
      await db.query(
        `INSERT INTO consents(patient_user_id,type,version) VALUES($1,'data_processing','test-v1')`,
        [userId],
      );
    }
  }
  const org = randomUUID(),
    provider = randomUUID();
  await db.query(
    `INSERT INTO organizations(id,name) VALUES($1,'Test Clinic')`,
    [org],
  );
  await db.query(
    `INSERT INTO partner_profiles(organization_id,category,description,address,city,state,country_code,contact_email,contact_phone,registration_number,status,verification_expires_at)
 VALUES($1,'clinic','Test clinic','Test street','Lagos','Lagos','NG','test@example.test','+2348012345678','PRIVATE-REG','verified','2099-01-01')`,
    [org],
  );
  await db.query(
    `INSERT INTO provider_profiles(id,user_id,display_name,biography,specialty,languages,employment_type,licence_number,licensing_body,jurisdiction,licence_expires_on,status,verification_expires_at)
 VALUES($1,$2,'Test Doctor','Test biography','Primary care',ARRAY['English'],'independent','PRIVATE-LICENCE','Test council','NG','2099-12-31','verified','2099-01-01')`,
    [provider, actors.provider.userId],
  );
  await db.query(
    "INSERT INTO organization_memberships(organization_id,user_id) VALUES($1,$2)",
    [org, actors.provider.userId],
  );
  await db.query(
    `INSERT INTO organization_membership_roles(organization_id,user_id,role) VALUES($1,$2,'provider')`,
    [org, actors.provider.userId],
  );
  // PGlite has a single connection: serialize transaction clients for concurrent HTTP requests.
  let queue = Promise.resolve();
  const query = (sql, values) => db.query(sql, values);
  const pool = {
    query,
    connect: async () => {
      const previous = queue;
      let release;
      queue = new Promise((resolve) => {
        release = resolve;
      });
      await previous;
      return { query, release };
    },
  };
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENVIRONMENT)
    .useValue(
      parseEnvironment({
        NODE_ENV: "test",
        AUTH_OTP_SECRET: "synthetic-test-secret-32-characters-long",
        DATA_PROCESSING_CONSENT_VERSION: "test-v1",
        TELEHEALTH_CONSENT_VERSION: "tele-v1",
      }),
    )
    .overrideProvider(DatabaseService)
    .useValue({ pool })
    .overrideProvider(AuthService)
    .useValue({
      adminStatus: (...args) =>
        new AuthRepository({ pool }).adminStatus(...args),
      adminUsers: (...args) => new AuthRepository({ pool }).adminUsers(...args),
      authenticate: async (token) => {
        if (!actors[token]) throw new UnauthorizedException();
        if (
          (
            await db.query("SELECT status FROM users WHERE id=$1", [
              actors[token].userId,
            ])
          ).rows[0].status !== "active"
        )
          throw new UnauthorizedException();
        return actors[token];
      },
    })
    .overrideProvider(NOTIFICATION_TRANSPORT)
    .useValue({
      send: async (channel, target, id) => {
        if (deliveryFailure) throw new Error("synthetic");
        deliveries.push({ channel, target, id });
        return "accepted-" + id;
      },
    })
    .overrideProvider(STORAGE)
    .useValue({
      upload: async (bytes, id) => {
        assets.set(id, bytes);
        return { publicId: id, bytes: bytes.length };
      },
      read: async (id) => {
        if (!assets.has(id)) throw new Error();
        return assets.get(id);
      },
      delete: async (id) => {
        assets.delete(id);
      },
    })
    .overrideProvider(FILE_SCANNER)
    .useValue({
      scan: async () => ({ clean: true, reference: "synthetic-scan" }),
    })
    .overrideProvider(PAYMENT_GATEWAY)
    .useValue({
      checkout: async (provider, p) => `https://checkout.paystack.com/${p.id}`,
      verify: async (provider, ref) => {
        if (!verified.has(ref)) throw new Error();
        return verified.get(ref);
      },
      webhook: (provider, raw) => JSON.parse(raw.toString()),
    })
    .overrideProvider(VIDEO)
    .useValue({
      lease: async (input) => {
        leases.push(input);
        return {
          url: "https://synthetic.daily.co/room",
          token: "synthetic-token",
          expiresAt: input.expiresAt,
        };
      },
      close: async (room) => {
        closed.push(room);
      },
    })
    .compile();

  const app = module.createNestApplication({ logger: false, rawBody: true });
  configureApplication(app);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    const call = async (path, method = "GET", body, token) => {
      const response = await fetch(`${base}/v1${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: response.status,
        body: response.status === 204 ? null : await response.json(),
      };
    };

    await db.query("UPDATE users SET email_verified_at=now()");
    await db.query(
      "UPDATE partner_profiles SET category='pharmacy' WHERE organization_id=$1",
      [org],
    );
    await db.query(
      "INSERT INTO organization_memberships(organization_id,user_id) VALUES($1,$2)",
      [org, actors.manager.userId],
    );
    await db.query(
      "INSERT INTO organization_membership_roles(organization_id,user_id,role) VALUES($1,$2,'facility_admin')",
      [org, actors.manager.userId],
    );
    await t.test(
      "notifications deduplicate, respect preferences and keep content generic",
      async () => {
        const svc = app.get(NotificationsService);
        for (let i = 0; i < 2; i++)
          await svc.enqueue(
            { query },
            actors.patient.userId,
            "synthetic-event",
          );
        const inbox = await call("/notifications", "GET", undefined, "patient");
        assert.equal(inbox.body.items.length, 1);
        assert.equal(inbox.body.items[0].body, "Sign in to view your update.");
        assert.equal(
          (
            await call(
              "/notifications/" + inbox.body.items[0].id + "/read",
              "POST",
              {},
              "other",
            )
          ).status,
          404,
        );
        assert.equal(
          (
            await call(
              "/notifications/" + inbox.body.items[0].id + "/read",
              "POST",
              {},
              "patient",
            )
          ).status,
          201,
        );
        // Email is on by default, even before the patient opens their settings.
        const first = await svc.process();
        assert.equal(first.accepted, 1);
        assert.equal(first.skipped, 2);
        assert.equal(deliveries.length, 1);
        assert.equal(deliveries[0].channel, "email");
        await call("/notifications/preferences", "GET", undefined, "patient");
        assert.equal(
          (
            await call(
              "/notifications/preferences",
              "PUT",
              { version: 1, email: true, sms: true, push: false },
              "patient",
            )
          ).status,
          200,
        );
        await svc.enqueue({ query }, actors.patient.userId, "second-event");
        const sent = await svc.process();
        assert.equal(sent.accepted, 1);
        assert.equal(sent.skipped, 2);
        assert.equal(deliveries[0].channel, "email");
        await svc.enqueue({ query }, actors.patient.userId, "third-event");
        deliveryFailure = true;
        assert.equal((await svc.process()).failed, 1);
        assert.equal((await svc.process()).failed, 0);
        deliveryFailure = false;
        assert.equal(
          (
            await call(
              "/notifications/push-subscriptions",
              "POST",
              {
                endpoint: "https://localhost/private",
                p256dh: "a".repeat(87),
                auth: "b".repeat(22),
              },
              "patient",
            )
          ).status,
          400,
        );
      },
    );
    await t.test(
      "ticket ownership, explicit staff claim, durable chat and versioned resolution",
      async () => {
        const dto = {
          requestKey: randomUUID(),
          category: "payment",
          subject: "Synthetic issue",
          message: "Synthetic private support message",
        };
        const ticket = await call("/support/tickets", "POST", dto, "patient");
        assert.equal(ticket.status, 201);
        const id = ticket.body.id;
        assert.equal(
          (await call("/support/tickets", "POST", dto, "patient")).body.id,
          id,
        );
        assert.equal(
          (
            await call(
              `/support/tickets/${id}/messages`,
              "GET",
              undefined,
              "other",
            )
          ).status,
          404,
        );
        assert.equal(
          (
            await call(
              `/admin/support/tickets/${id}/messages`,
              "GET",
              undefined,
              "admin",
            )
          ).status,
          403,
        );
        const queue = await call(
          "/admin/support/tickets",
          "GET",
          undefined,
          "admin",
        );
        assert.equal(queue.body.items[0].subject, undefined);
        assert.equal(
          (
            await call(
              `/admin/support/tickets/${id}/actions`,
              "POST",
              { version: 1, action: "claim", evidenceReference: "case-claim" },
              "admin",
            )
          ).status,
          201,
        );
        const m = {
          requestKey: randomUUID(),
          body: "Synthetic staff response",
        };
        const reply = await call(
          `/admin/support/tickets/${id}/messages`,
          "POST",
          m,
          "admin",
        );
        assert.equal(reply.status, 201);
        assert.equal(
          (
            await call(
              `/admin/support/tickets/${id}/messages`,
              "POST",
              m,
              "admin",
            )
          ).body.id,
          reply.body.id,
        );
        assert.equal(
          (
            await call(
              `/admin/support/tickets/${id}/messages`,
              "GET",
              undefined,
              "finance2",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              `/admin/support/tickets/${id}/actions`,
              "POST",
              {
                version: 2,
                action: "resolve",
                evidenceReference: "case-resolved",
              },
              "admin",
            )
          ).status,
          201,
        );
        assert.equal(
          (
            await call(
              `/support/tickets/${id}/messages`,
              "POST",
              { requestKey: randomUUID(), body: "late" },
              "patient",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/support/tickets/${id}/actions`,
              "POST",
              {
                version: 3,
                action: "reopen",
                evidenceReference: "case-reopen",
              },
              "patient",
            )
          ).status,
          201,
        );
      },
    );
    await t.test(
      "help articles publish explicitly and are plain text",
      async () => {
        const draft = await call(
          "/admin/support/articles",
          "POST",
          {
            title: "Synthetic FAQ",
            body: "Synthetic guidance",
            published: false,
          },
          "admin",
        );
        assert.equal(draft.status, 201);
        assert.equal((await call("/help")).body.items.length, 0);
        assert.equal(
          (
            await call(
              "/admin/support/articles/" + draft.body.id,
              "PUT",
              {
                title: "Synthetic FAQ",
                body: "Synthetic guidance",
                published: true,
                version: 1,
              },
              "admin",
            )
          ).status,
          200,
        );
        assert.equal((await call("/help")).body.items.length, 1);
      },
    );
    let product, order;
    const prefix = "/pharmacy/partners/" + org;
    await t.test(
      "pharmacy stock reservations, restricted products and cancellation",
      async () => {
        const dto = {
          sku: "OTC-1",
          name: "Synthetic product",
          strength: "Synthetic strength",
          prescriptionRequired: false,
          restricted: false,
          coldChain: false,
          priceMinor: 1000,
          stock: 5,
          active: true,
        };
        const p = await call(prefix + "/products", "POST", dto, "manager");
        assert.equal(p.status, 201);
        product = p.body;
        // The public catalogue names the pharmacy each product comes from.
        const listed = (await call("/pharmacy/catalogue")).body.items.find((item) => item.id === product.id);
        assert.equal(listed.pharmacy_name, "Test Clinic");
        assert.equal(listed.pharmacy_city, "Lagos");
        const body = {
          organizationId: org,
          requestKey: randomUUID(),
          mode: "pickup",
          items: [{ productId: product.id, quantity: 2 }],
        };
        const placed = await call("/pharmacy/orders", "POST", body, "patient");
        assert.equal(placed.status, 201);
        order = placed.body;
        assert.equal(
          (await call("/pharmacy/orders", "POST", body, "patient")).body.id,
          order.id,
        );
        assert.equal(
          (
            await db.query("SELECT stock FROM pharmacy_products WHERE id=$1", [
              product.id,
            ])
          ).rows[0].stock,
          3,
        );
        assert.equal(
          (
            await call(
              "/pharmacy/orders/" + order.id,
              "GET",
              undefined,
              "other",
            )
          ).status,
          404,
        );
        const prescription = await call(
          prefix + "/products",
          "POST",
          { ...dto, sku: "RX-1", prescriptionRequired: true },
          "manager",
        );
        assert.equal(
          (
            await call(
              "/pharmacy/orders",
              "POST",
              {
                ...body,
                requestKey: randomUUID(),
                items: [{ productId: prescription.body.id, quantity: 1 }],
              },
              "patient",
            )
          ).status,
          403,
        );
        const restricted = await call(
          prefix + "/products",
          "POST",
          { ...dto, sku: "BLOCKED", restricted: true },
          "manager",
        );
        assert.equal(
          (
            await call(
              "/pharmacy/orders",
              "POST",
              {
                ...body,
                requestKey: randomUUID(),
                items: [{ productId: restricted.body.id, quantity: 1 }],
              },
              "patient",
            )
          ).status,
          409,
        );
        const cancel = await call(
          "/pharmacy/orders",
          "POST",
          {
            ...body,
            requestKey: randomUUID(),
            items: [{ productId: product.id, quantity: 1 }],
          },
          "other",
        );
        assert.equal(
          (
            await call(
              "/pharmacy/orders/" + cancel.body.id + "/transition",
              "POST",
              {
                version: 1,
                action: "cancel",
                evidenceReference: "user-cancelled",
              },
              "other",
            )
          ).status,
          201,
        );
        assert.equal(
          (
            await db.query("SELECT stock FROM pharmacy_products WHERE id=$1", [
              product.id,
            ])
          ).rows[0].stock,
          3,
        );
      },
    );
    await t.test(
      "pharmacist licence, manual checks and verified payments gate dispensing",
      async () => {
        const dto = {
          version: 1,
          action: "verify",
          evidenceReference: "review-evidence",
          allergyCheckCompleted: true,
          interactionCheckCompleted: true,
          prescriptionValidityChecked: true,
        };
        assert.equal(
          (
            await call(
              prefix + "/orders/" + order.id + "/review",
              "POST",
              dto,
              "provider",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              "/pharmacy/admin/" + org + "/pharmacists",
              "POST",
              {
                userId: actors.provider.userId,
                enabled: true,
                licenceReference: "synthetic-pharmacist-licence",
                expiresAt: "2099-01-01T00:00:00Z",
              },
              "admin",
            )
          ).status,
          201,
        );
        assert.equal(
          (
            await call(
              prefix + "/orders/" + order.id + "/review",
              "POST",
              { ...dto, allergyCheckCompleted: false },
              "provider",
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await call(
              prefix + "/orders/" + order.id + "/review",
              "POST",
              dto,
              "provider",
            )
          ).status,
          201,
        );
        const transition = (action, version) =>
          call(
            prefix + "/orders/" + order.id + "/transition",
            "POST",
            { action, version, evidenceReference: "synthetic-handoff" },
            "provider",
          );
        assert.equal((await transition("ready", 2)).status, 403);
        await call(
          "/admin/finance/policies",
          "POST",
          {
            commissionBps: 1000,
            settlementDelayDays: 0,
            evidenceReference: "approved-policy",
          },
          "admin",
        );
        const checkout = await call(
          "/payments/checkout",
          "POST",
          {
            pharmacyOrderId: order.id,
            idempotencyKey: randomUUID(),
            provider: "paystack",
          },
          "patient",
        );
        assert.equal(checkout.status, 201);
        verified.set(checkout.body.id, {
          reference: checkout.body.id,
          externalId: "pharmacy-payment",
          amount: 2000,
          currency: "NGN",
          paid: true,
          reversed: false,
        });
        await call("/payments/webhooks/paystack", "POST", {
          id: "pharmacy-paid",
          type: "charge.success",
          reference: checkout.body.id,
        });
        assert.equal(
          (await app.get(PaymentsRepository).processEvents()).processed,
          1,
        );
        assert.equal((await transition("ready", 3)).status, 201);
        assert.equal((await transition("dispatch", 4)).status, 409);
        assert.equal((await transition("complete", 4)).status, 201);
        const settlement = (
          await db.query("SELECT * FROM settlements WHERE payment_id=$1", [
            checkout.body.id,
          ])
        ).rows[0];
        assert.equal(settlement.net_minor, 1800);
        assert.equal((await app.get(PharmacyService).expire()).expired, 0);
      },
    );
    await t.test(
      "audited suspension revokes sessions without an admin self-bypass",
      async () => {
        const dto = {
          status: "suspended",
          evidenceReference: "synthetic-account-review",
        };
        assert.equal(
          (
            await call(
              "/admin/operations/users/" + actors.admin.userId + "/status",
              "POST",
              dto,
              "admin",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              "/admin/operations/users/" + actors.other.userId + "/status",
              "POST",
              dto,
              "admin",
            )
          ).status,
          201,
        );
        assert.equal(
          (await call("/notifications", "GET", undefined, "other")).status,
          401,
        );
        assert.equal(
          (await call("/admin/operations/audit", "GET", undefined, "admin"))
            .status,
          200,
        );
        assert.equal(
          (
            await call(
              "/admin/operations/users/" + actors.other.userId + "/status",
              "POST",
              { ...dto, status: "active" },
              "admin",
            )
          ).status,
          201,
        );
      },
    );
    await t.test(
      "admins find one account by email and issue staff setup codes",
      async () => {
        const found = await call(
          "/admin/operations/users/find?email=" + encodeURIComponent("PROVIDER@example.test"),
          "GET",
          undefined,
          "admin",
        );
        assert.equal(found.status, 200);
        assert.deepEqual(
          { id: found.body.id, roles: found.body.roles },
          { id: actors.provider.userId, roles: ["provider"] },
        );
        assert.equal(
          (
            await call(
              "/admin/operations/users/find?email=nobody%40example.test",
              "GET",
              undefined,
              "admin",
            )
          ).status,
          404,
        );
        assert.equal(
          (
            await call(
              "/admin/operations/users/find?email=other%40example.test",
              "GET",
              undefined,
              "provider",
            )
          ).status,
          403,
        );
        const staff = await call("/admin/operations/staff", "GET", undefined, "admin");
        assert.equal(staff.status, 200);
        const emails = staff.body.items.map((item) => item.email);
        assert.ok(emails.includes("provider@example.test"));
        assert.ok(!emails.includes("patient@example.test"));
        const issue = (id, token = "admin", replace = false) =>
          call(
            `/admin/operations/staff/${id}/setup-code`,
            "POST",
            { replace, evidenceReference: "synthetic-staff-onboarding" },
            token,
          );
        // Not for patients, yourself, other admins, or by non-admins.
        assert.equal((await issue(actors.patient.userId)).status, 404);
        assert.equal((await issue(actors.admin.userId)).status, 403);
        assert.equal((await issue(actors.finance2.userId)).status, 403);
        assert.equal((await issue(actors.manager.userId, "provider")).status, 403);
        const issued = await issue(actors.provider.userId, "admin", true);
        assert.equal(issued.status, 201);
        assert.match(issued.body.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{2}$/);
        const stored = (
          await db.query(
            "SELECT code_hash,created_by FROM staff_setup_codes WHERE user_id=$1",
            [actors.provider.userId],
          )
        ).rows[0];
        assert.notEqual(stored.code_hash, issued.body.code);
        assert.equal(stored.created_by, `admin:${actors.admin.userId}`);
        const after = await call("/admin/operations/staff", "GET", undefined, "admin");
        assert.ok(
          after.body.items.find((item) => item.id === actors.provider.userId)
            .setup_code_expires_at,
        );
        assert.equal(
          (
            await db.query(
              "SELECT count(*)::int AS n FROM admin_actions WHERE target_user_id=$1 AND action='staff_setup_code_replace'",
              [actors.provider.userId],
            )
          ).rows[0].n,
          1,
        );
      },
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("notification transports use discreet content and validate provider acceptance", async () => {
  const { NotificationHttpTransport } =
    await import("../dist/integrations/notifications/notification.transport.js");
  const original = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ id: "email-accepted" }), {
        status: 200,
      });
    };
    const email = new NotificationHttpTransport(
      parseEnvironment({
        EMAIL_PROVIDER: "resend",
        RESEND_API_KEY: "synthetic",
        EMAIL_FROM: "test@example.test",
        AUTH_OTP_SECRET: "x".repeat(32),
      }),
    );
    assert.equal(
      await email.send("email", "patient@example.test", "job-1"),
      "email-accepted",
    );
    const payload = JSON.parse(calls[0].init.body);
    // Discreet: the generic title and "sign in" message, in the branded template, and nothing else.
    assert.equal(payload.subject, "Health Aid update");
    assert.match(payload.text, /^Health Aid update\n\nSign in to view your update\./);
    assert.match(payload.html, /Sign in to view your update\./);
    assert.equal(
      calls[0].init.headers["Idempotency-Key"],
      "notification/job-1",
    );
    const sms = new NotificationHttpTransport(
      parseEnvironment({
        AFRICAS_TALKING_USERNAME: "sandbox",
        AFRICAS_TALKING_API_KEY: "synthetic",
      }),
    );
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(
        JSON.stringify({
          SMSMessageData: {
            Recipients: [{ statusCode: 101, messageId: "sms-accepted" }],
          },
        }),
        { status: 201 },
      );
    };
    assert.equal(
      await sms.send("sms", "+2348012345678", "job-2"),
      "sms-accepted",
    );
    assert.match(calls[1].url, /api\.sandbox\.africastalking\.com/);
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          SMSMessageData: {
            Recipients: [{ statusCode: 401, messageId: "rejected" }],
          },
        }),
        { status: 201 },
      );
    await assert.rejects(() => sms.send("sms", "+2348012345678", "job-3"));
  } finally {
    globalThis.fetch = original;
  }
});

test("web push uses encrypted payloads, bounded delivery and fixed provider hosts", async () => {
  const { NotificationHttpTransport } =
    await import("../dist/integrations/notifications/notification.transport.js");
  const webpush = await import("web-push");
  const { createECDH, randomBytes } = await import("node:crypto");
  const vapid = webpush.generateVAPIDKeys(),
    ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/synthetic",
    p256dh: ecdh.getPublicKey().toString("base64url"),
    auth: randomBytes(16).toString("base64url"),
  };
  const transport = new NotificationHttpTransport(
    parseEnvironment({
      VAPID_PUBLIC_KEY: vapid.publicKey,
      VAPID_PRIVATE_KEY: vapid.privateKey,
      VAPID_SUBJECT: "mailto:test@example.test",
    }),
  );
  const original = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(null, { status: 201 });
    };
    await transport.send("push", [subscription], "job-1");
    assert.equal(
      calls[0].init.headers["Content-Encoding"] ??
        calls[0].init.headers["content-encoding"],
      "aes128gcm",
    );
    assert.equal(
      Buffer.from(calls[0].init.body).includes(Buffer.from("Sign in")),
      false,
    );
    await assert.rejects(() =>
      transport.send(
        "push",
        [{ ...subscription, endpoint: "https://127.0.0.1/private" }],
        "job-2",
      ),
    );
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = original;
  }
});

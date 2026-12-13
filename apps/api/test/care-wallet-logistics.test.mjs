import { NOTIFICATION_TRANSPORT } from "../dist/integrations/notifications/notification.transport.js";
import { AuthRepository } from "../dist/modules/auth/auth.repository.js";
import { STORAGE } from "../dist/integrations/storage/storage.port.js";
import { FILE_SCANNER } from "../dist/integrations/storage/file-scanner.js";
import { PAYMENT_GATEWAY } from "../dist/integrations/payments/payment.gateway.js";
import "reflect-metadata";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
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
test("diagnostics, preventive services, wallet and logistics", async (t) => {
  const deliveries = [];
  let deliveryFailure = false;
  let scanClean = true;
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
    ["courier", "vendor"],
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
  const env = parseEnvironment({
    NODE_ENV: "test",
    DATA_PROCESSING_CONSENT_VERSION: "test-v1",
    TELEHEALTH_CONSENT_VERSION: "tele-v1",
  });
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENVIRONMENT)
    .useValue(env)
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
        assert.match(id, /^health-aid\/clinical\/[0-9a-f-]{36}$/);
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
      scan: async (content, hash) => {
        assert.equal(hash, createHash("sha256").update(content).digest("hex"));
        return { clean: scanClean, reference: "synthetic-scan" };
      },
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
        body:
          response.status === 204
            ? null
            : response.headers.get("content-type")?.includes("application/json")
              ? await response.json()
              : await response.text(),
      };
    };

    const ok = async (path, method, body, token = "patient") => {
      const r = await call(path, method, body, token);
      assert.ok(
        r.status >= 200 && r.status < 300,
        `${method} ${path}: ${JSON.stringify(r)}`,
      );
      return r.body;
    };
    const fail = async (path, method, body, token = "patient") => {
      const r = await call(path, method, body, token);
      assert.ok(
        [400, 401, 403, 404, 409].includes(r.status),
        `${path}: ${JSON.stringify(r)}`,
      );
      return r;
    };
    let slotIndex = 1;
    const offering = async (kind, mode = "centre", price = 0) => {
      const serviceId = randomUUID();
      await db.query(
        "UPDATE partner_profiles SET category=$2 WHERE organization_id=$1",
        [
          org,
          kind === "laboratory"
            ? "laboratory"
            : kind === "imaging"
              ? "imaging"
              : "clinic",
        ],
      );
      await db.query(
        `INSERT INTO directory_services(id,provider_id,organization_id,name,description,preparation,mode,category,price_minor,currency,duration_minutes,hold_minutes,cancellation_notice_minutes,reschedule_notice_minutes,active) VALUES($1,$2,$3,$4,'Synthetic service','Synthetic preparation','in_person',$5,$6,'NGN',30,30,0,0,true)`,
        [
          serviceId,
          provider,
          org,
          kind,
          kind === "wellness" ? "wellness" : "clinical",
          price,
        ],
      );
      await ok(
        "/diagnostics/admin/offerings",
        "PUT",
        {
          serviceId,
          kind,
          mode,
          instructions: "Synthetic preparation",
          active: true,
        },
        "admin",
      );
      return serviceId;
    };
    const book = async (serviceId, paid = false) => {
      const slot = await ok(
        "/bookings/admin/slots",
        "POST",
        {
          serviceId,
          startsAt: new Date(Date.now() + slotIndex++ * 3600000).toISOString(),
        },
        "admin",
      );
      const held = await ok("/bookings/holds", "POST", {
        slotId: slot.id,
        idempotencyKey: randomUUID(),
      });
      if (!paid)
        return ok(`/bookings/me/${held.id}/confirm`, "POST", {
          version: held.version,
        });
      return held;
    };
    const order = async (booking, home = false) =>
      ok("/diagnostics/orders", "POST", {
        bookingId: booking.id,
        requestKey: randomUUID(),
        consentExpiresAt: new Date(Date.now() + 86400000).toISOString(),
        ...(home ? { address: "Synthetic street 1", area: "Lagos-Ikeja" } : {}),
      });
    await ok(
      "/admin/finance/policies",
      "POST",
      {
        commissionBps: 1000,
        settlementDelayDays: 0,
        evidenceReference: "synthetic-policy",
      },
      "admin",
    );
    let labOrder;
    await t.test(
      "diagnostic catalogue, ownership, draft release, files, corrections and revocation",
      async () => {
        const service = await offering("laboratory");
        const b = await book(service);
        labOrder = await order(b);
        assert.equal(
          (await ok("/diagnostics/catalogue", "GET")).items.length,
          1,
        );
        await fail(
          `/diagnostics/orders/${labOrder.id}`,
          "GET",
          undefined,
          "other",
        );
        await fail(
          `/diagnostics/orders/${labOrder.id}`,
          "GET",
          undefined,
          "admin",
        );
        labOrder = await ok(
          `/diagnostics/orders/${labOrder.id}/receive`,
          "POST",
          { version: 1 },
          "provider",
        );
        const pdf = Buffer.from(
          "%PDF-1.7\nSynthetic diagnostic PDF\n%%EOF",
        ).toString("base64");
        const file = await ok(
          `/diagnostics/orders/${labOrder.id}/files`,
          "POST",
          { requestKey: randomUUID(), purpose: "result", contentBase64: pdf },
          "provider",
        );
        await fail(
          `/diagnostics/orders/${labOrder.id}/files/${file.id}`,
          "GET",
        );
        await fail(
          `/diagnostics/orders/${labOrder.id}/results`,
          "POST",
          { version: 2, report: "critical", values: [], critical: true },
          "provider",
        );
        const result = await ok(
          `/diagnostics/orders/${labOrder.id}/results`,
          "POST",
          {
            version: 2,
            report: "Synthetic report",
            values: [
              {
                code: "test-code",
                value: 5,
                unit: "synthetic-unit",
                referenceRange: "lab-provided",
              },
            ],
            critical: true,
            escalationReference: "clinical-call-acknowledged",
            fileIds: [file.id],
          },
          "provider",
        );
        assert.equal(
          (await ok(`/diagnostics/orders/${labOrder.id}`, "GET")).results
            .length,
          0,
        );
        await ok(
          `/diagnostics/orders/${labOrder.id}/results/${result.id}/release`,
          "POST",
          { version: 3 },
          "provider",
        );
        assert.equal(
          (await ok(`/diagnostics/orders/${labOrder.id}`, "GET")).results
            .length,
          1,
        );
        assert.match(
          await ok(
            `/diagnostics/orders/${labOrder.id}/files/${file.id}`,
            "GET",
          ),
          /Synthetic diagnostic/,
        );
        await fail(
          `/diagnostics/orders/${labOrder.id}/results`,
          "POST",
          { version: 4, report: "Correction", values: [], critical: false },
          "provider",
        );
        const corrected = await ok(
          `/diagnostics/orders/${labOrder.id}/results`,
          "POST",
          {
            version: 4,
            report: "Corrected report",
            values: [],
            critical: false,
            correctionReason: "Corrected transcription",
          },
          "provider",
        );
        await ok(
          `/diagnostics/orders/${labOrder.id}/results/${corrected.id}/release`,
          "POST",
          { version: 5 },
          "provider",
        );
        const history = await ok(`/diagnostics/orders/${labOrder.id}`, "GET");
        assert.deepEqual(
          history.results.map((x) => x.status),
          ["superseded", "released"],
        );
        assert.equal((await ok("/diagnostics/trends", "GET")).items.length, 1);
        await ok(`/diagnostics/orders/${labOrder.id}/consent`, "PUT", {
          version: 6,
          active: false,
        });
        await fail(
          `/diagnostics/orders/${labOrder.id}`,
          "GET",
          undefined,
          "provider",
        );
        assert.equal(
          (await ok(`/diagnostics/orders/${labOrder.id}`, "GET")).results
            .length,
          2,
        );
        await fail(
          `/diagnostics/orders/${labOrder.id}/files/${file.id}`,
          "GET",
          undefined,
          "provider",
        );
      },
    );
    await t.test(
      "preventive records, vaccination details, reminders and separate wellness discovery",
      async () => {
        const service = await offering("vaccination");
        const b = await book(service);
        await db.query(
          "UPDATE appointment_slots SET starts_at=now()-interval '1 hour',ends_at=now()-interval '30 minutes' WHERE id=$1",
          [b.slot_id],
        );
        const r = await ok(
          "/preventive/records",
          "POST",
          {
            bookingId: b.id,
            notes: "Synthetic completed vaccination",
            vaccine: "Test vaccine",
            batch: "TEST-BATCH",
            dose: 1,
            dueAt: new Date(Date.now() + 86400000).toISOString(),
          },
          "provider",
        );
        await fail(
          "/preventive/records",
          "POST",
          { bookingId: b.id, notes: "Duplicate" },
          "provider",
        );
        assert.equal((await ok("/preventive/records", "GET")).items.length, 1);
        assert.equal(
          (await ok("/preventive/records", "GET", undefined, "other")).items
            .length,
          0,
        );
        await offering("wellness");
        assert.equal(
          (await ok("/preventive/catalogue", "GET")).items.some(
            (x) => x.kind === "wellness",
          ),
          false,
        );
        assert.equal((await ok("/preventive/wellness", "GET")).items.length, 1);
        await db.query(
          "UPDATE preventive_records SET due_at=now()-interval '1 minute' WHERE id=$1",
          [r.id],
        );
        const { DiagnosticsService } =
          await import("../dist/modules/diagnostics/diagnostics.service.js");
        assert.equal((await app.get(DiagnosticsService).reminders()).queued, 1);
        assert.equal((await app.get(DiagnosticsService).reminders()).queued, 0);
      },
    );
    let paidBooking, purchase;
    await t.test(
      "wallet defaults disabled; verified topups, immutable ledger, idempotency and atomic spending",
      async () => {
        await fail("/wallet/topups", "POST", {
          requestKey: randomUUID(),
          amountMinor: 10000,
        });
        await ok(
          "/admin/wallet/policies",
          "POST",
          {
            enabled: true,
            maxBalanceMinor: 100000,
            maxTransactionMinor: 50000,
            evidenceReference: "synthetic-approved-rules",
          },
          "admin",
        );
        const key = randomUUID();
        const topup = await ok("/wallet/topups", "POST", {
          requestKey: key,
          amountMinor: 10000,
        });
        assert.equal(
          (
            await ok("/wallet/topups", "POST", {
              requestKey: key,
              amountMinor: 10000,
            })
          ).id,
          topup.id,
        );
        await fail("/wallet/topups", "POST", {
          requestKey: key,
          amountMinor: 20000,
        });
        await fail(`/wallet/topups/${topup.id}`, "GET", undefined, "other");
        verified.set(topup.id, {
          reference: topup.id,
          externalId: "synthetic-topup",
          amount: 10000,
          currency: "NGN",
          paid: true,
          reversed: false,
        });
        await ok(`/wallet/topups/${topup.id}/reconcile`, "POST", {});
        await ok(`/wallet/topups/${topup.id}/reconcile`, "POST", {});
        assert.equal((await ok("/wallet", "GET")).balanceMinor, 10000);
        await assert.rejects(
          db.query(
            "UPDATE wallet_entries SET amount_minor=20000 WHERE user_id=$1",
            [actors.patient.userId],
          ),
        );
        const service = await offering("screening", "centre", 6000);
        paidBooking = await book(service, true);
        const spend = { requestKey: randomUUID(), bookingId: paidBooking.id };
        purchase = await ok("/wallet/purchases", "POST", spend);
        assert.equal(purchase.balanceMinor, 4000);
        assert.equal(
          (await ok("/wallet/purchases", "POST", spend)).paymentId,
          purchase.paymentId,
        );
        assert.equal(
          (await ok(`/bookings/me/${paidBooking.id}`, "GET")).status,
          "confirmed",
        );
        const otherBooking = await book(service, true);
        await fail("/wallet/purchases", "POST", {
          requestKey: randomUUID(),
          bookingId: otherBooking.id,
        });
        assert.equal(
          (await ok(`/bookings/me/${otherBooking.id}`, "GET")).status,
          "held",
        );
        assert.equal(
          (
            await db.query(
              "SELECT count(*) AS n FROM payments WHERE booking_id=$1",
              [otherBooking.id],
            )
          ).rows[0].n,
          0,
        );
        assert.equal(
          (
            await db.query(
              "SELECT count(*) AS n FROM settlements WHERE payment_id=$1",
              [purchase.paymentId],
            )
          ).rows[0].n,
          1,
        );
      },
    );
    await t.test(
      "wallet refund election, dual control promotions and freezes",
      async () => {
        const refund = await ok(
          `/payments/${purchase.paymentId}/refunds`,
          "POST",
          {},
        );
        await fail(`/wallet/refunds/${purchase.paymentId}`, "POST", {});
        await ok(
          `/admin/finance/refunds/${refund.id}/review`,
          "POST",
          {
            status: "approved",
            evidenceReference: "synthetic-refund",
            externalReference: "unused-synthetic",
          },
          "admin",
        );
        await ok(`/wallet/refunds/${purchase.paymentId}`, "POST", {});
        await ok(`/wallet/refunds/${purchase.paymentId}`, "POST", {});
        assert.equal((await ok("/wallet", "GET")).balanceMinor, 10000);
        const promotion = await ok(
          "/admin/wallet/promotions",
          "POST",
          {
            requestKey: randomUUID(),
            userId: actors.patient.userId,
            amountMinor: 1000,
            evidenceReference: "synthetic-promo",
          },
          "admin",
        );
        await fail(
          `/admin/wallet/promotions/${promotion.id}/approve`,
          "POST",
          {},
          "admin",
        );
        await ok(
          `/admin/wallet/promotions/${promotion.id}/approve`,
          "POST",
          {},
          "finance2",
        );
        await ok(
          `/admin/wallet/promotions/${promotion.id}/approve`,
          "POST",
          {},
          "finance2",
        );
        assert.equal((await ok("/wallet", "GET")).balanceMinor, 11000);
        await ok(
          `/admin/wallet/accounts/${actors.patient.userId}/freeze`,
          "PUT",
          { frozen: true, evidenceReference: "synthetic-review" },
          "admin",
        );
        await fail("/wallet/topups", "POST", {
          requestKey: randomUUID(),
          amountMinor: 1000,
        });
        await ok(
          `/admin/wallet/accounts/${actors.patient.userId}/freeze`,
          "PUT",
          { frozen: false, evidenceReference: "synthetic-resolved" },
          "admin",
        );
        const bad = await ok("/wallet/topups", "POST", {
          requestKey: randomUUID(),
          amountMinor: 1000,
        });
        verified.set(bad.id, {
          reference: bad.id,
          externalId: "synthetic-wrong",
          amount: 1,
          currency: "NGN",
          paid: true,
          reversed: false,
        });
        assert.equal(
          (await ok(`/wallet/topups/${bad.id}/reconcile`, "POST", {})).status,
          "review_required",
        );
        assert.equal((await ok("/wallet", "GET")).balanceMinor, 11000);
      },
    );
    await t.test(
      "home collection requires a qualified assigned clinician and records handoff before result release",
      async () => {
        const service = await offering("laboratory", "home");
        const b = await book(service);
        const o = await order(b, true);
        let task = await ok("/logistics/requests", "POST", {
          diagnosticOrderId: o.id,
          area: "Lagos-Ikeja",
        });
        assert.equal(
          (
            await ok("/logistics/requests", "POST", {
              diagnosticOrderId: o.id,
              area: "Lagos-Ikeja",
            })
          ).id,
          task.id,
        );
        let operator = await ok(
          "/admin/logistics/operators",
          "PUT",
          {
            name: "In-house test team",
            kind: "internal",
            ownerUserId: actors.admin.userId,
            areas: ["Lagos-Ikeja"],
            services: ["collection", "delivery"],
            enabled: true,
            evidenceReference: "synthetic-contract",
          },
          "admin",
        );
        operator = await ok(
          "/admin/logistics/operators",
          "PUT",
          {
            id: operator.id,
            version: 1,
            name: "In-house test team",
            kind: "internal",
            ownerUserId: actors.admin.userId,
            areas: ["Lagos-Ikeja"],
            services: ["collection", "delivery"],
            enabled: true,
            evidenceReference: "synthetic-contract",
          },
          "admin",
        );
        for (const [name, clinical] of [
          ["courier", false],
          ["provider", true],
        ])
          await ok(
            `/admin/logistics/operators/${operator.id}/staff`,
            "PUT",
            {
              userId: actors[name].userId,
              clinical,
              enabled: true,
              expiresAt: "2099-01-01T00:00:00Z",
              evidenceReference: "synthetic-qualification",
            },
            "admin",
          );
        await fail(
          `/admin/logistics/tasks/${task.id}/assign`,
          "POST",
          {
            version: 1,
            operatorId: operator.id,
            userId: actors.courier.userId,
            evidenceReference: "bad-assignment",
          },
          "admin",
        );
        task = await ok(
          `/admin/logistics/tasks/${task.id}/assign`,
          "POST",
          {
            version: 1,
            operatorId: operator.id,
            userId: actors.provider.userId,
            evidenceReference: "assigned-qualified",
          },
          "admin",
        );
        await fail(`/logistics/tasks/${task.id}`, "GET", undefined, "courier");
        const detail = await ok(
          `/logistics/tasks/${task.id}`,
          "GET",
          undefined,
          "provider",
        );
        assert.equal(detail.address, "Synthetic street 1");
        assert.equal(detail.patient_user_id, undefined);
        assert.equal(detail.diagnostic_order_id, undefined);
        await fail(
          `/logistics/tasks/${task.id}/transition`,
          "POST",
          {
            version: task.version,
            action: "complete",
            evidenceReference: "too-early",
          },
          "provider",
        );
        for (const action of ["accept", "collect", "complete"])
          task = await ok(
            `/logistics/tasks/${task.id}/transition`,
            "POST",
            {
              version: task.version,
              action,
              evidenceReference: "synthetic-" + action,
            },
            "provider",
          );
        assert.equal(
          (await ok(`/diagnostics/orders/${o.id}`, "GET")).state,
          "received",
        );
        await fail(`/logistics/tasks/${task.id}`, "GET", undefined, "provider");
        assert.equal(
          (await ok(`/logistics/tasks/${task.id}`, "GET")).events.length,
          5,
        );
        const metadata = await ok(
          "/admin/logistics/tasks",
          "GET",
          undefined,
          "admin",
        );
        assert.equal(
          JSON.stringify(metadata).includes("Synthetic street"),
          false,
        );
      },
    );

    await t.test(
      "untrusted diagnostic requests stay quarantined and revoked assignments lose access",
      async () => {
        const service = await offering("laboratory");
        const o = await order(await book(service));
        assert.ok(
          (
            await ok("/diagnostics/assigned", "GET", undefined, "provider")
          ).items.some((x) => x.id === o.id),
        );
        scanClean = false;
        await fail(`/diagnostics/orders/${o.id}/files`, "POST", {
          requestKey: randomUUID(),
          purpose: "request",
          contentBase64: Buffer.from(
            "%PDF-1.7\nSynthetic infected sentinel",
          ).toString("base64"),
        });
        scanClean = true;
        const rejected = (
          await db.query(
            "SELECT id,public_id FROM diagnostic_files WHERE order_id=$1 AND status='rejected'",
            [o.id],
          )
        ).rows[0];
        assert.ok(rejected);
        await fail(`/diagnostics/orders/${o.id}/files/${rejected.id}`, "GET");
        assert.equal(
          (
            await db.query(
              "SELECT count(*) AS n FROM file_deletions WHERE public_id=$1",
              [rejected.public_id],
            )
          ).rows[0].n,
          1,
        );
        await ok(`/diagnostics/orders/${o.id}/consent`, "PUT", {
          version: 1,
          active: false,
        });
        assert.equal(
          (
            await ok("/diagnostics/assigned", "GET", undefined, "provider")
          ).items.some((x) => x.id === o.id),
          false,
        );
      },
    );
    await t.test(
      "external delivery operators are rechecked and pharmacy completion is atomic",
      async () => {
        await db.query(
          "UPDATE partner_profiles SET category='pharmacy' WHERE organization_id=$1",
          [org],
        );
        const po = randomUUID(),
          product = randomUUID(),
          carrier = randomUUID();
        await db.query(
          "INSERT INTO pharmacy_products(id,organization_id,sku,name,strength,prescription_required,restricted,cold_chain,price_minor,stock,active) VALUES($1,$2,'logistics-test','Synthetic product','test',false,false,false,100,1,true)",
          [product, org],
        );
        await db.query(
          "INSERT INTO pharmacy_orders(id,patient_user_id,organization_id,request_key,mode,address,state,total_minor,paid_at) VALUES($1,$2,$3,$4,'delivery','Synthetic delivery street','dispatched',100,now())",
          [po, actors.patient.userId, org, randomUUID()],
        );
        await db.query(
          "INSERT INTO pharmacy_order_items(order_id,product_id,name,strength,quantity,price_minor,prescription_required) VALUES($1,$2,'Synthetic product','test',1,100,false)",
          [po, product],
        );
        await db.query(
          "INSERT INTO organizations(id,name) VALUES($1,'External test carrier')",
          [carrier],
        );
        await db.query(
          "INSERT INTO partner_profiles(organization_id,category,description,address,city,state,country_code,contact_email,contact_phone,registration_number,status,verification_expires_at) VALUES($1,'logistics','Synthetic carrier','Synthetic depot','Lagos','Lagos','NG','carrier@example.test','+2348012345678','TEST-CARRIER','verified','2099-01-01')",
          [carrier],
        );
        const operator = await ok(
          "/admin/logistics/operators",
          "PUT",
          {
            name: "External carrier",
            kind: "partner",
            organizationId: carrier,
            ownerUserId: actors.admin.userId,
            areas: ["Lagos-Ikeja"],
            services: ["delivery"],
            enabled: true,
            evidenceReference: "test-contract",
          },
          "admin",
        );
        await ok(
          `/admin/logistics/operators/${operator.id}/staff`,
          "PUT",
          {
            userId: actors.courier.userId,
            clinical: false,
            enabled: true,
            expiresAt: "2099-01-01T00:00:00Z",
            evidenceReference: "test-staff",
          },
          "admin",
        );
        let task = await ok("/logistics/requests", "POST", {
          pharmacyOrderId: po,
          area: "Lagos-Ikeja",
        });
        task = await ok(
          `/admin/logistics/tasks/${task.id}/assign`,
          "POST",
          {
            version: 1,
            operatorId: operator.id,
            userId: actors.courier.userId,
            evidenceReference: "test-assignment",
          },
          "admin",
        );
        const details = await ok(
          `/logistics/tasks/${task.id}`,
          "GET",
          undefined,
          "courier",
        );
        assert.ok(details.facilityAddress);
        assert.equal(
          JSON.stringify(details).includes("Synthetic product"),
          false,
        );
        await db.query(
          "UPDATE partner_profiles SET status='suspended' WHERE organization_id=$1",
          [carrier],
        );
        await fail(`/logistics/tasks/${task.id}`, "GET", undefined, "courier");
        await db.query(
          "UPDATE partner_profiles SET status='verified' WHERE organization_id=$1",
          [carrier],
        );
        for (const action of ["accept", "collect"])
          task = await ok(
            `/logistics/tasks/${task.id}/transition`,
            "POST",
            {
              version: task.version,
              action,
              evidenceReference: "test-" + action,
            },
            "courier",
          );
        await db.query(
          "UPDATE pharmacy_products SET restricted=true WHERE id=$1",
          [product],
        );
        await fail(
          `/logistics/tasks/${task.id}/transition`,
          "POST",
          {
            version: task.version,
            action: "complete",
            evidenceReference: "blocked-completion",
          },
          "courier",
        );
        await db.query(
          "UPDATE pharmacy_products SET restricted=false WHERE id=$1",
          [product],
        );
        task = await ok(
          `/logistics/tasks/${task.id}/transition`,
          "POST",
          {
            version: task.version,
            action: "complete",
            evidenceReference: "test-proof-of-delivery",
          },
          "courier",
        );
        assert.equal(
          (
            await db.query("SELECT state FROM pharmacy_orders WHERE id=$1", [
              po,
            ])
          ).rows[0].state,
          "completed",
        );
        await fail(
          `/logistics/tasks/${task.id}/transition`,
          "POST",
          {
            version: task.version,
            action: "complete",
            evidenceReference: "duplicate",
          },
          "courier",
        );
      },
    );
    await t.test(
      "competing wallet purchases cannot spend the same balance twice",
      async () => {
        const service = await offering("screening", "centre", 7000);
        const a = await book(service, true),
          b = await book(service, true);
        const results = await Promise.all(
          [a, b].map((booking) =>
            call(
              "/wallet/purchases",
              "POST",
              { requestKey: randomUUID(), bookingId: booking.id },
              "patient",
            ),
          ),
        );
        assert.deepEqual(results.map((x) => x.status).sort(), [201, 409]);
        assert.equal((await ok("/wallet", "GET")).balanceMinor, 4000);
        assert.equal(
          (
            await db.query(
              "SELECT count(*) AS n FROM payments WHERE booking_id=ANY($1::uuid[])",
              [[a.id, b.id]],
            )
          ).rows[0].n,
          1,
        );
      },
    );
    await t.test(
      "wallet reconciliation detects a reversed credit and blocks unfreezing",
      async () => {
        const { WalletService } =
          await import("../dist/modules/wallet/wallet.service.js");
        const credit = (
          await db.query(
            "SELECT * FROM wallet_topups WHERE status='credited' AND provider='paystack' LIMIT 1",
          )
        ).rows[0];
        verified.set(credit.id, {
          reference: credit.id,
          externalId: credit.external_reference,
          amount: credit.amount_minor,
          currency: "NGN",
          paid: false,
          reversed: true,
        });
        const result = await app.get(WalletService).processTopups();
        assert.ok(result.processed >= 1);
        assert.equal((await ok("/wallet", "GET")).frozen, true);
        await fail(
          `/admin/wallet/accounts/${actors.patient.userId}/freeze`,
          "PUT",
          {
            frozen: false,
            evidenceReference: "cannot-clear-unresolved-reversal",
          },
          "admin",
        );
        assert.ok(
          (
            await ok("/admin/wallet/review", "GET", undefined, "admin")
          ).items.some((x) => x.id === credit.id),
        );
        await fail("/wallet/purchases", "POST", {
          requestKey: randomUUID(),
          bookingId: paidBooking.id,
        });
      },
    );
    await t.test(
      "admins read the wallet limits; Whop top-ups are credited from the webhook's payment id",
      async () => {
        const state = await ok(
          "/admin/wallet/policies/current",
          "GET",
          undefined,
          "admin",
        );
        assert.equal(state.policy.enabled, true);
        assert.equal(state.policy.max_balance_minor, 100000);
        assert.equal(state.provider, "paystack");
        assert.equal(state.providerReady, false);
        await fail("/admin/wallet/policies/current", "GET", undefined, "other");
        const { PaymentsRepository } =
          await import("../dist/modules/payments/payments.repository.js");
        const before = (await ok("/wallet", "GET", undefined, "other"))
          .balanceMinor;
        env.WHOP_NGN_ENABLED = "true";
        try {
          assert.equal(
            (
              await ok(
                "/admin/wallet/policies/current",
                "GET",
                undefined,
                "admin",
              )
            ).provider,
            "whop",
          );
          const topup = await ok(
            "/wallet/topups",
            "POST",
            {
              requestKey: randomUUID(),
              amountMinor: 5000,
            },
            "other",
          );
          assert.equal(topup.provider, "whop");
          // No Whop payment id yet: checking it changes nothing.
          assert.equal(
            (
              await ok(
                `/wallet/topups/${topup.id}/reconcile`,
                "POST",
                {},
                "other",
              )
            ).status,
            "pending",
          );
          verified.set("pay_synthetic_topup", {
            reference: topup.id,
            externalId: "pay_synthetic_topup",
            amount: 5000,
            currency: "NGN",
            paid: true,
            reversed: false,
          });
          const hook = await call("/payments/webhooks/whop", "POST", {
            id: "evt_synthetic_topup",
            type: "payment.succeeded",
            reference: "pay_synthetic_topup",
          });
          assert.equal(hook.status, 200);
          await app.get(PaymentsRepository).processEvents();
          assert.equal(
            (
              await ok(
                `/wallet/topups/${topup.id}/reconcile`,
                "POST",
                {},
                "other",
              )
            ).status,
            "credited",
          );
          assert.equal(
            (await ok("/wallet", "GET", undefined, "other")).balanceMinor,
            before + 5000,
          );
        } finally {
          env.WHOP_NGN_ENABLED = "false";
        }
      },
    );
  } finally {
    await app.close();
    await db.close();
  }
});

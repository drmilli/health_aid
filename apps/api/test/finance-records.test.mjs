import { STORAGE } from "../dist/integrations/storage/storage.port.js";
import { FILE_SCANNER } from "../dist/integrations/storage/file-scanner.js";
import {
  PAYMENT_GATEWAY,
  HttpPaymentGateway,
  minorUnits,
} from "../dist/integrations/payments/payment.gateway.js";
import { PaymentsRepository } from "../dist/modules/payments/payments.repository.js";
import { FilesRepository } from "../dist/modules/records/files.repository.js";
import { createHmac } from "node:crypto";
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
test("finance, safeguards and secure record files", async (t) => {
  const assets = new Map();
  const verified = new Map();
  const refundCalls = [];
  let refundMode = "ok";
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
        DATA_PROCESSING_CONSENT_VERSION: "test-v1",
        TELEHEALTH_CONSENT_VERSION: "tele-v1",
      }),
    )
    .overrideProvider(DatabaseService)
    .useValue({ pool })
    .overrideProvider(AuthService)
    .useValue({
      authenticate: async (token) => {
        if (!actors[token]) throw new UnauthorizedException();
        return actors[token];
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
      refund: async (provider, input) => {
        refundCalls.push(input);
        if (refundMode === "fail") throw new Error("synthetic");
        return { id: "R-" + refundCalls.length, status: "pending" };
      },
      refundStatus: async (provider, id) => ({ id, status: "processed" }),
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
    const service = (
      await db.query(
        `INSERT INTO directory_services(provider_id,organization_id,name,description,preparation,mode,category,price_minor,duration_minutes,hold_minutes,cancellation_notice_minutes,reschedule_notice_minutes,active)
   VALUES($1,$2,'Synthetic telehealth','Synthetic service','','telehealth','clinical',0,30,5,0,0,true) RETURNING id`,
        [provider, org],
      )
    ).rows[0].id;

    const form = (
      await call(
        "/telehealth/intake-forms",
        "POST",
        {
          specialty: "Primary care",
          version: "v1",
          fields: [
            { id: "reason", label: "Reason", type: "text", required: true },
          ],
        },
        "admin",
      )
    ).body.id;
    const consultation = (
      await call(
        "/telehealth/consultations",
        "POST",
        {
          serviceId: service,
          requestKey: randomUUID(),
          intakeFormId: form,
          answers: { reason: "Synthetic" },
          consentVersion: "tele-v1",
          accepted: true,
          mode: "chat",
        },
        "patient",
      )
    ).body.id;
    const transition = (action, version) =>
      call(
        `/telehealth/consultations/${consultation}/transition`,
        "POST",
        { action, version },
        "provider",
      );
    assert.equal((await transition("claim", 1)).status, 201);
    assert.equal((await transition("start", 2)).status, 201);
    const safety = `/clinical/safeguards/consultations/${consultation}`;
    await t.test(
      "configured screening, scoped escalation and resolution gate",
      async () => {
        const protocol = await call(
          "/clinical/safeguards/protocols",
          "POST",
          {
            specialty: "Primary care",
            version: "v1",
            questions: [
              {
                id: "concern",
                label: "Approved question",
                type: "boolean",
                required: true,
              },
            ],
            instructions: "Synthetic approved protocol",
            emergencyContacts: [
              { name: "Synthetic contact", phone: "+2348012345678" },
            ],
            evidenceReference: "synthetic-approval",
          },
          "admin",
        );
        assert.equal(protocol.status, 201);
        assert.equal(
          (await call(`${safety}/protocol`, "GET", undefined, "other")).status,
          404,
        );
        const assessment = await call(
          `${safety}/assessments`,
          "POST",
          {
            protocolId: protocol.body.id,
            answers: { concern: true },
            risk: "crisis",
          },
          "provider",
        );
        assert.equal(assessment.status, 201);
        assert.equal((await transition("complete", 3)).status, 409);
        assert.equal(
          (await call(`${safety}/assessments`, "GET", undefined, "admin"))
            .status,
          403,
        );
        const path = `${safety}/assessments/${assessment.body.id}/resolve`;
        assert.equal(
          (
            await call(
              path,
              "POST",
              { version: 9, resolution: "Synthetic handoff" },
              "provider",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              path,
              "POST",
              { version: 1, resolution: "Synthetic documented human handoff" },
              "provider",
            )
          ).status,
          201,
        );
      },
    );
    await t.test(
      "file quarantine, audited proxy downloads, ownership and deletion",
      async () => {
        // The patient's timeline names the clinician, and only the patient sees it.
        const timeline = await call("/records/timeline", "GET", undefined, "patient");
        assert.equal(timeline.status, 200);
        const visit = timeline.body.items.find((item) => item.id === consultation);
        assert.equal(visit.providerName, "Test Doctor");
        assert.equal(visit.specialty, "Primary care");
        assert.equal(
          (await call("/records/timeline", "GET", undefined, "other")).body.items.some((item) => item.id === consultation),
          false,
        );
        const path = `/records/consultations/${consultation}/files`;
        const dto = {
          idempotencyKey: randomUUID(),
          contentBase64: Buffer.from("%PDF-1.4 synthetic").toString("base64"),
        };
        assert.equal((await call(path, "POST", dto, "other")).status, 404);
        const uploaded = await call(path, "POST", dto, "patient");
        assert.equal(uploaded.status, 201);
        assert.equal(uploaded.body.status, "quarantined");
        assert.equal(uploaded.body.public_id, undefined);
        const filePath = path + "/" + uploaded.body.id;
        assert.equal(
          (await call(filePath, "GET", undefined, "patient")).status,
          404,
        );
        assert.equal(
          (
            await call(
              path,
              "POST",
              {
                ...dto,
                contentBase64: Buffer.from("%PDF-other").toString("base64"),
              },
              "patient",
            )
          ).status,
          409,
        );
        assert.deepEqual(await app.get(FilesRepository).processFiles(), {
          scanned: 1,
          deleted: 0,
          failed: 0,
        });
        const download = await fetch(base + "/v1" + filePath, {
          headers: { Authorization: "Bearer patient" },
        });
        assert.equal(download.status, 200);
        assert.equal(download.headers.get("cache-control"), "no-store");
        assert.equal(await download.text(), "%PDF-1.4 synthetic");
        assert.equal(
          (await call(filePath, "DELETE", undefined, "provider")).status,
          403,
        );
        assert.equal(
          (await call(filePath, "DELETE", undefined, "patient")).status,
          200,
        );
        assert.equal(
          (await call(filePath, "GET", undefined, "patient")).status,
          404,
        );
        assert.equal(
          (await app.get(FilesRepository).processFiles()).deleted,
          1,
        );
        assert.equal(assets.size, 0);
      },
    );
    let paymentId, bookingId;
    await t.test(
      "verified money confirms only a live own booking and accrues once",
      async () => {
        await db.query(
          "UPDATE directory_services SET price_minor=10000 WHERE id=$1",
          [service],
        );
        const slot = (
          await call(
            "/bookings/admin/slots",
            "POST",
            {
              serviceId: service,
              startsAt: new Date(Date.now() + 3600000).toISOString(),
            },
            "admin",
          )
        ).body;
        const hold = await call(
          "/bookings/holds",
          "POST",
          { slotId: slot.id, idempotencyKey: randomUUID() },
          "patient",
        );
        assert.equal(hold.status, 201);
        bookingId = hold.body.id;
        const dto = {
          bookingId,
          provider: "paystack",
          idempotencyKey: randomUUID(),
        };
        assert.equal(
          (await call("/payments/checkout", "POST", dto, "patient")).status,
          409,
        );
        assert.equal(
          (
            await call(
              "/admin/finance/policies",
              "POST",
              {
                commissionBps: 1000,
                settlementDelayDays: 0,
                evidenceReference: "synthetic-policy",
              },
              "admin",
            )
          ).status,
          201,
        );
        const checkout = await call(
          "/payments/checkout",
          "POST",
          dto,
          "patient",
        );
        assert.equal(checkout.status, 201);
        paymentId = checkout.body.id;
        assert.equal(
          (await call("/payments/checkout", "POST", dto, "patient")).body.id,
          paymentId,
        );
        assert.equal(
          (await call("/payments/" + paymentId, "GET", undefined, "other"))
            .status,
          404,
        );
        verified.set(paymentId, {
          reference: paymentId,
          externalId: "synthetic-pay-1",
          amount: 10000,
          currency: "NGN",
          paid: true,
          reversed: false,
        });
        const event = {
          id: "event-1",
          type: "charge.success",
          reference: paymentId,
        };
        for (let i = 0; i < 2; i++)
          assert.equal(
            (await call("/payments/webhooks/paystack", "POST", event)).status,
            200,
          );
        assert.deepEqual(await app.get(PaymentsRepository).processEvents(), {
          processed: 1,
          failed: 0,
        });
        assert.equal(
          (
            await db.query("SELECT status FROM bookings WHERE id=$1", [
              bookingId,
            ])
          ).rows[0].status,
          "confirmed",
        );
        const settlement = (
          await db.query("SELECT * FROM settlements WHERE payment_id=$1", [
            paymentId,
          ])
        ).rows[0];
        assert.equal(settlement.net_minor, 9000);
        assert.equal(settlement.commission_minor, 1000);
        assert.equal(
          (await app.get(PaymentsRepository).processEvents()).processed,
          0,
        );
        assert.equal(
          (
            await call(
              "/admin/finance/settlements/" + settlement.id,
              "POST",
              {
                version: 1,
                action: "approve",
                evidenceReference: "test-evidence",
                externalReference: "test-transfer",
              },
              "admin",
            )
          ).status,
          409,
        );
        await db.query(
          "UPDATE appointment_slots SET starts_at=now()-interval '2 hour',ends_at=now()-interval '1 hour' WHERE id=$1",
          [slot.id],
        );
        assert.equal(
          (
            await call(
              "/admin/finance/settlements/" + settlement.id,
              "POST",
              {
                version: 1,
                action: "approve",
                evidenceReference: "test-evidence",
                externalReference: "test-transfer",
              },
              "admin",
            )
          ).status,
          201,
        );
        assert.equal(
          (
            await call(
              "/admin/finance/settlements/" + settlement.id,
              "POST",
              {
                version: 2,
                action: "reconcile",
                evidenceReference: "test-evidence",
                externalReference: "test-transfer",
              },
              "admin",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              "/admin/finance/settlements/" + settlement.id,
              "POST",
              {
                version: 2,
                action: "reconcile",
                evidenceReference: "test-evidence",
                externalReference: "test-transfer",
              },
              "finance2",
            )
          ).status,
          201,
        );
      },
    );
    await t.test("late success does not reclaim an expired slot", async () => {
      const slot = (
        await call(
          "/bookings/admin/slots",
          "POST",
          {
            serviceId: service,
            startsAt: new Date(Date.now() + 7200000).toISOString(),
          },
          "admin",
        )
      ).body;
      const b = (
        await call(
          "/bookings/holds",
          "POST",
          { slotId: slot.id, idempotencyKey: randomUUID() },
          "other",
        )
      ).body;
      const p = (
        await call(
          "/payments/checkout",
          "POST",
          {
            bookingId: b.id,
            provider: "paystack",
            idempotencyKey: randomUUID(),
          },
          "other",
        )
      ).body;
      await db.query(
        "UPDATE bookings SET hold_expires_at=now()-interval '1 minute' WHERE id=$1",
        [b.id],
      );
      verified.set(p.id, {
        reference: p.id,
        externalId: "late-pay",
        amount: 10000,
        currency: "NGN",
        paid: true,
        reversed: false,
      });
      await call("/payments/webhooks/paystack", "POST", {
        id: "late",
        type: "charge.success",
        reference: p.id,
      });
      assert.equal(
        (await app.get(PaymentsRepository).processEvents()).processed,
        1,
      );
      assert.equal(
        (await call("/payments/" + p.id, "GET", undefined, "other")).body
          .status,
        "paid_unallocated",
      );
      assert.equal(
        (
          await db.query(
            "SELECT count(*)::int n FROM settlements WHERE payment_id=$1",
            [p.id],
          )
        ).rows[0].n,
        0,
      );
      const refund = await call(
        "/payments/" + p.id + "/refunds",
        "POST",
        {},
        "other",
      );
      assert.equal(refund.status, 201);
    });
    await t.test(
      "refunds need two people and go through Paystack; disputes block payouts until resolved",
      async () => {
        const policy = (
          await db.query(
            "SELECT id FROM financial_policies ORDER BY created_at DESC LIMIT 1",
          )
        ).rows[0].id;
        let hour = 30;
        const paid = async () => {
          hour += 1;
          const slot = (
            await db.query(
              `INSERT INTO appointment_slots(service_id,provider_id,starts_at,ends_at) VALUES($1,$2,now()+make_interval(hours=>$3),now()+make_interval(hours=>$3)+interval '30 minutes') RETURNING id`,
              [service, provider, hour],
            )
          ).rows[0].id;
          const booking = (
            await db.query(
              `INSERT INTO bookings(patient_user_id,slot_id,idempotency_key,status,hold_expires_at,price_minor,currency,cancellation_notice_minutes,reschedule_notice_minutes) VALUES($1,$2,$3,'confirmed',now(),10000,'NGN',0,0) RETURNING id`,
              [actors.patient.userId, slot, randomUUID()],
            )
          ).rows[0].id;
          const payment = (
            await db.query(
              `INSERT INTO payments(patient_user_id,booking_id,provider,idempotency_key,amount_minor,currency,policy_id,organization_id,status,provider_payment_id,paid_at)
               VALUES($1,$2,'paystack',$3,10000,'NGN',$4,$5,'paid',$6,now()) RETURNING id`,
              [actors.patient.userId, booking, randomUUID(), policy, org, "ps-" + hour],
            )
          ).rows[0].id;
          await db.query(
            "INSERT INTO settlements(payment_id,organization_id,gross_minor,commission_minor,net_minor,currency,available_at) VALUES($1,$2,10000,1000,9000,'NGN',now()+interval '7 days')",
            [payment, org],
          );
          verified.set(payment, { reference: payment, externalId: "ps-" + hour, amount: 10000, currency: "NGN", paid: true, reversed: false });
          return payment;
        };
        const settlement = async (payment) =>
          (await db.query("SELECT status FROM settlements WHERE payment_id=$1", [payment])).rows[0].status;
        const review = (id, status, token) =>
          call(`/admin/finance/refunds/${id}/review`, "POST", { status, evidenceReference: "synthetic-refund-case", externalReference: "synthetic-ext" }, token);
        const listed = async (payment) =>
          (await call("/admin/finance/refunds", "GET", undefined, "admin")).body.items.find((item) => item.paymentId === payment);

        // Full flow: request, approve, a second admin sends it, Paystack finishes it.
        const p1 = await paid();
        const request = await call(`/payments/${p1}/refunds`, "POST", {}, "patient");
        assert.equal(request.status, 201);
        assert.equal(await settlement(p1), "blocked");
        let item = await listed(p1);
        assert.deepEqual(
          { status: item.status, amount: item.amountMinor, purpose: item.purpose },
          { status: "requested", amount: 10000, purpose: "booking" },
        );
        assert.equal((await call("/admin/finance/refunds", "GET", undefined, "provider")).status, 403);
        assert.equal((await review(item.id, "approved", "admin")).status, 201);
        item = await listed(p1);
        assert.equal((await call(`/admin/finance/refunds/${item.id}/send`, "POST", { version: item.version }, "admin")).status, 409);
        const sent = await call(`/admin/finance/refunds/${item.id}/send`, "POST", { version: item.version }, "finance2");
        assert.equal(sent.status, 201);
        assert.equal(sent.body.status, "processing");
        assert.deepEqual(refundCalls.at(-1), { reference: p1, amount: 10000, refundId: item.id });
        // Sending twice is refused.
        assert.equal((await call(`/admin/finance/refunds/${item.id}/send`, "POST", { version: sent.body.version }, "finance2")).status, 409);
        const checked = await call(`/admin/finance/refunds/${item.id}/check`, "POST", {}, "admin");
        assert.equal(checked.body.status, "completed");
        item = await listed(p1);
        assert.equal(item.externalReference, "paystack:R-1");
        assert.equal(await settlement(p1), "blocked");

        // If Paystack can't be reached, the refund goes back to approved for a retry.
        const p2 = await paid();
        await call(`/payments/${p2}/refunds`, "POST", {}, "patient");
        item = await listed(p2);
        await review(item.id, "approved", "admin");
        item = await listed(p2);
        refundMode = "fail";
        assert.equal((await call(`/admin/finance/refunds/${item.id}/send`, "POST", { version: item.version }, "finance2")).status, 503);
        refundMode = "ok";
        assert.equal((await listed(p2)).status, "approved");

        // A provider webhook completes a refund Health Aid sent, without flagging the payment.
        item = await listed(p2);
        assert.equal((await call(`/admin/finance/refunds/${item.id}/send`, "POST", { version: item.version }, "finance2")).body.status, "processing");
        await call("/payments/webhooks/paystack", "POST", { id: "refund.processed:9", type: "refund.processed", reference: p2 });
        await app.get(PaymentsRepository).processEvents();
        assert.equal((await listed(p2)).status, "completed");
        assert.equal((await db.query("SELECT status FROM payments WHERE id=$1", [p2])).rows[0].status, "paid");

        // A rejected refund releases the payout again.
        const p3 = await paid();
        await call(`/payments/${p3}/refunds`, "POST", {}, "patient");
        assert.equal(await settlement(p3), "blocked");
        await review((await listed(p3)).id, "rejected", "admin");
        assert.equal(await settlement(p3), "held");

        // A card dispute: recorded with its deadline, blocks the payout, and is resolved by an admin.
        const p4 = await paid();
        const due = new Date(Date.now() + 5 * 86_400_000).toISOString();
        await call("/payments/webhooks/paystack", "POST", {
          id: "charge.dispute.create:77",
          type: "charge.dispute.create",
          reference: p4,
          detail: { disputeId: "77", category: "fraud", dueAt: due },
        });
        await app.get(PaymentsRepository).processEvents();
        const disputes = (await call("/admin/finance/disputes", "GET", undefined, "admin")).body.items;
        const dispute = disputes.find((row) => row.paymentId === p4);
        assert.deepEqual(
          { status: dispute.status, category: dispute.category, due: new Date(dispute.dueAt).toISOString(), payment: dispute.paymentStatus },
          { status: "open", category: "fraud", due, payment: "review_required" },
        );
        assert.equal(await settlement(p4), "blocked");
        // A dispute doesn't also appear among unexplained flagged payments.
        assert.ok(!(await call("/admin/finance/flagged", "GET", undefined, "admin")).body.items.some((row) => row.paymentId === p4));
        // No refund can be sent while a dispute is open.
        await call(`/payments/${p4}/refunds`, "POST", {}, "patient");
        const p4refund = await listed(p4);
        await review(p4refund.id, "approved", "admin");
        assert.equal((await call(`/admin/finance/refunds/${p4refund.id}/send`, "POST", { version: (await listed(p4)).version }, "finance2")).status, 409);
        const resolved = await call(`/admin/finance/disputes/${dispute.id}/resolve`, "POST", { version: dispute.version, outcome: "won", evidenceReference: "synthetic-dispute-case" }, "admin");
        assert.equal(resolved.status, 201);
        assert.equal((await db.query("SELECT status FROM payments WHERE id=$1", [p4])).rows[0].status, "paid");
        // Still blocked: the patient's refund request holds it.
        assert.equal(await settlement(p4), "blocked");
        assert.equal((await call(`/admin/finance/disputes/${dispute.id}/resolve`, "POST", { version: dispute.version, outcome: "lost", evidenceReference: "x-case" }, "admin")).status, 409);
      },
    );
  } finally {
    await app.close();
    await db.close();
  }
});
test("Paystack checkout sends the configured return URL and validates it", async () => {
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(
      JSON.stringify({
        status: true,
        data: {
          authorization_url: "https://checkout.paystack.com/abc",
          reference: "11111111-1111-4111-8111-111111111111",
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
  try {
    const withReturn = new HttpPaymentGateway(
      parseEnvironment({
        PAYSTACK_SECRET_KEY: "test-secret",
        CORS_ORIGINS: "http://localhost:3000",
        PAYMENT_RETURN_URL: "http://localhost:3000/payments/return",
      }),
    );
    const input = {
      id: "11111111-1111-4111-8111-111111111111",
      amount: 1500000,
      email: "patient@example.test",
    };
    assert.equal(
      await withReturn.checkout("paystack", input),
      "https://checkout.paystack.com/abc",
    );
    assert.equal(
      sent[0].body.callback_url,
      "http://localhost:3000/payments/return",
    );
    await new HttpPaymentGateway(
      parseEnvironment({ PAYSTACK_SECRET_KEY: "test-secret" }),
    ).checkout("paystack", input);
    assert.equal("callback_url" in sent[1].body, false);
  } finally {
    globalThis.fetch = realFetch;
  }
  for (const bad of [
    "https://evil.example/payments/return",
    "http://localhost:3000/payments/return?next=x",
    "not a url",
  ])
    assert.throws(() =>
      parseEnvironment({
        CORS_ORIGINS: "http://localhost:3000",
        PAYMENT_RETURN_URL: bad,
      }),
    );
});
test("payment signatures bind raw bytes and enforce timestamp windows", () => {
  const env = parseEnvironment({
    PAYSTACK_SECRET_KEY: "test-secret",
    WHOP_WEBHOOK_SECRET: "ws_test",
  });
  const gateway = new HttpPaymentGateway(env);
  const raw = Buffer.from(
    JSON.stringify({
      event: "charge.success",
      data: { id: 123, reference: "test-ref" },
    }),
  );
  const signature = createHmac("sha512", "test-secret")
    .update(raw)
    .digest("hex");
  assert.equal(
    gateway.webhook("paystack", raw, { "x-paystack-signature": signature })
      .reference,
    "test-ref",
  );
  assert.throws(() =>
    gateway.webhook("paystack", Buffer.concat([raw, Buffer.from(" ")]), {
      "x-paystack-signature": signature,
    }),
  );
  const whop = Buffer.from(
    JSON.stringify({
      id: "msg_1",
      type: "payment.succeeded",
      data: { id: "pay_1" },
    }),
  );
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = createHmac("sha256", "ws_test")
    .update("msg_1." + ts + ".")
    .update(whop)
    .digest("base64");
  assert.equal(
    gateway.webhook("whop", whop, {
      "webhook-id": "msg_1",
      "webhook-timestamp": ts,
      "webhook-signature": "v1," + sig,
    }).reference,
    "pay_1",
  );
  assert.throws(() =>
    gateway.webhook("whop", whop, {
      "webhook-id": "msg_1",
      "webhook-timestamp": "1",
      "webhook-signature": "v1," + sig,
    }),
  );
  assert.equal(minorUnits("123.45"), 12345);
  assert.throws(() => minorUnits("0.001"));
});

test("timestamped Paystack signatures and Whop refund references", () => {
  const gateway = new HttpPaymentGateway(
    parseEnvironment({
      PAYSTACK_WEBHOOK_SECRET: "whsec_synthetic",
      WHOP_WEBHOOK_SECRET: "ws_synthetic",
    }),
  );
  const ts = String(Math.floor(Date.now() / 1000));
  const raw = Buffer.from(
    JSON.stringify({
      event: "charge.success",
      data: { id: 1, reference: "ref" },
    }),
  );
  const signature = createHmac("sha512", "whsec_synthetic")
    .update(ts + ".")
    .update(raw)
    .digest("hex");
  assert.equal(
    gateway.webhook("paystack", raw, {
      "paystack-signature": `t=${ts},v1=whk_test:${signature}`,
    }).reference,
    "ref",
  );
  assert.throws(() =>
    gateway.webhook("paystack", raw, {
      "paystack-signature": `t=1,v1=whk_test:${signature}`,
    }),
  );
  const refund = Buffer.from(
    JSON.stringify({
      type: "refund.created",
      data: { id: "ref_1", payment_id: "pay_original" },
    }),
  );
  const sig = createHmac("sha256", "ws_synthetic")
    .update("msg_refund." + ts + ".")
    .update(refund)
    .digest("base64");
  assert.equal(
    gateway.webhook("whop", refund, {
      "webhook-id": "msg_refund",
      "webhook-timestamp": ts,
      "webhook-signature": "v1," + sig,
    }).reference,
    "pay_original",
  );
});

test("Whop verification binds merchant, reference, NGN amount and refund state", async () => {
  const original = globalThis.fetch;
  const gateway = new HttpPaymentGateway(
    parseEnvironment({
      WHOP_API_KEY: "synthetic",
      WHOP_ACCOUNT_ID: "biz_test",
    }),
  );
  const payment = {
    id: "pay_test",
    account_id: "biz_test",
    metadata: { payment_reference: randomUUID() },
    total: { amount: "100.00", currency: "ngn" },
    status: "paid",
    substatus: "succeeded",
    refunded_amount: { amount: "0.00", currency: "ngn" },
  };
  try {
    globalThis.fetch = async () =>
      new Response(JSON.stringify(payment), { status: 200 });
    const verified = await gateway.verify("whop", "pay_test");
    assert.equal(verified.amount, 10000);
    assert.equal(verified.paid, true);
    assert.equal(verified.reversed, false);
    payment.refunded_amount.amount = "5.00";
    assert.equal((await gateway.verify("whop", "pay_test")).reversed, true);
    payment.account_id = "biz_someone_else";
    await assert.rejects(() => gateway.verify("whop", "pay_test"));
    await assert.rejects(() =>
      gateway.checkout("whop", {
        id: randomUUID(),
        amount: 10000,
        email: "test@example.test",
      }),
    );
  } finally {
    globalThis.fetch = original;
  }
});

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
import {
  VIDEO,
  DailyVideoAdapter,
} from "../dist/integrations/video/video.adapter.js";
import { TelehealthService } from "../dist/modules/telehealth/telehealth.service.js";
test("telehealth and clinical workflows enforce exact treatment scope and review", async (t) => {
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

  const app = module.createNestApplication({ logger: false });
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
    let form, consultation, second, summary;
    const answers = {
      reason: "Synthetic confidential concern",
      existing: false,
    };
    const create = () => ({
      serviceId: service,
      requestKey: randomUUID(),
      intakeFormId: form,
      answers,
      consentVersion: "tele-v1",
      accepted: true,
      mode: "chat",
    });
    const transition = (id, action, version, actor = "provider") =>
      call(
        `/telehealth/consultations/${id}/transition`,
        "POST",
        { action, version },
        actor,
      );
    const artifacts = (id) => `/clinical/consultations/${id}/artifacts`;
    await t.test(
      "versioned specialty intake and scoped explicit consent",
      async () => {
        const dto = {
          specialty: "Primary care",
          version: "v1",
          fields: [
            { id: "reason", label: "Reason", type: "text", required: true },
            {
              id: "existing",
              label: "Existing condition?",
              type: "boolean",
              required: true,
            },
          ],
        };
        assert.equal(
          (await call("/telehealth/intake-forms", "POST", dto, "patient"))
            .status,
          403,
        );
        assert.equal(
          (
            await call(
              "/telehealth/intake-forms",
              "POST",
              {
                ...dto,
                fields: [
                  { id: "bad", label: "Bad", type: "script", required: true },
                ],
              },
              "admin",
            )
          ).status,
          400,
        );
        const result = await call(
          "/telehealth/intake-forms",
          "POST",
          dto,
          "admin",
        );
        assert.equal(result.status, 201);
        form = result.body.id;
        assert.equal(
          (await call("/telehealth/intake-forms", "POST", dto, "admin")).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/telehealth/intake-forms/${service}`,
              "GET",
              undefined,
              "patient",
            )
          ).body.items.length,
          1,
        );
        for (const patch of [
          { answers: { reason: "x" } },
          { answers: { ...answers, role: "admin" } },
          { consentVersion: "old" },
          { accepted: false },
          { patientId: actors.other.userId },
        ])
          assert.equal(
            (
              await call(
                "/telehealth/consultations",
                "POST",
                { ...create(), ...patch },
                "patient",
              )
            ).status,
            400,
          );
        const request = create();
        const joined = await call(
          "/telehealth/consultations",
          "POST",
          request,
          "patient",
        );
        assert.equal(joined.status, 201);
        consultation = joined.body.id;
        assert.equal(
          (await call("/telehealth/consultations", "POST", request, "patient"))
            .body.id,
          consultation,
        );
        assert.equal(
          (await call("/telehealth/consultations", "POST", create(), "patient"))
            .status,
          409,
        );
        const consent = (
          await db.query(
            "SELECT c.* FROM consents c JOIN consultations t ON t.consent_id=c.id WHERE t.id=$1",
            [consultation],
          )
        ).rows[0];
        assert.equal(consent.granted_to_user_id, actors.provider.userId);
        assert.equal(consent.type, "telehealth");
        second = (
          await call("/telehealth/consultations", "POST", create(), "other")
        ).body.id;
      },
    );
    await t.test(
      "waiting room, one clinician session, live scope and media leases",
      async () => {
        const queue = await call(
          "/telehealth/queue",
          "GET",
          undefined,
          "provider",
        );
        assert.equal(queue.body.items.length, 2);
        assert.equal(queue.body.items[0].patient_user_id, undefined);
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}`,
              "GET",
              undefined,
              "provider",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}`,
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
              `/telehealth/consultations/${consultation}`,
              "GET",
              undefined,
              "admin",
            )
          ).status,
          403,
        );
        assert.equal(
          (await transition(consultation, "claim", 1, "patient")).status,
          409,
        );
        assert.equal((await transition(consultation, "claim", 1)).status, 201);
        assert.equal((await transition(second, "claim", 1)).status, 409);
        // Once accepted, the assigned clinician sees the patient's name; the patient's own view doesn't change.
        const accepted = await call(`/telehealth/consultations/${consultation}`, "GET", undefined, "provider");
        assert.equal(accepted.status, 200);
        assert.deepEqual(accepted.body.patient, { firstName: "Test", lastName: "Patient" });
        const own = await call(`/telehealth/consultations/${consultation}`, "GET", undefined, "patient");
        assert.equal(own.body.patient, undefined);
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/room-token`,
              "POST",
              { mode: "video" },
              "patient",
            )
          ).status,
          409,
        );
        assert.equal((await transition(consultation, "start", 2)).status, 201);
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/presence`,
              "POST",
              { mode: "audio", connection: "reconnecting" },
              "patient",
            )
          ).status,
          201,
        );
        const lease = await call(
          `/telehealth/consultations/${consultation}/room-token`,
          "POST",
          { mode: "audio" },
          "patient",
        );
        assert.equal(lease.status, 201);
        assert.equal(lease.body.mode, "audio");
        assert.ok(lease.body.expiresAt <= Math.floor(Date.now() / 1000) + 60);
        assert.notEqual(leases[0].participant, actors.patient.userId);
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/room-token`,
              "POST",
              { mode: "chat" },
              "patient",
            )
          ).status,
          400,
        );
        actors.provider.mfaVerified = false;
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}`,
              "GET",
              undefined,
              "provider",
            )
          ).status,
          403,
        );
        actors.provider.mfaVerified = true;
      },
    );
    await t.test(
      "chat survives reconnect with idempotent messages and no outsider access",
      async () => {
        const message = {
          clientMessageId: randomUUID(),
          body: "Synthetic private chat",
        };
        const first = await call(
          `/telehealth/consultations/${consultation}/messages`,
          "POST",
          message,
          "patient",
        );
        assert.equal(first.status, 201);
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/messages`,
              "POST",
              message,
              "patient",
            )
          ).body.id,
          first.body.id,
        );
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/messages`,
              "POST",
              { ...message, body: "changed" },
              "patient",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/messages`,
              "GET",
              undefined,
              "provider",
            )
          ).body.items.length,
          1,
        );
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/messages`,
              "GET",
              undefined,
              "other",
            )
          ).status,
          404,
        );
      },
    );
    await t.test(
      "clinician drafts require review; all clinical artifact kinds have validated content",
      async () => {
        assert.equal(
          (
            await call(
              artifacts(consultation),
              "POST",
              { kind: "note", content: { text: "patient edit" } },
              "patient",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              artifacts(consultation),
              "POST",
              { kind: "summary", content: { text: "x", reviewed: true } },
              "provider",
            )
          ).status,
          400,
        );
        const draft = await call(
          artifacts(consultation),
          "POST",
          { kind: "summary", content: { text: "Synthetic reviewed summary" } },
          "provider",
        );
        assert.equal(draft.status, 201);
        summary = draft.body.id;
        assert.equal(
          (await call(artifacts(consultation), "GET", undefined, "patient"))
            .body.items.length,
          0,
        );
        assert.equal(
          (
            await call(
              `${artifacts(consultation)}/${summary}`,
              "PUT",
              { kind: "summary", content: { text: "new" }, version: 99 },
              "provider",
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `${artifacts(consultation)}/${summary}/review`,
              "POST",
              { version: 1, reviewed: true },
              "provider",
            )
          ).status,
          201,
        );
        assert.equal(
          (await call(artifacts(consultation), "GET", undefined, "patient"))
            .body.items[0].status,
          "reviewed",
        );
        assert.equal(
          (
            await call(
              `${artifacts(consultation)}/${summary}`,
              "PUT",
              { kind: "summary", content: { text: "overwrite" }, version: 2 },
              "provider",
            )
          ).status,
          409,
        );
        for (const [kind, content] of [
          ["note", { text: "Synthetic note" }],
          [
            "care_plan",
            { goals: ["Synthetic goal"], instructions: "Synthetic plan" },
          ],
          [
            "follow_up",
            {
              scheduledAt: "2099-01-01T00:00:00Z",
              instructions: "Synthetic followup",
            },
          ],
          [
            "test_request",
            { tests: ["Synthetic test"], reason: "Synthetic reason" },
          ],
          [
            "referral",
            { targetOrganizationId: org, reason: "Synthetic referral" },
          ],
        ]) {
          const created = await call(
            artifacts(consultation),
            "POST",
            { kind, content },
            "provider",
          );
          assert.equal(created.status, 201);
          assert.equal(
            (
              await call(
                `${artifacts(consultation)}/${created.body.id}/review`,
                "POST",
                { version: 1, reviewed: true },
                "provider",
              )
            ).status,
            201,
          );
        }
        assert.equal(
          (
            await call(
              artifacts(consultation),
              "POST",
              {
                kind: "follow_up",
                content: {
                  scheduledAt: "2000-01-01T00:00:00Z",
                  instructions: "old",
                },
              },
              "provider",
            )
          ).status,
          400,
        );
        assert.equal(
          (await call(artifacts(consultation), "GET", undefined, "admin"))
            .status,
          403,
        );
      },
    );
    await t.test(
      "prescriptions require an approved scope and unrestricted formulary",
      async () => {
        const rx = await call(
          artifacts(consultation),
          "POST",
          {
            kind: "prescription",
            content: {
              items: [
                {
                  code: "SYNTHETIC",
                  dose: "Synthetic dose",
                  route: "Synthetic route",
                  frequency: "Synthetic frequency",
                  duration: "Synthetic duration",
                  quantity: 1,
                },
              ],
              instructions: "Synthetic prescription",
            },
          },
          "provider",
        );
        assert.equal(rx.status, 201);
        const path = `${artifacts(consultation)}/${rx.body.id}/review`;
        assert.equal(
          (await call(path, "POST", { version: 1, reviewed: true }, "provider"))
            .status,
          403,
        );
        // Before the scope is granted, the clinician sees they can't prescribe and no medicine list.
        assert.deepEqual(
          (await call("/clinical/prescribing/me", "GET", undefined, "provider")).body,
          { enabled: false, formulary: [] },
        );
        assert.equal(
          (await call("/clinical/prescribing/me", "GET", undefined, "patient")).status,
          403,
        );
        const scope = {
          enabled: true,
          evidenceReference: "synthetic-scope-review",
        };
        assert.equal(
          (
            await call(
              `/clinical/prescribing-scopes/${actors.provider.userId}`,
              "PUT",
              scope,
              "provider",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              `/clinical/prescribing-scopes/${actors.provider.userId}`,
              "PUT",
              scope,
              "admin",
            )
          ).status,
          200,
        );
        assert.equal(
          (await call(path, "POST", { version: 1, reviewed: true }, "provider"))
            .status,
          403,
        );
        const drug = {
          enabled: true,
          restricted: false,
          name: "Synthetic medicine",
          strength: "Synthetic strength",
          evidenceReference: "synthetic-formulary-review",
        };
        assert.equal(
          (
            await call(
              "/clinical/formulary/SYNTHETIC",
              "PUT",
              { ...drug, restricted: true },
              "admin",
            )
          ).status,
          400,
        );
        assert.equal(
          (await call("/clinical/formulary/SYNTHETIC", "PUT", drug, "admin"))
            .status,
          200,
        );
        assert.equal(
          (await call("/clinical/formulary", "GET", undefined, "provider")).status,
          403,
        );
        assert.deepEqual(
          (await call("/clinical/formulary", "GET", undefined, "admin")).body.items.map(
            ({ code, enabled }) => ({ code, enabled }),
          ),
          [{ code: "SYNTHETIC", enabled: true }],
        );
        assert.equal(
          (
            await call(
              `/clinical/prescribing-scopes/${actors.provider.userId}`,
              "GET",
              undefined,
              "admin",
            )
          ).body.enabled,
          true,
        );
        assert.deepEqual(
          (await call("/clinical/prescribing/me", "GET", undefined, "provider")).body,
          { enabled: true, formulary: [{ code: "SYNTHETIC", name: "Synthetic medicine", strength: "Synthetic strength" }] },
        );
        const reviewed = await call(
          path,
          "POST",
          { version: 1, reviewed: true },
          "provider",
        );
        assert.equal(reviewed.status, 201);
        assert.equal(reviewed.body.content.items[0].name, "Synthetic medicine");
      },
    );
    await t.test(
      "consent revocation denies live care, queues media termination, retains patient records",
      async () => {
        const consent = (
          await db.query("SELECT consent_id FROM consultations WHERE id=$1", [
            consultation,
          ])
        ).rows[0].consent_id;
        assert.equal(
          (
            await call(
              `/users/me/consents/${consent}`,
              "DELETE",
              undefined,
              "patient",
            )
          ).status,
          204,
        );
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/room-token`,
              "POST",
              { mode: "video" },
              "provider",
            )
          ).status,
          403,
        );
        assert.equal(
          (await call(artifacts(consultation), "GET", undefined, "provider"))
            .status,
          403,
        );
        assert.equal(
          (await call(artifacts(consultation), "GET", undefined, "patient"))
            .status,
          200,
        );
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}/messages`,
              "POST",
              { clientMessageId: randomUUID(), body: "blocked" },
              "patient",
            )
          ).status,
          403,
        );
        const cleaned = await module.get(TelehealthService).cleanup();
        assert.equal(cleaned.pending, 0);
        assert.ok(closed.length > 0);
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${consultation}`,
              "GET",
              undefined,
              "patient",
            )
          ).body.state,
          "cancelled",
        );
        assert.equal((await transition(second, "claim", 1)).status, 201);
        assert.equal((await transition(second, "start", 2)).status, 201);
        assert.equal((await transition(second, "complete", 3)).status, 201);
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${second}/room-token`,
              "POST",
              { mode: "video" },
              "other",
            )
          ).status,
          403,
        );
        const audits = (await db.query("SELECT * FROM audit_events")).rows;
        assert.doesNotMatch(
          JSON.stringify(audits),
          /Synthetic confidential|Synthetic private|Synthetic reviewed|Synthetic prescription/,
        );
      },
    );

    await t.test(
      "scheduled entry binds the booking; live consultation blocks booking changes",
      async () => {
        const slot = (
          await db.query(
            `INSERT INTO appointment_slots(service_id,provider_id,starts_at,ends_at) VALUES($1,$2,now()+interval '10 minutes',now()+interval '40 minutes') RETURNING id`,
            [service, provider],
          )
        ).rows[0].id;
        const booking = (
          await db.query(
            `INSERT INTO bookings(patient_user_id,slot_id,idempotency_key,status,hold_expires_at,price_minor,currency,cancellation_notice_minutes,reschedule_notice_minutes) VALUES($1,$2,$3,'confirmed',now()+interval '5 minutes',0,'NGN',0,0) RETURNING id`,
            [actors.patient.userId, slot, randomUUID()],
          )
        ).rows[0].id;
        const scheduled = await call(
          "/telehealth/consultations",
          "POST",
          { ...create(), bookingId: booking },
          "patient",
        );
        assert.equal(scheduled.status, 201);
        assert.equal(
          (
            await call(
              `/bookings/me/${booking}/cancel`,
              "POST",
              { version: 1 },
              "patient",
            )
          ).status,
          409,
        );
        assert.equal(
          (await transition(scheduled.body.id, "claim", 1)).status,
          201,
        );
        await db.query(
          `UPDATE provider_profiles SET licence_expires_on='2000-01-01' WHERE id=$1`,
          [provider],
        );
        assert.equal(
          (
            await call(
              `/telehealth/consultations/${scheduled.body.id}`,
              "GET",
              undefined,
              "provider",
            )
          ).status,
          409,
        );
        await db.query(
          `UPDATE provider_profiles SET licence_expires_on='2099-12-31' WHERE id=$1`,
          [provider],
        );
        actors.other.roles = ["provider"];
        actors.other.mfaVerified = true;
        assert.equal(
          (await call(artifacts(scheduled.body.id), "GET", undefined, "other"))
            .status,
          404,
        );
        actors.other.roles = ["patient"];
        actors.other.mfaVerified = false;
        assert.equal(
          (await transition(scheduled.body.id, "cancel", 2, "patient")).status,
          201,
        );
        assert.equal(
          (
            await call(
              `/bookings/me/${booking}/cancel`,
              "POST",
              { version: 1 },
              "patient",
            )
          ).status,
          201,
        );
        await db.query(
          "UPDATE directory_services SET price_minor=10000 WHERE id=$1",
          [service],
        );
        assert.equal(
          (await call("/telehealth/consultations", "POST", create(), "patient"))
            .status,
          409,
        );
      },
    );
    await t.test(
      "clinicians manage only their own schedule; patient names only for confirmed bookings",
      async () => {
        const day = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
        const at = (time) => `${day}T${time}:00+01:00`;
        const range = `from=${encodeURIComponent(at("00:00"))}&to=${encodeURIComponent(`${day}T23:59:00+01:00`)}`;
        assert.equal((await call(`/bookings/provider/schedule?${range}`, "GET", undefined, "patient")).status, 403);
        assert.equal((await call(`/bookings/provider/schedule?${range}`, "GET", undefined, "admin")).status, 403);
        assert.equal(
          (await call(`/bookings/provider/schedule?from=${encodeURIComponent(at("00:00"))}&to=${encodeURIComponent("2099-01-01T00:00:00Z")}`, "GET", undefined, "provider")).status,
          400,
        );
        assert.equal(
          (await call("/bookings/provider/slots", "POST", { serviceId: randomUUID(), startsAt: [at("09:00")] }, "provider")).status,
          404,
        );
        const opened = await call(
          "/bookings/provider/slots",
          "POST",
          { serviceId: service, startsAt: [at("09:00"), at("09:15"), at("10:00"), "2020-01-01T09:00:00+01:00"] },
          "provider",
        );
        assert.equal(opened.status, 201);
        // 09:15 overlaps the 30-minute 09:00 slot; 2020 is in the past.
        assert.deepEqual(opened.body, { created: 2, skipped: 2 });
        let schedule = await call(`/bookings/provider/schedule?${range}`, "GET", undefined, "provider");
        assert.equal(schedule.status, 200);
        assert.ok(schedule.body.services.some((item) => item.id === service));
        assert.equal(schedule.body.slots.length, 2);
        const [nine, ten] = schedule.body.slots;
        await db.query(
          `INSERT INTO bookings(patient_user_id,slot_id,idempotency_key,status,hold_expires_at,price_minor,currency,cancellation_notice_minutes,reschedule_notice_minutes) VALUES($1,$2,$3,'confirmed',now()+interval '5 minutes',0,'NGN',0,0)`,
          [actors.patient.userId, nine.id, randomUUID()],
        );
        schedule = await call(`/bookings/provider/schedule?${range}`, "GET", undefined, "provider");
        const booked = schedule.body.slots.find((slot) => slot.id === nine.id);
        assert.equal(booked.bookingStatus, "confirmed");
        assert.ok(booked.patientFirstName);
        assert.equal(schedule.body.slots.find((slot) => slot.id === ten.id).bookingId, null);
        assert.equal((await call(`/bookings/provider/slots/${nine.id}`, "DELETE", undefined, "provider")).status, 409);
        const off = await call("/bookings/provider/slots/close", "POST", { from: at("00:00"), to: `${day}T23:59:00+01:00` }, "provider");
        assert.deepEqual(off.body, { closed: 1, booked: 1 });
        schedule = await call(`/bookings/provider/schedule?${range}`, "GET", undefined, "provider");
        assert.deepEqual(schedule.body.slots.map((slot) => slot.id), [nine.id]);
        // Reopening the closed time reuses the switched-off slot.
        assert.deepEqual(
          (await call("/bookings/provider/slots", "POST", { serviceId: service, startsAt: [at("10:00")] }, "provider")).body,
          { created: 1, skipped: 0 },
        );
        assert.equal((await call(`/bookings/provider/slots/${ten.id}`, "DELETE", undefined, "provider")).status, 204);
      },
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("Daily adapter uses scoped short tokens, audio restrictions, recording disabled and safe vendor errors", async () => {
  const disabled = new DailyVideoAdapter(
    parseEnvironment({ NODE_ENV: "test" }),
  );
  const input = {
    room: randomUUID(),
    participant: randomUUID(),
    expiresAt: Math.floor(Date.now() / 1000) + 60,
    roomExpiresAt: Math.floor(Date.now() / 1000) + 600,
    mode: "audio",
  };
  await assert.rejects(
    disabled.lease(input),
    (error) => error.getStatus() === 503,
  );
  const adapter = new DailyVideoAdapter(
    parseEnvironment({
      NODE_ENV: "test",
      VIDEO_PROVIDER: "daily",
      DAILY_API_KEY: "synthetic-secret",
    }),
  );
  const original = globalThis.fetch,
    calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options });
    if (options.method === "GET") return new Response("{}", { status: 404 });
    if (url.endsWith("/rooms"))
      return Response.json({
        privacy: "private",
        url: "https://synthetic.daily.co/room",
        config: { enable_recording: false },
      });
    return Response.json({ token: "synthetic-token" });
  };
  try {
    const lease = await adapter.lease(input);
    assert.equal(lease.token, "synthetic-token");
    const room = JSON.parse(calls[1].body),
      token = JSON.parse(calls[2].body).properties;
    assert.equal(room.privacy, "private");
    assert.equal(room.properties.enable_recording, false);
    assert.equal(room.properties.max_participants, 2);
    assert.equal(token.room_name, input.room);
    assert.equal(token.is_owner, false);
    assert.equal(token.eject_at_token_exp, true);
    assert.deepEqual(token.permissions.canSend, ["audio"]);
    assert.equal(token.permissions.canAdmin, false);
    globalThis.fetch = async () =>
      new Response("vendor-private-data", { status: 500 });
    await assert.rejects(
      adapter.lease(input),
      (error) =>
        error.getStatus() === 503 && !error.message.includes("vendor-private"),
    );
  } finally {
    globalThis.fetch = original;
  }
});

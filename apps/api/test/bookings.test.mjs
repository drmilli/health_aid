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

test("catalogue discovery and patient booking lifecycle", async (t) => {
  const db = new PGlite();
  for (const file of [
    "0001_identity.sql",
    "0002_email_auth.sql",
    "0003_authorization.sql",
    "0004_profiles.sql",
    "0005_directory.sql",
    "0006_catalogue_bookings.sql",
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
    const serviceInput = {
      providerId: provider,
      organizationId: org,
      name: "Primary consultation",
      description: "General consultation",
      preparation: "Bring your questions.",
      mode: "in_person",
      category: "clinical",
      priceMinor: 0,
      currency: "NGN",
      durationMinutes: 30,
      holdMinutes: 5,
      cancellationNoticeMinutes: 0,
      rescheduleNoticeMinutes: 0,
      active: true,
    };
    let service, slot1, slot2, slot3, booking, winner, loser;
    const at = (day) => new Date(Date.now() + day * 86400000).toISOString();
    const hold = (slot, actor, key = randomUUID()) =>
      call(
        "/bookings/holds",
        "POST",
        { slotId: slot, idempotencyKey: key },
        actor,
      );
    await t.test(
      "service policies are admin-only; search filters are parameterized and separate categories",
      async () => {
        assert.equal(
          (
            await call(
              "/directory/admin/services",
              "POST",
              serviceInput,
              "patient",
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await call(
              "/directory/admin/services",
              "POST",
              { ...serviceInput, currency: "USD" },
              "admin",
            )
          ).status,
          400,
        );
        const created = await call(
          "/directory/admin/services",
          "POST",
          serviceInput,
          "admin",
        );
        assert.equal(created.status, 201);
        service = created.body.id;
        assert.equal(
          (
            await call(
              "/directory/search?q=Primary&city=Lagos&language=English&category=clinical&minPriceMinor=0&maxPriceMinor=0",
            )
          ).body.items.length,
          1,
        );
        assert.equal(
          (await call("/directory/search?category=wellness")).body.items.length,
          0,
        );
        assert.equal(
          (await call("/directory/search?q=%27%20OR%201%3D1--")).body.items
            .length,
          0,
        );
        assert.equal(
          (await call("/directory/search?minPriceMinor=20&maxPriceMinor=10"))
            .status,
          400,
        );
        const details = await call(`/directory/services/${service}`);
        assert.equal(details.status, 200);
        assert.doesNotMatch(
          JSON.stringify(details.body),
          /PRIVATE-LICENCE|PRIVATE-REG|patient_user_id/,
        );
        await db.query(
          `UPDATE partner_profiles SET status='suspended' WHERE organization_id=$1`,
          [org],
        );
        assert.equal((await call("/directory/search")).body.items.length, 0);
        await db.query(
          `UPDATE partner_profiles SET status='verified' WHERE organization_id=$1`,
          [org],
        );
      },
    );
    await t.test(
      "future explicit-timezone slots reject provider overlap",
      async () => {
        assert.equal(
          (
            await call(
              "/bookings/admin/slots",
              "POST",
              { serviceId: service, startsAt: "2030-01-01T12:00:00" },
              "admin",
            )
          ).status,
          400,
        );
        const start = at(7);
        const first = await call(
          "/bookings/admin/slots",
          "POST",
          { serviceId: service, startsAt: start },
          "admin",
        );
        assert.equal(first.status, 201);
        slot1 = first.body.id;
        assert.equal(
          (
            await call(
              "/bookings/admin/slots",
              "POST",
              {
                serviceId: service,
                startsAt: new Date(Date.parse(start) + 60000).toISOString(),
              },
              "admin",
            )
          ).status,
          409,
        );
        slot2 = (
          await call(
            "/bookings/admin/slots",
            "POST",
            { serviceId: service, startsAt: at(8) },
            "admin",
          )
        ).body.id;
        slot3 = (
          await call(
            "/bookings/admin/slots",
            "POST",
            { serviceId: service, startsAt: at(9) },
            "admin",
          )
        ).body.id;
        assert.equal(
          (await call("/directory/search?available=true")).body.items.length,
          1,
        );
        assert.equal(
          (await call("/directory/admin/services", "GET", undefined, "admin"))
            .body.items.length,
          1,
        );
        const available = await call(`/bookings/availability/${service}`);
        assert.equal(available.body.items.length, 3);
        assert.equal(available.body.timeZone, "Africa/Lagos");
      },
    );
    await t.test(
      "contending holds have one winner; idempotency and ownership prevent duplicates and leaks",
      async () => {
        const key = randomUUID();
        const responses = await Promise.all([
          hold(slot1, "patient", key),
          hold(slot1, "other", key),
        ]);
        assert.deepEqual(responses.map((x) => x.status).sort(), [201, 409]);
        const i = responses.findIndex((x) => x.status === 201);
        winner = i === 0 ? "patient" : "other";
        loser = i === 0 ? "other" : "patient";
        booking = responses[i].body;
        assert.equal((await hold(slot1, winner, key)).body.id, booking.id);
        assert.equal((await hold(slot2, winner, key)).status, 409);
        assert.equal(
          (await call(`/bookings/me/${booking.id}`, "GET", undefined, loser))
            .status,
          404,
        );
        assert.equal(
          (await call(`/bookings/me/${booking.id}`, "GET", undefined, "admin"))
            .status,
          403,
        );
        assert.equal(
          (
            await call(
              "/bookings/holds",
              "POST",
              {
                slotId: slot2,
                idempotencyKey: randomUUID(),
                patientUserId: actors[loser].userId,
              },
              winner,
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await call(
              `/bookings/admin/slots/${slot1}`,
              "DELETE",
              undefined,
              "admin",
            )
          ).status,
          409,
        );
        assert.equal(
          (await call(`/bookings/availability/${service}`)).body.items.length,
          2,
        );
        // The database also rejects a second active row even outside the API.
        await assert.rejects(
          db.query(
            `INSERT INTO bookings(patient_user_id,slot_id,idempotency_key,status,hold_expires_at,price_minor,currency,cancellation_notice_minutes,reschedule_notice_minutes) VALUES($1,$2,$3,'confirmed',now()+interval '5 minutes',0,'NGN',0,0)`,
            [actors[loser].userId, slot1, randomUUID()],
          ),
        );
      },
    );
    await t.test(
      "confirmation and rescheduling are versioned; cancellation remains possible after consent withdrawal",
      async () => {
        assert.equal(
          (
            await call(
              `/bookings/me/${booking.id}/confirm`,
              "POST",
              { version: 99 },
              winner,
            )
          ).status,
          409,
        );
        let response = await call(
          `/bookings/me/${booking.id}/confirm`,
          "POST",
          { version: 1 },
          winner,
        );
        assert.equal(response.status, 201);
        assert.equal(response.body.status, "confirmed");
        const occupied = await hold(slot2, loser);
        assert.equal(occupied.status, 201);
        assert.equal(
          (
            await call(
              `/bookings/me/${booking.id}/reschedule`,
              "POST",
              { version: 2, slotId: slot2 },
              winner,
            )
          ).status,
          409,
        );
        assert.equal(
          (await call(`/bookings/me/${booking.id}`, "GET", undefined, winner))
            .body.slot_id,
          slot1,
        );
        response = await call(
          `/bookings/me/${booking.id}/reschedule`,
          "POST",
          { version: 2, slotId: slot3 },
          winner,
        );
        assert.equal(response.status, 201);
        assert.equal(response.body.version, 3);
        await db.query(
          `UPDATE consents SET revoked_at=now() WHERE patient_user_id=$1`,
          [actors[winner].userId],
        );
        assert.equal((await hold(slot1, winner)).status, 403);
        assert.equal(
          (
            await call(
              `/bookings/me/${booking.id}/cancel`,
              "POST",
              { version: 3 },
              winner,
            )
          ).body.status,
          "cancelled",
        );
        assert.equal(
          (
            await call(
              `/bookings/me/${booking.id}/cancel`,
              "POST",
              { version: 3 },
              winner,
            )
          ).status,
          201,
        );
        await db.query(
          `UPDATE consents SET revoked_at=NULL WHERE patient_user_id=$1`,
          [actors[winner].userId],
        );
        await db.query(
          `UPDATE bookings SET hold_expires_at=now()-interval '1 second' WHERE id=$1`,
          [occupied.body.id],
        );
        assert.equal(
          (
            await call(
              `/bookings/me/${occupied.body.id}/confirm`,
              "POST",
              { version: 1 },
              loser,
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/bookings/me/${occupied.body.id}`,
              "GET",
              undefined,
              loser,
            )
          ).body.status,
          "expired",
        );
        assert.equal((await hold(slot2, winner)).status, 201);
      },
    );
    await t.test(
      "paid holds cannot self-confirm; suspended eligibility and configured notice periods are enforced",
      async () => {
        const paidInput = {
          ...serviceInput,
          name: "Paid consultation",
          priceMinor: 500000,
        };
        const paid = (
          await call("/directory/admin/services", "POST", paidInput, "admin")
        ).body.id;
        const paidSlot = (
          await call(
            "/bookings/admin/slots",
            "POST",
            { serviceId: paid, startsAt: at(12) },
            "admin",
          )
        ).body.id;
        const paidHold = await hold(paidSlot, loser);
        assert.equal(paidHold.status, 201);
        assert.equal(paidHold.body.price_minor, 500000);
        assert.equal(
          (
            await call(
              `/bookings/me/${paidHold.body.id}/confirm`,
              "POST",
              { version: 1 },
              loser,
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/bookings/me/${paidHold.body.id}/confirm`,
              "POST",
              { version: 1, paid: true },
              loser,
            )
          ).status,
          400,
        );
        await db.query(
          `UPDATE provider_profiles SET status='suspended' WHERE id=$1`,
          [provider],
        );
        assert.equal((await hold(slot3, winner)).status, 409);
        await db.query(
          `UPDATE provider_profiles SET status='verified' WHERE id=$1`,
          [provider],
        );
        const restricted = {
          ...serviceInput,
          name: "Notice consultation",
          cancellationNoticeMinutes: 525600,
          rescheduleNoticeMinutes: 525600,
        };
        const restrictedService = (
          await call("/directory/admin/services", "POST", restricted, "admin")
        ).body.id;
        const restrictedSlot = (
          await call(
            "/bookings/admin/slots",
            "POST",
            { serviceId: restrictedService, startsAt: at(13) },
            "admin",
          )
        ).body.id;
        const restrictedHold = (await hold(restrictedSlot, winner)).body;
        assert.equal(
          (
            await call(
              `/bookings/me/${restrictedHold.id}/confirm`,
              "POST",
              { version: 1 },
              winner,
            )
          ).status,
          201,
        );
        assert.equal(
          (
            await call(
              `/bookings/me/${restrictedHold.id}/cancel`,
              "POST",
              { version: 2 },
              winner,
            )
          ).status,
          409,
        );
        assert.equal(
          (
            await call(
              `/bookings/me/${restrictedHold.id}/reschedule`,
              "POST",
              { version: 2, slotId: slot3 },
              winner,
            )
          ).status,
          409,
        );
        const events = (await db.query("SELECT type FROM booking_events")).rows;
        assert.ok(events.some((x) => x.type === "rescheduled"));
        assert.ok(events.some((x) => x.type === "cancelled"));
        const audits = (
          await db.query(
            `SELECT * FROM audit_events WHERE resource_type='booking'`,
          )
        ).rows;
        assert.ok(audits.length > 8);
        assert.doesNotMatch(JSON.stringify(audits), /consultation|PRIVATE/);
      },
    );
  } finally {
    await app.close();
    await db.close();
  }
});

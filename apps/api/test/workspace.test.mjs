import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { seed } from "../scripts/seed-demo.mjs";
import { WorkspaceService } from "../dist/modules/workspace/workspace.service.js";

test("portal workspace lists run against demo data and stay scoped", async () => {
  const db = new PGlite();
  const dir = new URL("../src/database/migrations/", import.meta.url);
  for (const file of (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort()) await db.exec(await readFile(new URL(file, dir), "utf8"));
  const client = {
    query: async (sql, values) => {
      const r = await db.query(sql, values);
      return { rows: r.rows, rowCount: r.affectedRows ?? 0 };
    },
    release() {},
  };
  await db.exec("BEGIN");
  await seed(client);
  await db.exec("COMMIT");
  const service = new WorkspaceService({ pool: { connect: async () => client } });
  const one = async (sql) => (await db.query(sql)).rows[0];

  const provider = await one("SELECT user_id FROM provider_profiles ORDER BY display_name LIMIT 1");
  const patient = await one("INSERT INTO users(email,status) VALUES('ws-patient@example.test','active') RETURNING id");
  await db.query("INSERT INTO user_profiles(user_id,first_name,last_name,contact_phone) VALUES($1,'Ada','Okafor','+2348000000000')", [patient.id]);
  const slot = await one(`SELECT s.id,d.price_minor FROM appointment_slots s JOIN directory_services d ON d.id=s.service_id JOIN provider_profiles p ON p.id=s.provider_id WHERE p.user_id='${provider.user_id}' AND s.starts_at>now() ORDER BY s.starts_at LIMIT 1`);
  await db.query(
    "INSERT INTO bookings(patient_user_id,slot_id,idempotency_key,status,hold_expires_at,price_minor,currency,cancellation_notice_minutes,reschedule_notice_minutes) VALUES($1,$2,gen_random_uuid(),'confirmed',now(),$3,'NGN',60,60)",
    [patient.id, slot.id, slot.price_minor],
  );

  const patients = await service.patients(provider.user_id);
  assert.equal(patients.items.length, 1);
  assert.equal(patients.items[0].name, "Ada O.");
  assert.ok(patients.items[0].nextVisit);
  assert.equal((await service.artifacts(provider.user_id, "prescription")).items.length, 0);
  assert.equal((await service.earnings(provider.user_id)).totals.grossMinor, 0);
  assert.equal((await service.reviews(provider.user_id)).count, 0);
  assert.ok((await service.services(provider.user_id)).items.length >= 1);
  await assert.rejects(service.patients(patient.id));

  const org = await one("SELECT organization_id AS id FROM partner_profiles WHERE category='pharmacy' LIMIT 1");
  const summary = await service.partnerSummary(provider.user_id, org.id);
  assert.equal(summary.counts.pharmacyProducts, 10);
  assert.equal((await service.inventory(provider.user_id, org.id)).medicines.length, 10);
  const clinic = await one(`SELECT d.organization_id AS id FROM directory_services d JOIN provider_profiles p ON p.id=d.provider_id WHERE p.user_id='${provider.user_id}' LIMIT 1`);
  assert.equal((await service.partnerBookings(provider.user_id, clinic.id)).bookings[0].patientFirstName, "Ada");
  assert.ok(Array.isArray((await service.organizations(provider.user_id)).items));
  assert.ok(Array.isArray((await service.policies(provider.user_id)).items));
  for (const kind of [undefined, "pharmacy", "equipment", "tests"]) assert.ok(Array.isArray((await service.orders(provider.user_id, kind)).items));
  await db.close();
});

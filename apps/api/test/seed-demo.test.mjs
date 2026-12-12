import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { remove, seed } from "../scripts/seed-demo.mjs";

test("demo seed fills every catalogue, can run twice, and can be removed", async () => {
  const db = new PGlite();
  const dir = new URL("../src/database/migrations/", import.meta.url);
  for (const file of (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort()) await db.exec(await readFile(new URL(file, dir), "utf8"));
  const c = { query: async (sql, values) => { const r = await db.query(sql, values); return { rows: r.rows, rowCount: r.affectedRows ?? 0 }; } };
  const one = async (sql) => (await db.query(sql)).rows[0].n;

  await db.exec("BEGIN");
  const first = await seed(c);
  await db.exec("COMMIT");
  await db.exec("BEGIN");
  const second = await seed(c);
  await db.exec("COMMIT");
  assert.ok(first.slots > 500);
  assert.equal(second.slots, 0, "running again doesn't duplicate times");

  assert.equal(await one("SELECT count(DISTINCT provider_id)::int AS n FROM bookable_services"), 17);
  assert.ok((await one("SELECT count(*)::int AS n FROM bookable_services WHERE mode='telehealth'")) >= 12);
  assert.ok((await one("SELECT count(*)::int AS n FROM appointment_slots s JOIN bookable_services b ON b.id=s.service_id WHERE s.starts_at>now()")) > 500);
  assert.equal(await one("SELECT count(*)::int AS n FROM partner_profiles WHERE category IN ('clinic','hospital') AND status='verified'"), 5);
  assert.equal(await one("SELECT count(*)::int AS n FROM pharmacy_products p JOIN partner_profiles pp ON pp.organization_id=p.organization_id WHERE pp.category='pharmacy' AND pp.status='verified' AND p.active"), 50);
  assert.equal(await one("SELECT count(*)::int AS n FROM care_offerings o JOIN bookable_services s ON s.id=o.service_id WHERE o.active AND o.kind IN ('laboratory','imaging')"), 21);
  assert.equal(await one("SELECT count(*)::int AS n FROM care_offerings o JOIN bookable_services s ON s.id=o.service_id WHERE o.active AND s.category='wellness'"), 5);
  assert.equal(
    await one("SELECT count(*)::int AS n FROM equipment_products p JOIN partner_profiles o ON o.organization_id=p.organization_id WHERE p.active AND p.compliance_approved AND o.category='equipment_vendor' AND o.status='verified' AND o.verification_expires_at>now()"),
    22,
  );
  assert.equal(await one("SELECT count(*)::int AS n FROM help_articles WHERE published"), 5);
  assert.equal(await one("SELECT count(*)::int AS n FROM provider_profiles WHERE display_name NOT LIKE '%(Demo)'"), 0);

  await db.exec("BEGIN");
  assert.equal(await remove(c), "deleted");
  await db.exec("COMMIT");
  assert.equal(await one("SELECT count(*)::int AS n FROM users"), 0);
  assert.equal(await one("SELECT count(*)::int AS n FROM organizations"), 0);
  assert.equal(await one("SELECT count(*)::int AS n FROM equipment_products"), 0);
  await db.close();
});

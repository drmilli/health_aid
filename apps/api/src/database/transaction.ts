import { ConflictException, ServiceUnavailableException } from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "./database.service";
export async function transaction<T>(
  db: DatabaseService,
  work: (c: PoolClient) => Promise<T>,
): Promise<T> {
  if (!db.pool) throw new ServiceUnavailableException();
  const c = await db.pool.connect();
  try {
    await c.query("BEGIN");
    const result = await work(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    if (
      e &&
      typeof e === "object" &&
      "code" in e &&
      ["23505", "23514"].includes(String(e.code))
    )
      throw new ConflictException();
    throw e;
  } finally {
    c.release();
  }
}
export async function audit(
  c: PoolClient,
  actor: string | null,
  kind: string,
  id: string,
  action = "write",
) {
  await c.query(
    "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,$2,$3,$4)",
    [actor, action, kind, id],
  );
}

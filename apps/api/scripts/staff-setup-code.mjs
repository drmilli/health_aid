// Issues a one-time passkey setup code for an existing staff member (72 hours, 5 tries).
// Usage: pnpm --filter @health-aid/api staff:setup-code -- <email> [--replace]
//   --replace also removes the person's existing passkeys and signs them out everywhere
//   (for a lost or replaced device). Give the code to the person over a separate channel
//   (in person or by phone), never in the same email account it protects.
import { config } from "dotenv";
import { Pool } from "pg";
import { parseEnvironment } from "../dist/config/environment.js";
import {
  newSetupCode,
  setupCodeHash,
} from "../dist/modules/auth/staff-setup-code.js";
config({ path: [".env", "../../.env"], quiet: true });

const args = process.argv.slice(2).filter((value) => value !== "--");
const email = args
  .find((value) => !value.startsWith("--"))
  ?.trim()
  .toLowerCase();
const replace = args.includes("--replace");
if (!email) {
  process.stderr.write("Usage: staff:setup-code -- <email> [--replace]\n");
  process.exit(2);
}
const env = parseEnvironment(process.env);
if (!env.DATABASE_URL || !env.AUTH_OTP_SECRET) {
  process.stderr.write("DATABASE_URL and AUTH_OTP_SECRET are required.\n");
  process.exit(2);
}
const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
  statement_timeout: 30000,
});
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const user = (
    await client.query(
      `SELECT u.id FROM users u WHERE lower(u.email)=$1 AND u.status='active'
       AND EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role NOT IN ('patient','caregiver'))`,
      [email],
    )
  ).rows[0];
  if (!user) throw new Error("No active staff account with that email.");
  if (replace) {
    await client.query(
      "UPDATE staff_passkeys SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
      [user.id],
    );
    await client.query(
      "UPDATE auth_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1",
      [user.id],
    );
  }
  const code = newSetupCode();
  await client.query(
    `INSERT INTO staff_setup_codes(user_id,code_hash,expires_at,created_by) VALUES($1,$2,now()+interval '72 hours',$3)
     ON CONFLICT(user_id) DO UPDATE SET code_hash=EXCLUDED.code_hash,expires_at=EXCLUDED.expires_at,attempts=0,created_by=EXCLUDED.created_by,created_at=now()`,
    [
      user.id,
      setupCodeHash(env.AUTH_OTP_SECRET, user.id, code),
      "staff-setup-code script",
    ],
  );
  await client.query(
    "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$1)",
    [user.id],
  );
  await client.query("COMMIT");
  process.stdout.write(
    `Setup code for ${email} (valid 72 hours, one use${replace ? "; old passkeys removed" : ""}):\n\n  ${code}\n\n`,
  );
} catch (error) {
  await client.query("ROLLBACK");
  process.stderr.write(
    `${error instanceof Error && error.message.startsWith("No active") ? error.message : "Could not issue a setup code; check database configuration."}\n`,
  );
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}

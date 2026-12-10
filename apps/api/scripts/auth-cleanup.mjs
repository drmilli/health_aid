import { config } from "dotenv";
import { Pool } from "pg";
import { parseEnvironment } from "../dist/config/environment.js";
config({ path: [".env", "../../.env"], quiet: true });
async function cleanup() {
  const env = parseEnvironment(process.env);
  if (!env.DATABASE_URL) throw new Error();
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
    statement_timeout: 30000,
  });
  try {
    await pool.query(
      "DELETE FROM email_otp_challenges WHERE expires_at<=now()",
    );
    await pool.query("DELETE FROM auth_rate_limits WHERE reset_at<=now()");
    await pool.query("DELETE FROM staff_sign_in_tickets WHERE expires_at<=now()");
    await pool.query("DELETE FROM staff_setup_codes WHERE expires_at<=now()");
    await pool.query(
      "DELETE FROM auth_sessions WHERE refresh_expires_at<=now() OR revoked_at IS NOT NULL",
    );
    process.stdout.write("Expired authentication state removed.\n");
  } finally {
    await pool.end();
  }
}
cleanup().catch(() => {
  process.stderr.write(
    "Authentication cleanup failed; check database configuration.\n",
  );
  process.exitCode = 1;
});

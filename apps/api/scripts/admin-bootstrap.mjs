// First-time setup: makes one account the first Health Aid administrator, and can switch wallet top-ups on.
//
//   corepack pnpm admin:bootstrap -- you@example.com
//   corepack pnpm admin:bootstrap -- you@example.com --wallet 500000,100000
//
// --wallet takes the largest wallet balance and the largest single top-up, in naira.
// It only works while there is no administrator yet (and only sets wallet limits while none exist):
// after that, use the portal (Staff access, Wallet settings), which keeps a record of who changed what.
// Then run `corepack pnpm staff:setup-code -- you@example.com` to get the code for setting up your passkey.
import { config } from "dotenv";
import { Client } from "pg";

config({ path: [".env", "../../.env"], quiet: true });

const args = process.argv.slice(2).filter((value) => value !== "--");
const email = args.find((value) => !value.startsWith("--") && value.includes("@"))?.trim().toLowerCase();
const walletIndex = args.indexOf("--wallet");
const walletArg = walletIndex >= 0 ? args[walletIndex + 1] : undefined;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Usage: admin:bootstrap -- <email> [--wallet <max balance>,<max top-up>]   (amounts in naira)");
let limits = null;
if (walletIndex >= 0) {
  const parts = (walletArg ?? "").split(",").map((part) => Number(part.replace(/[_\s₦]/g, "")));
  if (parts.length !== 2 || parts.some((n) => !Number.isInteger(n) || n < 1 || n > 20_000_000) || parts[1] > parts[0])
    fail("--wallet needs two whole naira amounts, e.g. --wallet 500000,100000. The top-up limit can't be more than the balance limit.");
  limits = { balance: parts[0] * 100, topup: parts[1] * 100 };
}

const connectionString = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
if (!connectionString) fail("DIRECT_DATABASE_URL is required.");
const client = new Client({ connectionString, connectionTimeoutMillis: 8000, statement_timeout: 30000 });

try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(726432)");
  const admins = (await client.query("SELECT count(*)::int AS n FROM user_roles WHERE role='admin'")).rows[0].n;
  let user = (await client.query("SELECT id,status FROM users WHERE lower(email)=$1", [email])).rows[0];
  const alreadyAdmin = user ? (await client.query("SELECT 1 FROM user_roles WHERE user_id=$1 AND role='admin'", [user.id])).rows.length > 0 : false;
  if (admins > 0 && !alreadyAdmin) throw new Error("An administrator already exists. Ask them to give you access in the portal under Staff access.");
  if (!user) {
    user = (await client.query("INSERT INTO users(email,status) VALUES($1,'active') RETURNING id,status", [email])).rows[0];
  } else if (user.status !== "active") {
    await client.query("UPDATE users SET status='active',updated_at=now() WHERE id=$1", [user.id]);
  }
  await client.query("INSERT INTO user_roles(user_id,role) VALUES($1,'admin') ON CONFLICT DO NOTHING", [user.id]);
  await client.query("INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','admin',$1)", [user.id]);

  let walletNote = "";
  if (limits) {
    const existing = (await client.query("SELECT count(*)::int AS n FROM wallet_policies")).rows[0].n;
    if (existing > 0) {
      walletNote = "Wallet limits already exist, so they weren't changed. Use Wallet settings in the portal.";
    } else {
      const policy = (
        await client.query(
          "INSERT INTO wallet_policies(enabled,max_balance_minor,max_transaction_minor,evidence_reference,created_by) VALUES(true,$1,$2,'first-admin-setup',$3) RETURNING id",
          [limits.balance, limits.topup, user.id],
        )
      ).rows[0];
      await client.query("INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','wallet',$2)", [user.id, policy.id]);
      walletNote = `Wallet top-ups are on: up to ₦${(limits.balance / 100).toLocaleString("en-NG")} balance, ₦${(limits.topup / 100).toLocaleString("en-NG")} per top-up.`;
    }
  }
  await client.query("COMMIT");
  process.stdout.write(
    `${alreadyAdmin ? "Already an administrator" : "Administrator access granted"} for ${email}.\n` +
      (walletNote ? `${walletNote}\n` : "") +
      `Next: corepack pnpm staff:setup-code -- ${email}   (gives you the code to set up your passkey for the portal)\n`,
  );
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  process.stderr.write(`Setup failed. ${String(error?.message ?? "").replace(/postgres(ql)?:\/\/\S+/g, "[database url]")}\n`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}

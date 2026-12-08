# Hosting the API on Render

The API (`apps/api`) and its scheduled workers deploy to Render from [`render.yaml`](../../render.yaml) at the repository root (a Render "Blueprint"). The database stays on Neon and files on Cloudinary. The frontends stay on Vercel (see [vercel.md](vercel.md)).

## What the Blueprint creates

| Service | Type | Runs | Why |
|---|---|---|---|
| `health-aid-api` | Web service | `pnpm --filter @health-aid/api start` | The API. Health check: `/v1/health/ready` (fails if the database is unreachable). |
| `health-aid-payments-process` | Cron, every 2 min | `payments:process` | Verifies Paystack events and confirms paid bookings. **Paid bookings stay "awaiting payment" without it.** |
| `health-aid-operations-process` | Cron, every 5 min | `operations:process` | Credits wallet top-ups, sends notifications, moves orders on, expires holds and prescriptions, reminders. |
| `health-aid-files-process` | Cron, every 5 min | `files:process` | Sends uploads to the malware scanner. Uploads stay quarantined until scanned. |
| `health-aid-daily-cleanup` | Cron, 02:30 UTC | auth and telehealth cleanup | Deletes expired sign-in codes, sessions and telehealth data. |

All five share the **`health-aid-api` environment group**, so a secret is set once. New SQL migrations run automatically before each API deploy (`preDeployCommand`, which uses `DIRECT_DATABASE_URL`).

Plans: everything is set to `starter`. The free web plan sleeps when idle and has no pre-deploy step or cron jobs, so it can't run this setup. Region is Frankfurt (closest Render region to Nigeria). Choose your Neon region near it.

## One-time setup

1. **Database (Neon).** Create the project, then copy two connection strings: the **pooled** one (host contains `-pooler`) and the **direct** one. Both must end with `?sslmode=verify-full`.
2. **Blueprint.** In Render: **New → Blueprint**, connect the GitHub repository, branch `main`. Render reads `render.yaml` and lists the five services and the environment group. Apply it.
   The first deploy fails its health check because there is no database yet. That's expected.
3. **Secrets.** Copy [`apps/api/.env.render.example`](../../apps/api/.env.render.example) to `apps/api/.env.render` (git-ignored), fill it in, then in Render open **Environment Groups → health-aid-api → Add from .env** and paste it. At minimum fill in:
   - `CORS_ORIGINS`: the patient app and portal addresses (HTTPS, no trailing slash)
   - `DATABASE_URL` and `DIRECT_DATABASE_URL`
   - `DATA_PROCESSING_CONSENT_VERSION` and `TELEHEALTH_CONSENT_VERSION`
4. **Deploy.** Open `health-aid-api` → **Manual Deploy → Deploy latest commit**. The pre-deploy step applies all migrations; the deploy goes live once `/v1/health/ready` returns 200.
5. **Custom domains (required for sign-in; see below).** Add `api.YOUR-DOMAIN` to `health-aid-api` under **Settings → Custom Domains**, and the app domains on Vercel.
6. **Frontends.** On Vercel set `NEXT_PUBLIC_API_BASE_URL=https://api.YOUR-DOMAIN/v1` for both apps, and `NEXT_PUBLIC_DATA_PROCESSING_CONSENT_VERSION` and `NEXT_PUBLIC_TELEHEALTH_CONSENT_VERSION` (patient app) to the same values as the API's, then redeploy them.
7. **Turn features on** as their accounts are ready (all in the environment group, then redeploy):
   - Sign-in email (Gmail): `GMAIL_USER` (the sending Google account) and `GMAIL_APP_PASSWORD` (a Google app password, which needs 2-Step Verification on that account), then `EMAIL_PROVIDER=gmail`. `EMAIL_FROM` is optional. **Patients can't sign in until this is done.** Gmail sends over SMTP, which Render blocks on free instances; the `starter` plan in `render.yaml` allows it. Gmail allows about 500 emails a day from a personal account and 2,000 from Google Workspace. (Resend remains an option: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_PROVIDER=resend`.)
   - Clinician portal: `WEBAUTHN_RP_ID` (your domain) and `WEBAUTHN_ORIGINS` (the portal's address, also added to `CORS_ORIGINS`). Then issue each clinician a setup code with `pnpm --filter @health-aid/api staff:setup-code -- <email>` (needs `DATABASE_URL` and `AUTH_OTP_SECRET`); see [staff-sign-in.md](../api/staff-sign-in.md).
   - Payments: `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, `PAYMENT_RETURN_URL`. In the Paystack dashboard set the webhook URL to `https://api.YOUR-DOMAIN/v1/payments/webhooks/paystack`.
   - Then the admin steps in the app: finance policy, wallet policy, AI policy. See [finance-records-and-safeguards.md](../api/finance-records-and-safeguards.md).

## Sign-in needs one shared domain

The API keeps patients signed in with a `SameSite=Strict` cookie. Browsers send that cookie only when the app and the API are on the **same site**. `*.vercel.app` and `*.onrender.com` are separate sites (each subdomain counts as its own site there), so with the default addresses patients are signed out on every page load.

Use one domain you own for all three, for example:

| | Address |
|---|---|
| Patient app (Vercel) | `https://app.YOUR-DOMAIN` (or the bare domain) |
| Portal (Vercel) | `https://portal.YOUR-DOMAIN` |
| API (Render) | `https://api.YOUR-DOMAIN` |

Put the app and portal addresses in `CORS_ORIGINS`. Don't relax the cookie to `SameSite=None` to avoid this. Strict is what protects the refresh token from cross-site requests.

## Settings Render handles

- **Port:** Render sets `PORT` and the API listens on it. Leave `API_PORT` unset.
- **Host:** `API_HOST=0.0.0.0` (set in `render.yaml`).
- **Client IPs:** `TRUST_PROXY_HOPS=1` makes the API take the visitor's address from the one hop Render adds. The sign-in code limit (20 requests an hour per address) depends on this. Without it every patient would share Render's proxy address, and sign-in would lock for everyone after 20 code requests an hour. A caller also can't fake their address with their own `X-Forwarded-For` header. Don't also set `TRUST_PROXY_IPS`.
- **OTP secret:** `AUTH_OTP_SECRET` is generated once by Render. Don't regenerate it casually: codes already sent stop working.
- **Node version:** 24.19.0 (`NODE_VERSION`, matching `.node-version`). pnpm comes from the `packageManager` field through Corepack.
- **API docs:** `/docs` is turned off in production. Use `docs/api/openapi.json`.

## Day to day

- A push to `main` that touches `apps/api/**` (or the lockfile) redeploys the API and rebuilds the crons. Changes that touch only the frontends don't.
- A failed migration stops the deploy, and the previous version keeps serving.
- Cron results are in each cron job's **Logs**. A run that exits non-zero (for example, failed notifications) shows as failed. It retries on the next schedule.
- Logs never contain secrets or patient details. Startup failures print only the names of invalid settings (`Invalid environment fields: ...`).

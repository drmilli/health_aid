# Hosting the frontends on Vercel

The patient app (`apps/web`) and the staff portal (`apps/portal`) deploy as **two Vercel projects** from the same GitHub repository. The API (`apps/api`) is hosted on Render: see [render.md](render.md). The apps and the API must share one domain for sign-in to work.

## One-time setup (per app)

1. In Vercel, choose **Add New → Project** and import `drmilli/health_aid`.
2. Set **Root Directory** to `apps/web` (patient app) or `apps/portal` (portal). Vercel detects Next.js and Turborepo and installs the pnpm workspace from the repository root.
3. Leave the build and install commands at their defaults.
4. Add the environment variables below, then deploy.
5. Repeat for the other app.

Each app has a `vercel.json` with `turbo-ignore`, so a push that doesn't touch an app (or the shared packages it uses) skips that app's build.

## Environment variables

Set these for **Production** and **Preview**. `NEXT_PUBLIC_*` values are built into browser code, so never put a secret in one.

| Variable | Web | Portal | Value |
|---|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | required | required | Public URL of the deployed API, e.g. `https://api.example.com/v1`. The build fails without it. |
| `NEXT_PUBLIC_DEMO_MODE` | optional | optional | `true` only for a demo/preview site that runs on sample data. Must be `false` (or unset) for real patients. |
| `NEXT_PUBLIC_DATA_PROCESSING_CONSENT_VERSION` | required for sign-up | — | Must match the API's `DATA_PROCESSING_CONSENT_VERSION`. Without it, new users can't finish their profile. |
| `ENABLE_EXPERIMENTAL_COREPACK` | `1` | `1` | Makes Vercel use the pnpm version pinned in the root `package.json`. |

Node.js 24 is pinned in each app's `package.json` (`engines.node`).

## Demo site vs real site

- **Until the API is deployed**, a Vercel site is only useful as a demo: set `NEXT_PUBLIC_DEMO_MODE=true`. `NEXT_PUBLIC_API_BASE_URL` still has to be set for the build, but real sign-in won't work. Every sample screen is labelled as sample data.
- **Payments:** on the API, set `PAYMENT_RETURN_URL` to the patient app's `/payments/return` page and schedule `payments:process` (roughly every minute). Without the worker, paid bookings never confirm.
- **For real users**, deploy the API first, then:
  - set `NEXT_PUBLIC_DEMO_MODE=false`;
  - point `NEXT_PUBLIC_API_BASE_URL` at the API;
  - add both Vercel domains to the API's allowed CORS origins (the refresh cookie needs the exact origin).

## Domains

Add custom domains under each project's **Settings → Domains**, for example `app.example.com` for the patient app and `portal.example.com` for the portal. Then update the API's allowed origins to match.

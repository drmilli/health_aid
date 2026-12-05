# Health Aid API

NestJS 11 / TypeScript backend on Node 24.19, pnpm 10.30.3. PostgreSQL via `pg`; Neon is the hosted database. Cloudinary uses its native API, not an S3 SDK.

## Run

From the repository root:

```sh
corepack pnpm install --frozen-lockfile
cp .env.example .env
corepack pnpm dev:api
```

Set Neon and Cloudinary values in `.env` when available. Never put them in `NEXT_PUBLIC_*` variables. The API can boot in development without vendor credentials; `/v1/health/live` returns 200 and `/v1/health/ready` returns 503 until a database connection works. Partial Cloudinary credentials are rejected. Production requires a database URL and HTTPS CORS origins; set `API_HOST=0.0.0.0` when deploying in a container.

- API: `http://localhost:4000/v1`
- Development OpenAPI UI: `http://localhost:4000/docs`
- Production OpenAPI routes are disabled.

## Database

Use Neon's pooled URL for `DATABASE_URL` and its direct URL for `DIRECT_DATABASE_URL`. Remote connections require `sslmode=verify-full`; copy the correct hostname/database/user from Neon. The driver must verify the remote TLS certificate. Use separate restricted runtime and migration credentials.

```sh
corepack pnpm db:migrate
```

Migrations run only on explicit command, never during startup. The runner uses a direct connection, advisory lock, per-migration transaction and checksums to reject edits to applied migrations. The initial migration covers identities, roles, organizations, memberships, consent and audit metadata; clinical, booking and financial tables are not implemented. Apply to a development Neon branch first. Back up and rehearse migrations before production; no automatic destructive rollback is provided.

Readiness currently checks database connectivity only, not schema version, Redis or storage readiness.

## Storage

The internal `STORAGE` port supports authenticated raw uploads and deletion. Uploads have opaque IDs, no patient filename/context, no public URL response and a 10 MiB limit. Header checks accept PDF/JPEG/PNG; these checks are not malware scanning or full file validation. The raw format preserves original content and avoids public derived transformations.

No upload/download HTTP endpoints are exposed yet. Before enabling clinical uploads, implement authenticated ownership, consent, audit, scanning/quarantine, validated content parsing and provider-contract checks. Sensitive downloads must pass through a revocable authenticated access path; do not hand out persistent Cloudinary signed delivery URLs. Storage deletion is internal and must be called only after approved retention/deletion authorization. Live Cloudinary encryption, account controls and processing terms still require verification; the adapter alone does not establish these assurances.

## Checks

```sh
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm build
corepack pnpm --filter @health-aid/api openapi
```

Tests cover real local HTTP behavior, config validation, default-deny authorization, the existing sensitive-data policies, Cloudinary contract behavior with a mock client, and SQL constraints using embedded PostgreSQL (PGlite). They do not validate your Neon branch, Cloudinary account or live vendor availability. HTTP tests require permission to bind a temporary localhost port.

## Current scope

Email-first patient authentication and onboarding are implemented: see [API flow and configuration](../../docs/api/email-authentication.md). Public routes are health and the explicitly designated OTP/refresh endpoints. Patient-session routes include current-patient profile editing, consent management, privacy requests and logout. All other routes remain default-denied. Staff MFA, clinical/payment endpoints and resource-level consent enforcement remain outstanding.

## Authorization

See [authorization policies and endpoints](../../docs/api/authorization.md). Existing patient routes now require explicit role permissions. Organization access requires scoped membership roles. Migration 0003 is required. Staff sign-in remains blocked until MFA is implemented; clinical resource policies still need domain evidence and endpoint integration.

## Users and profiles

See [profile, consent and privacy-request API](../../docs/api/users-and-profiles.md). Migration 0004 adds profile versions, patient-reported allergy/condition lists and privacy requests. Export/deletion submissions remain pending until fulfillment is implemented; no data is deleted by submission.

## Providers and partners

See [provider and partner management](../../docs/api/provider-and-partner-management.md). Migration 0005 adds profiles, review history and directory audit resource types. Public listings include only verified, unexpired profiles. Management and membership routes require staff MFA; real staff sessions still await the separate staff sign-in implementation. Tests use synthetic identities and PostgreSQL data, not a production bypass.

## Directory search and bookings

[Directory search and bookings API](../../docs/api/directory-search-and-bookings.md) documents migration 0006, filtered services, admin-configured pricing/notice periods, slots, atomic holds and patient appointment changes. Only free bookings can confirm until payment reconciliation is implemented. Booking outbox events are stored but not delivered; staff MFA remains a prerequisite for catalogue/slot management.

## Telehealth and clinical workflows

[Telehealth and clinical API](../../docs/api/telehealth-and-clinical.md) documents migration 0007, intake, consultations, chat, media leases and reviewed clinical artifacts. Video is disabled by default. Set approved consent/version and vendor configuration before testing media. Schedule `telehealth:cleanup` for room revocation/expiry; no scheduler or live vendor connection has been deployed. Staff MFA issuance and approved prescribing configuration remain launch dependencies.

Finance, clinical safeguards and record/file APIs are documented in
[`docs/api/finance-records-and-safeguards.md`](../../docs/api/finance-records-and-safeguards.md).
Build before running `payments:process` and `files:process`; deploy these commands as recurring workers.
Whop NGN checkout is disabled by default. Files remain quarantined until the configured private scanner approves them.

Notifications, support, admin operations and pharmacy are documented in
[`docs/api/notifications-support-admin-pharmacy.md`](../../docs/api/notifications-support-admin-pharmacy.md).
After building, schedule `operations:process` for booking notifications/reminders,
notification delivery and unpaid pharmacy reservation expiry. External channels
are opt-in and require configured credentials; provider acceptance is not delivery confirmation.

Diagnostics, preventive services, wallet and logistics contracts and rollout gates: [`docs/api/diagnostics-preventive-wallet-logistics.md`](../../docs/api/diagnostics-preventive-wallet-logistics.md). Migration `0010` adds these domains. The operations worker now also reconciles wallet top-ups, sends clinician-scheduled preventive reminders and queues abandoned diagnostic files for deletion. Wallet transactions remain disabled until an admin records an enabled, approved policy.

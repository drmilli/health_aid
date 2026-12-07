# Finance, records, file handling and clinical safeguards

Implemented backend slice, 2026-12-04. Apply migration `0008_safeguards_finance_files.sql` through the normal migration runner after reviewing the schema. No remote database migration, real payment, payout, refund, clinical upload or vendor sandbox transaction was performed during implementation.

## Clinical safeguards

- Admin: `POST /v1/clinical/safeguards/protocols` creates an immutable specialty/version protocol with validated screening questions, instructions, emergency contacts and an approval evidence reference. Approved clinical content must be supplied by the responsible clinical team; no crisis questionnaire, risk score or emergency number is seeded.
- Patient or current treating clinician: `GET /v1/clinical/safeguards/consultations/:id/protocol` and `GET .../:id/assessments` use the existing consultation access checks. Admins cannot read assessments.
- Current treating clinician: `POST .../:id/assessments` records answers and a human-selected `routine`, `urgent` or `crisis` assessment. Required answers and field types are validated. Urgent/crisis assessments enter `escalated` state.
- `POST .../:id/assessments/:assessment/resolve` requires the current version and a documented human handoff/resolution. Unresolved escalations prevent consultation completion. Crisis escalation does not grant additional access or disclose records to emergency contacts.
- Existing verified licence, prescribing-scope, approved formulary, restricted-drug rejection and reviewed-artifact controls remain in force. This is clinician-led screening and escalation tracking, not automated triage, emergency dispatch or a clinically validated decision-support system. Cancellation/consent withdrawal does not grant continued clinician access; operational crisis handoff procedures are still required.

## Payments

All amounts are integer kobo; currency is NGN. No FX conversion, wallet, subscriptions or card storage is introduced.

1. An admin creates an immutable policy at `POST /v1/admin/finance/policies` with `commissionBps`, `settlementDelayDays` and `evidenceReference`. There are no assumed policy values. The latest policy is snapshotted by reference at checkout.
2. An onboarded patient calls `POST /v1/payments/checkout` with `bookingId`, `provider` (`paystack` or `whop`) and a UUID `idempotencyKey`. Ownership, current consent, eligible service and unexpired hold are checked. Price and beneficiary come from the booking/service, never the request. One payment intent per booking prevents switching providers into a second simultaneous charge; a new booking is required for a new intent.
3. The API returns a vendor-hosted `checkout_url`. A redirect never confirms a booking. Retry with the same key and booking. A vendor timeout leaves the durable intent pending; Paystack uses the same unique reference and Whop the same idempotency key.
4. `POST /v1/payments/webhooks/paystack` and `/whop` verify the raw request body before storing a minimal durable event. Configure Nest with `rawBody: true`, as in `main.ts`. Paystack supports its timestamped signing secret (preferred, 5-minute tolerance) or legacy HMAC-SHA512 when no signing secret is configured. Whop verifies timestamped HMAC-SHA256. Malformed/invalid signatures are rejected.
5. Run `pnpm --filter @health-aid/api payments:process` after building, or `node apps/api/scripts/payments-process.mjs` from the repository root. Each run processes up to 50 pending events; schedule it regularly and alert on nonzero failures. Events remain pending on verification/database failures. Configure scheduler overlap/concurrency and monitoring before deployment.
6. Reconciliation retrieves the payment directly from the vendor and matches local reference, provider, amount and currency. Whop also checks the merchant account. Booking confirmation and settlement accrual commit in the same database transaction. Duplicate events do not duplicate accruals. Late payments become `paid_unallocated`; mismatches, reversals and refund/dispute events become `review_required`. Neither reclaims an expired booking slot.

Return page: set `PAYMENT_RETURN_URL` (for example `https://app.example.com/payments/return`) and the API passes it to Paystack as `callback_url`. It must be on one of `CORS_ORIGINS`, with no query or fragment, and HTTPS in production. Paystack appends `?reference=<payment id>`. The patient app's `/payments/return` page only reads `GET /v1/payments/:id` until the status leaves `pending`; it never treats the redirect as proof. Bookings are confirmed only by `payments:process`, so schedule that worker (for example every minute) or paid bookings stay pending until their hold expires.

Patient receipt/status: `GET /v1/payments/:id` (JSON payment confirmation, not a statutory tax invoice). Admin re-verification: `POST /v1/admin/finance/payments/:id/reconcile`. Whop pending intents without a received vendor payment ID need webhook delivery/resend; do not accept a client-supplied payment ID as proof.

`WHOP_MODE` defaults to `sandbox`; `WHOP_NGN_ENABLED` defaults to `false`. Whop checkout requires explicit enablement, account credentials and successful validation of NGN support for the merchant/product. The adapter uses the current v1 checkout configuration with an inline one-time NGN variant, disables adaptive pricing, and pins API requests to `2026-12-01`. Test this contract against the merchant sandbox before enabling it. Checkout metadata contains only an opaque payment reference, not clinical details. Paystack needs the patient's billing email; no specialty, diagnosis or clinical content is sent.

## Settlements and refunds

- `GET /v1/admin/finance/settlements` lists paginated accruals; `GET /v1/organizations/:organizationId/settlements` exposes only financial statement fields to an authorized facility manager in that organization.
- Each accrual snapshots gross, commission and net, with `gross = commission + net`. Commission rounds down to whole kobo. The configured delay starts at verified collection. Vendor processing fees, taxes and provider-vs-partner payroll allocation are not silently deducted; those policies need separate approved accounting treatment.
- `POST /v1/admin/finance/settlements/:id` takes `version`, `action` (`approve`, `block`, `reconcile`), `evidenceReference`, and `externalReference`. Approval requires a paid, still-confirmed booking whose scheduled end has passed, elapsed delay and no unresolved refund. This does not establish clinical attendance: the approving operator must verify fulfilment evidence.
- Reconciliation records an externally executed payout; it requires an approved settlement, a different administrator, current eligibility and a unique transfer reference. There is **no API-initiated money transfer**. Beneficiary onboarding, provider-specific payout execution, bank reconciliation, fees/tax accounting and reversals after payout remain launch work.
- Patient `POST /v1/payments/:id/refunds` creates/reuses a full-payment refund-review request and blocks unpaid settlement accruals. Admin `GET /v1/admin/finance/refunds` and `POST /v1/admin/finance/refunds/:id/review` support approval/rejection and recording externally completed refunds with evidence. Completion requires a second administrator and a unique external reference. These endpoints do not send a refund to the payment vendor; partial refunds and automated refund execution remain unimplemented. Never label an approved request as completed before vendor reconciliation.
- All finance administration requires `admin:finance:manage` and the existing staff MFA gate. Production staff authentication/MFA issuance is still a separate deployment blocker.

## Health records and files

- `GET /v1/records/timeline` lists the patient's consultation timeline. `GET /v1/records/consultations/:id?offset=0` combines reviewed clinical artifacts (patients) or permitted drafts/reviewed artifacts (current treating clinician) and file metadata through domain services. Each collection is paginated with 50 items.
- Access follows the existing exact patient/treating-provider, live consent and licence checks. Admin, caregiver, organization membership and share grants do not override sensitive-record restrictions. Historical patient access is retained; treating-provider access is limited by the existing consultation policy.
- `POST /v1/records/consultations/:id/files` accepts `idempotencyKey` and canonical `contentBase64` for PDF, JPEG or PNG, maximum 10 MiB decoded. Uploads require waiting/active consultation access. Original filenames, public vendor URLs and clinical metadata are not sent to Cloudinary. The JSON parser is bounded to 14 MiB; deployment ingress also needs request/concurrency/rate limits.
- Metadata and opaque public ID are reserved before uploading authenticated raw assets. Files move through `uploading` → `quarantined` → `clean`/`rejected`. Matching-key retries with different bytes are rejected. Uploads stranded for over an hour are cleaned up by the worker. The existing magic-byte check is a format allowlist, **not malware detection or full format validation**.
- Configure a private scanner using `FILE_SCAN_URL` (HTTPS) and `FILE_SCAN_TOKEN`. Its contract is `POST` binary bytes, bearer token and `X-Content-SHA256`; response `{ "sha256": "matching hash", "clean": true|false, "reference": "scan evidence id" }`. Only this trusted service can release a file. Its implementation must perform malware and complete-format validation; no scanner product is bundled. No scanner/error means no downloadable file. Clinical vendor/data-processing approval is required before configuring an external scanning service.
- Run `files:process` / `node apps/api/scripts/files-process.mjs` regularly. It processes up to 20 scans and 20 deletions per run, checks current data-processing consent before scanning and releasing, records audit metadata, and reports only counts. Invalid/failed scans remain quarantined for retry. No file content appears in operational logs.
- `GET /v1/records/consultations/:id/files/:fileId` checks current access, clean status and content hash, then proxies Cloudinary bytes as an attachment with `no-store` and `nosniff`. The expiring vendor URL stays server-side. No browser-usable signed storage URL is exposed.
- `DELETE .../files/:fileId` permits the original uploader to withdraw their attachment and queues retryable Cloudinary deletion. Download access ends immediately; vendor deletion follows the worker. Reviewed clinical artifacts are unaffected. Approved retention/legal-hold requirements must be added before clinical launch; this endpoint is not a complete privacy-request deletion workflow.

Shared client contracts are in `packages/types/src/api/finance-records.ts`. Downloads are binary: use an authenticated fetch and temporary browser Blob URL, then revoke it. Do not put bearer tokens in URLs.

## Validation and remaining release checks

Synthetic integration tests cover configured screening, escalation resolution, quarantine/download ownership, deletion, payment idempotency, verified booking confirmation, late payments, commission arithmetic, payout separation of duties, signature tampering/timestamp windows and Whop merchant/amount/refund parsing. Existing backend regression tests also run. HTTP vendor adapters are mocked; PGlite serializes transactions, so real PostgreSQL concurrent-session race tests remain required.

Still required before launch: apply/rehearse migrations on Neon; configure/schedule workers and failure monitoring; complete staff MFA; obtain approved clinical protocols and operational handoff ownership; validate Whop/Paystack sandbox and webhook contracts, refunds and payouts; validate Cloudinary private delivery and scanner behavior; approve retention policies; implement statutory receipts/PDF/FHIR exports, privacy-request fulfilment and later lab/pharmacy record aggregation when those domains exist. No live clinical or financial readiness is implied by local tests.

## Provider references checked

- [Paystack webhook signatures](https://paystack.com/docs/payments/webhooks/)
- [Paystack server-side payment verification](https://paystack.com/docs/payments/verify-payments/)
- [Whop checkout configurations](https://docs.whop.com/api-reference/checkout-configurations/create-a-checkout-configuration)
- [Whop payment retrieval](https://docs.whop.com/api-reference/payments/retrieve-payment)
- [Whop signed webhooks](https://docs.whop.com/developer/guides/webhooks)
- [Cloudinary upload and private download API](https://cloudinary.com/documentation/image_upload_api_reference)

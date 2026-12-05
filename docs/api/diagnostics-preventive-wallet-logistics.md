# Diagnostics, preventive services, wallet and logistics

Implemented backend scope, 2026-12-05. All paths below are relative to `/v1`. Apply migration `0010_care_wallet_logistics.sql` after the existing nine migrations. No hosted database was migrated during development.

## Diagnostics and preventive bookings

Admin classifies an existing directory service using `PUT /diagnostics/admin/offerings`: `serviceId`, `kind`, `mode` (`centre` or `home`), `instructions`, `active`, and `version` for updates. Kinds: laboratory, imaging, vaccination, screening, dental, eye, wellness. Lab/imaging require the corresponding partner category; imaging home visits are not enabled. Classification and attendance mode cannot change after creation: create a new service instead. Offerings use verified directory providers/partners and existing NGN pricing, preparation instructions and slot capacity. A home-service price must include its collection fee; there is no additional logistics charge endpoint.

Public discovery:

- `GET /diagnostics/catalogue`
- `GET /preventive/catalogue` (clinical services)
- `GET /preventive/wellness` (separate wellness category)

Use existing `/bookings/availability/:serviceId`, `/bookings/holds`, free confirmation or `/payments/checkout` for paid appointments. Paystack and Whop service payments remain supported through the existing booking flow. One slot represents one appointment; grouped laboratory capacity is not implemented.

After confirmation, the patient creates a diagnostic order with `POST /diagnostics/orders`: `bookingId`, `requestKey`, explicit `consentExpiresAt`, and, for home collection, `address` and admin-defined `area`. Consent must be future-dated and at most one year ahead (an engineering maximum, not a clinical/legal retention rule). Retries must carry identical fields. An order locks the booking against rescheduling to a different slot; cancel and create a new booking/order instead.

| Route | Access / behavior |
| --- | --- |
| `GET /diagnostics/orders` | Patient's order metadata |
| `GET /diagnostics/assigned` | Current eligible treating provider's order metadata |
| `GET /diagnostics/orders/:id` | Owner or the verified provider named by the booking, with live processing/order consent |
| `PUT /diagnostics/orders/:id/consent` | Owner; `{version, active}`; cannot extend expired consent |
| `POST /diagnostics/orders/:id/receive` | Treating provider; `{version}`; centre receipt/check-in only |
| `POST /diagnostics/orders/:id/results` | Treating provider; versioned draft with report, structured values, critical flag and optional file IDs |
| `POST /diagnostics/orders/:id/results/:resultId/release` | Treating provider's explicit review/release; `{version}` |
| `GET /diagnostics/trends` | Owner's current released structured values, dates and units |

Structured values contain `code`, numeric `value`, `unit`, and optional lab-authored `referenceRange`. No automated interpretation, abnormality thresholds or unit conversion is performed. Clients should compare only matching test codes and units.

Critical drafts require an `escalationReference`; this records a clinician's documented handoff. It does **not** call emergency services or establish an approved critical-result protocol. A correction requires a reason and a new revision. Releasing it marks the previous release superseded while retaining both. Result-ready notifications contain only the standard discreet sign-in message.

Provider access ends on consent withdrawal/expiry, booking cancellation or loss of live provider/partner eligibility. Patients retain their released history. No admin, facility-manager, courier or caregiver clinical-content bypass exists. Sharing here means authorizing the booked treating provider; arbitrary recipients and public share links are not supported.

### Requests, PDFs and images

`POST /diagnostics/orders/:id/files` accepts `{requestKey, purpose, contentBase64}`. The patient uploads `purpose: "request"`; the treating provider uploads `purpose: "result"`. Limits: 10 MiB, PDF/JPEG/PNG signatures, at most 50 files per order. Files use opaque Cloudinary authenticated raw IDs under the existing clinical prefix, never public URLs. The existing scanner must return a clean verdict before a file is usable. Rejected/abandoned uploads enter the existing deletion queue. Failed uploads require a new request key; an in-progress retry returns conflict rather than racing an upload.

Result drafts attach `fileIds` from the same order's clean result files. `GET /diagnostics/orders/:id/files/:fileId` proxies bytes with fresh authorization before and after storage access. Patients cannot download result files until their revision is released. Image links refer to this authenticated endpoint, not a public vendor URL. DICOM/PACS and direct e-test-request linking remain later work; external request PDFs are supported now.

### Preventive records

`POST /preventive/records` is restricted to the service's verified treating provider after the confirmed appointment starts. Fields: `bookingId`, `notes`, optional `vaccine`, `batch`, `dose`, `dueAt`. Vaccinations require vaccine, batch and dose. One record per booking; patients read their own records at `GET /preventive/records`. A clinician-supplied future due date produces one discreet reminder through the operations worker; no vaccination schedule is inferred. Clinical content is not included in notifications.

Child/dependant access, preventive record corrections, corporate bookings, preventive-specific video/checklist publishing and wellness-product commerce are not implemented by this change. Existing support help articles remain available.

## Wallet

Wallet use is **disabled without an enabled admin policy**. `POST /admin/wallet/policies` records `enabled`, `maxBalanceMinor`, `maxTransactionMinor`, and the approval `evidenceReference`. Amounts are integer NGN kobo. This configuration records a decision; it is not evidence that licensing, KYC/AML, fraud or safeguarding obligations have been fulfilled. Those approvals and controls remain launch prerequisites. Do not enable live wallet use until they are satisfied.

| Route | Behavior |
| --- | --- |
| `GET /wallet` | Owner's ledger-derived balance, frozen state and paginated history |
| `POST /wallet/topups` | `{requestKey, amountMinor}`; Paystack checkout, no credit from a redirect |
| `GET /wallet/topups/:id` | Owner's checkout and reconciliation state |
| `POST /wallet/topups/:id/reconcile` | Re-fetch provider verification; bind reference, amount, currency and external transaction |
| `POST /wallet/purchases` | `{requestKey, bookingId}` **or** `{requestKey, pharmacyOrderId}` |
| `POST /wallet/refunds/:paymentId` | Owner elects wallet credit for an existing admin-approved, not externally completed refund |
| `POST /admin/wallet/promotions` | Propose user/amount/request key/evidence |
| `POST /admin/wallet/promotions/:id/approve` | Different admin approves exactly once |
| `PUT /admin/wallet/accounts/:id/freeze` | `{frozen, evidenceReference}`; audited |
| `GET /admin/wallet/review` | Metadata for top-ups requiring investigation |

The append-only ledger is protected by a database trigger. Balance is computed from entries rather than a separately mutable total. Account/user row locks serialize debits. The payment, booking/pharmacy confirmation, ledger debit and settlement accrual commit together, or all roll back on insufficient funds. Purchase retries cannot charge twice. Existing financial policy controls commission and settlement delay. No client-supplied purchase amount is trusted.

Top-ups currently use **Paystack only**; Whop remains available for ordinary service/order checkout. The worker polls pending top-ups every five minutes and credited ones hourly, in batches of 50. It does not rely on payment-return pages. Pending top-ups reserve balance headroom; there is no client-side cancellation of potentially paid top-ups. Disabled/frozen/over-limit wallets cannot receive new credits; money already paid but uncredited remains a reconciliation obligation, not a lost transaction.

If a credited payment is later reported reversed or inconsistent, reconciliation marks it for review and freezes the wallet without deleting ledger history. The ordinary unfreeze endpoint cannot bypass that unresolved credited reversal. Approved compensating-entry/debt-resolution and chargeback operations remain rollout work. Gateway polling is not real-time dispute monitoring.

Refunds reuse the existing approval record, prevent duplicate wallet credits, and block settlement. Already-paid partner settlements cannot be converted to wallet credit. Existing external refund/payout execution is unchanged. No cash withdrawals, peer-to-peer transfers, split wallet/card payments, promotional expiry, KYC integration or wallet-funded top-ups are included.

## Logistics

Both in-house and external operators are supported. Admin supplies the named owner, exact coverage-area identifiers, enabled service assignments and evidence. External operators require a currently verified `logistics` partner. Nursing dispatch is not included yet; couriers cannot perform home sample collection.

| Route | Behavior |
| --- | --- |
| `GET/PUT /admin/logistics/operators` | List/configure/version operators; kind, partner, owner, areas, delivery/collection service assignments |
| `PUT /admin/logistics/operators/:id/staff` | Staff, clinical qualification flag, expiry, enabled state and evidence |
| `POST /logistics/requests` | Patient's dispatched, paid pharmacy order or confirmed home diagnostic order; exactly one source plus `area` |
| `GET /admin/logistics/tasks` | Operational metadata queue, no addresses or clinical payload |
| `POST /admin/logistics/tasks/:id/assign` | Version, operator, assignee and evidence; eligibility rechecked |
| `GET /logistics/tasks` | Own patient tasks or assigned staff task metadata |
| `GET /logistics/tasks/:id` | Owner or currently eligible assigned staff; patient/facility addresses, scheduled home-collection time, status history |
| `POST /logistics/tasks/:id/transition` | Version, action and evidence reference |

Lifecycle: requested → assigned → accepted → in_transit → completed. Actions are `accept`, `collect`, `complete`, `fail`, `cancel`. Patient cancellation is limited to requested/assigned tasks and cancels the task only, not the source purchase. Failed tasks can be reassigned with an audit trail. Cancelled tasks are terminal; rebooking/cancellation recovery remains an operations workflow.

Delivery assignees need the vendor role plus the explicit admin-issued operator assignment. Collection assignees additionally require an enabled clinical qualification, current verified provider licence and provider role. All staff require MFA. Assignment alone grants no access to medicines, results, prescriptions or notes. Rechecks cover operator/staff expiry, suspension, service and area coverage, current consent and source state. Closed tasks no longer disclose addresses to assignees.

For delivery, `address` is the patient's destination and `facilityAddress` the pickup facility. For collection, `address` is the collection location and `facilityAddress` the laboratory destination; `scheduledAt` comes from the booking. A completed collection records receipt at the laboratory and permits the treating clinician's result workflow. A completed delivery updates the pharmacy order atomically. Completion requires an evidence reference to the operational handoff/proof record; no carrier API, GPS, recipient OTP, temperature monitoring or uploaded proof verification is implied. Restricted/cold-chain/inactive medicine lines cannot proceed through this path.

## Running and validating

1. Apply migrations using `DIRECT_DATABASE_URL` and the existing `db:migrate` command after a Neon migration rehearsal/backup review.
2. Configure existing Paystack, Cloudinary, file scanner and notification credentials. No new vendor secret is introduced.
3. Build the API. Schedule `operations:process` for top-up reconciliation, preventive reminders, abandoned-file cleanup, existing pharmacy expiry and notification delivery. Keep `files:process` scheduled to execute queued storage deletions, and `payments:process` for ordinary gateway events.
4. Admin configures offerings, operator coverage/staff and financial rules. Production staff MFA issuance remains an existing prerequisite.

Validation: API build, ESLint and shared-types typecheck pass; OpenAPI was regenerated. All 74 backend tests pass (including 10 tests in the new domain suite). Tests use synthetic identities, mocked vendors and all ten migrations in PGlite. They cover ownership, release/corrections, file quarantine/hash and private paths, consent revocation, wellness separation, reminders, verified credits, immutable entries, refund/promotion deduplication, insufficient funds, competing requests, reversal freezes, qualified collection, external-carrier suspension and atomic delivery. PGlite serializes clients: this does not replace real PostgreSQL multi-connection/deadlock/load tests or vendor sandbox certification.

No real patients, live money, notifications or deliveries were used during implementation. Frontend/portal screens and production deployment are separate work.

# Notifications, support, admin controls and pharmacy

Backend implementation, 2026-12-04. Apply migration `0009_operations_pharmacy.sql` using the migration runner. The changes extend the existing API and preserve its default-deny authorization, staff MFA and sensitive-record controls. No live notifications, payments, dispensing, remote migrations or customer data were used for development.

## Notifications

- `GET /v1/notifications?offset=0`: owner-only inbox, 50 items per page.
- `POST /v1/notifications/:id/read`: owner-only, idempotent read receipt.
- `GET|PUT /v1/notifications/preferences`: versioned email/SMS/push preferences. External channels default off; the in-app inbox remains available.
- `POST /v1/notifications/push-subscriptions`: `{endpoint,p256dh,auth}`. `DELETE .../:id` removes an owned subscription. Keys are validated; endpoint hosts are restricted to supported Google, Mozilla and Apple push services. There is a five-subscription limit per account. Browser service-worker registration and logout/unsubscribe integration remain frontend work.
- Every channel uses only “Health Aid update” and “Sign in to view your update.” No diagnosis, medicine, specialty, appointment date, support message, patient identifier or clinical attachment enters a notification payload. Opening a notification does not grant record access.
- Domain services enqueue deduplicated notification records and delivery jobs in their transaction. Support replies/status changes and pharmacy changes enqueue immediately. The worker consumes booking events and generates one reminder per confirmed booking revision in the hour before its start; cancelled bookings are excluded from reminder selection.
- Delivery jobs recheck preferences, account state and current contact data. Email requires a verified email address; SMS requires a verified Nigerian phone number. The current profile flow does not verify phone numbers, so SMS remains skipped until that verification workflow is added. Push subscriptions remain confidential and are never listed to administrators.
- Resend email uses the existing configuration and idempotency keys. Africa’s Talking uses `AFRICAS_TALKING_USERNAME`, `AFRICAS_TALKING_API_KEY` and optional `AFRICAS_TALKING_SENDER`; username `sandbox` selects the sandbox host. Web Push uses persistent `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`, encrypted payloads, restricted destinations, bounded requests and a short TTL.
- Delivery states are `pending`, `accepted`, `failed`, `skipped`. “Accepted” means provider acceptance, **not confirmed device delivery**. Five failed attempts use exponential backoff. Admin `GET /v1/notifications/admin/failures` and `POST .../:id/retry` inspect/requeue failures without exposing destinations or content. Retries are at least once: SMS and multi-device push may duplicate after an ambiguous response/process crash; push tags/topics support coalescing. Provider delivery-receipt webhooks and automatic expired-subscription removal remain follow-up work.

Run `pnpm --filter @health-aid/api operations:process` after building. It expires unpaid pharmacy reservations, consumes booking events/reminders, and processes notification jobs, reporting counts only. Schedule approximately every minute, monitor failures and configure ingress/worker concurrency limits. It is not deployed or scheduled automatically by this change.

## Support and help centre

Patients and other authenticated users have:

- `POST /v1/support/tickets`: `{requestKey,category,subject,message}`; categories `account`, `booking`, `payment`, `technical`, `complaint`. At most 20 unresolved tickets per user.
- `GET /v1/support/tickets`; `GET|POST /v1/support/tickets/:id/messages`. Messages use UUID `requestKey` deduplication; changed content on a reused key is rejected. Chat is durable, paginated HTTP polling, not a WebSocket implementation.
- `POST /v1/support/tickets/:id/actions`: versioned `escalate`, `close` or `reopen`, with an evidence reference.

Operations admins use corresponding `/v1/admin/support/tickets` routes. The queue exposes only category/status/assignment metadata; an admin must explicitly claim a ticket before reading its messages or replying. Claim, escalation, resolution, close and reopen transitions are versioned and audited. Escalation releases the assignment so another operator can claim it. Resolved/closed tickets reject messages until reopened. A claimed operator does not gain access to the user's medical records, consultations, prescriptions or clinical attachments.

Support content is user-supplied and private to the owner and assigned operator. Frontends must render it as text, advise users to keep clinical advice in consultations, and avoid attaching clinical records to support tickets.

`GET /v1/help` serves published articles. Admin `POST /v1/admin/support/articles` and versioned `PUT .../:id` create/edit/publish plain-text FAQ content. Draft articles are excluded from public responses. Support SLAs, staffing/on-call routing and external escalation delivery still require operational configuration.

## Admin controls

- New `admin:operations:manage` permission, granted only to the existing admin role, covers support operations, notification failure management, account-list metadata and audit access. Existing staff MFA checks apply.
- `GET /v1/admin/operations/users` returns paginated IDs, status and creation time, not profiles or health histories.
- `POST /v1/admin/operations/users/:id/status`: `{status:'active'|'suspended',evidenceReference}`. Suspensions revoke all sessions; reactivation does not revive them. Pending/closed accounts cannot be reactivated through this route. Self-suspension and changes to other admin accounts are blocked to avoid lockout; privileged-admin incident recovery needs a separate controlled operational process.
- `GET /v1/admin/operations/users/find?email=` returns one account by exact email (id, email, status, roles, creation time) and audits the lookup. Accounts are never listed in bulk with emails.
- `GET /v1/admin/operations/staff` lists staff accounts (provider, facility_admin, vendor, admin) with their email, roles, active passkey count and any unused setup code's expiry.
- `POST /v1/admin/operations/staff/:id/setup-code` issues a passkey setup code; see `staff-sign-in.md`.
- `GET /v1/admin/operations/audit` provides paginated content-free audit metadata and audits the read itself.
- Existing provider/partner verification, membership revocation, commission policies, refund review and settlement controls remain their owning domain's APIs. No admin wildcard, patient impersonation, clinical-record access or arbitrary setting/role mutation was added.

Staff authentication and MFA issuance remain required before real operators can use these APIs.

## Pharmacy catalogue and orders

Public `GET /v1/pharmacy/catalogue` lists active products from verified, unexpired pharmacy partners. Prices are NGN integer kobo; prescription-only items are labelled. Restricted and cold-chain items are excluded from ordering until approved handling workflows exist.

A scoped facility manager manages their pharmacy's products through `POST /v1/pharmacy/partners/:organizationId/products` and versioned `PUT .../products/:id`. Identity, strength, SKU and prescription classification are immutable; create a new product when these change. Stock is **available, unreserved stock**. Price/stock/activity changes are audited; order prices are snapshotted and never supplied by the patient.

Patient workflow:

1. Submit the cart using `POST /v1/pharmacy/orders`: `{organizationId,requestKey,mode,items:[{productId,quantity}],address?,prescriptionConsultationId?,prescriptionArtifactId?}`. A cart belongs to one pharmacy; quantities and totals are bounded. Delivery needs an address. Current onboarding/consent is required.
2. Creation locks product rows in deterministic order, reserves stock, snapshots item prices and creates a `submitted` order. Same-key retries return the same order; altered carts conflict. Prescription-only items require an owned reviewed e-prescription, matching formulary code/SKU and sufficient prescribed quantity. One non-cancelled/non-rejected order may use a prescription, preventing repeated dispensing through duplicate orders.
3. `GET /v1/pharmacy/orders` and `GET .../:id` show only the patient's own orders, item snapshots and status history. `POST .../:id/transition` permits cancellation of submitted/verified **unpaid** orders, restoring reserved stock once. The worker cancels unpaid reservations after 24 hours; this is an engineering reservation timeout and must be reviewed for the launch operating model.
4. A licensed, explicitly scoped pharmacist reviews the order. Admin `POST /v1/pharmacy/admin/:organizationId/pharmacists` configures a provider's enabled scope, licence evidence and expiry. The identity must already have the global provider role and an active provider membership in the verified pharmacy. A facility manager or admin does not automatically become a pharmacist.
5. Pharmacist `GET /v1/pharmacy/partners/:organizationId/orders` exposes queue metadata. Individual reads require live scope and current patient data-processing consent. `POST .../orders/:id/review` requires version, `verify|reject`, evidence reference, and explicit allergy, interaction and prescription-validity check attestations. Verification is a human clinical decision, not an automated drug-interaction engine. Rejection releases stock. Self-review is blocked.
6. **Prescription privacy remains restrictive:** linked e-prescriptions are checked through the clinical service under the same current treating-provider/consent rules as other clinical artifacts. Pharmacy membership does not override that policy. A pharmacist who is not the current treating provider cannot approve a linked clinical prescription under the present policy. Broader purpose-limited dispensing access needs an approved consent/access design before rollout; no original consultation notes are disclosed to pharmacy staff. Uploaded external prescription verification is not implemented in this slice.
7. After verification, call existing `POST /v1/payments/checkout` with `pharmacyOrderId`, `provider` and `idempotencyKey`. Exactly one of `bookingId` or `pharmacyOrderId` is accepted. Server-side Paystack/Whop reconciliation checks the price/currency and current order/partner/product/reviewer eligibility, then records payment and settlement accrual atomically. Late/cancelled/expired orders produce unallocated payments for refund review. There is no client or partner “mark paid” endpoint.
8. A scoped pharmacist advances paid orders using `POST .../orders/:id/transition`: `ready`, delivery-only `dispatch`, and `complete` from dispatched delivery or ready pickup, with version/evidence. Recall/inactive, restricted and cold-chain product flags block fulfilment. Tracking references and status history are stored; carrier integrations and proof-of-delivery verification are not implemented. Settlement approval requires a completed paid pharmacy order. Paid cancellation/returns require the existing refund-review workflow and an operational return process; do not restore dispensed stock automatically.

P1 pharmacy work remains explicit: pharmacist-proposed/patient-approved substitutions, refill/repeat-order workflows, automated interaction/allergy decision support, cold-chain qualification/monitoring, and controlled-substance policies. These are not silently represented as implemented or clinically approved. No actual medicine was prescribed or dispensed during testing.

## Contracts, verification and rollout

Shared patient APIs and admin account/audit contracts are in `packages/types/src/api/operations.ts`; checkout contracts also accept `pharmacyOrderId`. OpenAPI is regenerated from the backend.

Tests use synthetic accounts and injected transports. They cover owner/staff isolation, deduplication, notification preferences and retries, generic delivery payloads, encrypted push payloads and destination restrictions, ticket claim/message/resolve flows, FAQ publication, inventory reservations/cancellation, prescription/restricted-product rejection, pharmacist licence/manual-review/payment gates, and account suspension. Existing backend regression tests run as well. PGlite tests serialize transactions; PostgreSQL multi-connection race and deployment tests remain required.

Before release: migrate/rehearse on Neon; configure worker scheduling and failure alerts; complete staff MFA and phone verification; configure/validate notification vendors and browser subscriptions; approve pharmacy licensing/dispensing consent, reservation policy and clinical operating protocols; connect logistics and delivery receipts; validate provider payment webhooks in sandbox. Do not use live patient data or turn on restricted fulfilment simply because local tests pass.

References used for transport contracts: [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys), [Africa's Talking official SMS implementation](https://github.com/AfricasTalkingLtd/africastalking-node.js/blob/develop/lib/sms.js), [Web Push library](https://github.com/web-push-libs/web-push).

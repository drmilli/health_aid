# Health Aid — Delivery Tasks

Sources: [ENGINEERING.md](ENGINEERING.md) and [PRD v1.1 Draft](prd.md). Current delivery is the patient web app, partner portal, provider workspace and admin back office. Mobile is excluded.

`[x]` means completed and verified; `[ ]` means outstanding. Directory placeholders do not mean a feature is implemented. Complete Phase 1 before Phase 2; begin Phase 3 only when requested. Each implementation task includes relevant lint, type checks and tests. Client acceptance gates remain unchecked until confirmed by the client.

## 0. Structure and scope decisions

- [x] Create patient, portal and API directory structure.
- [x] Reserve domain modules, integrations, migrations, seeds and job directories.
- [x] Create shared UI, types/client, validation and configuration packages.
- [x] Add pnpm workspace manifest, private package manifests and base strict TypeScript configuration.
- [x] Create infrastructure, workflow, API documentation, decision and runbook directories.
- [x] Add README, environment example, ignore rules and editor configuration.
- [x] Create this phased implementation checklist; exclude mobile directories.
- [x] Read supplied PRD v1.1 Draft and map all 73 functional requirement IDs to task workstreams and proposed acceptance tests in [PRD traceability](docs/requirements/prd-traceability.md). Tests remain to be implemented.
- [x] Record confirmed launch country and currency: Nigeria, NGN. City coverage and languages remain in the follow-up checklist below.
- [x] Record confirmed provider model: both employed and independent. Extract partner categories and provisional primary-care/counselling MVP from PRD; final launch scope remains below.
- [x] Research video, email and map options in [provider options](docs/decisions/provider-options.md); propose Daily, Resend and Google Maps for evaluation. Final selection remains below.
- [x] Record user-confirmed partner ownership of crisis escalation and reported existence of an approved protocol; obtaining and reviewing it remains below.
- [x] Record admin ownership of commission, cancellation, refund, no-show, settlement, tax and pricing decisions; actual approved policies remain below.
- [x] Confirm mixed logistics operating model: external logistics companies plus Health Aid in-house capability. Named operators and service allocation remain follow-ups.
- [x] Keep insurance/HMO in Phase 3, outside launch acceptance, per engineering section 6 and PRD section 14/PAY-8.
- [x] Approve AI deferral from the Phase 1 gate; use an NVIDIA model, with exact model and deployment selection still pending.
- [x] Correct engineering milestone 5 to production web builds; no mobile or app-store deliverables.
- [x] Separate Phase 1 core clinical acceptance from later pharmacy, laboratory and equipment fulfilment gates; document boundaries in the release/privacy register. Equipment Phase 2/3 placement remains open.
- [x] Approve synthetic-only AI quality review, no patient prompt/output storage, restricted reviewer access and zero patient-content retention.
- [x] Approve patient/consented-treating-provider-only access for all sensitive records; share grants cannot override this restriction.
- [x] Record decisions, evidence, pending proposals and responsible roles in [release/privacy register](docs/decisions/release-and-privacy-decisions.md); named operational contacts remain to be assigned.

### Follow-ups from approved decisions on 2026-12-03

- [ ] Name contracted logistics companies and the in-house operations owner; assign delivery, home collection and nursing dispatch responsibilities, coverage and handoff/escalation procedures. Owner: admin, as confirmed on 2026-12-03. Admin will configure companies, internal owner, coverage and service assignments; actual setup remains pending. Clinical collection/nursing require qualified personnel.
- [ ] Select exact NVIDIA model/version, hosting option and credentials; validate licensing, processing terms, retention controls and quality. Owner: project owner, who will complete selection and account/credential setup. Candidate and remaining checks are in [NVIDIA evaluation](docs/decisions/nvidia-evaluation.md); setup and technical validation remain pending.
- [ ] Complete AI metrics retention/access controls: allowlist, bounded in-memory collection, reviewer permission and expiry behavior implemented/tested; approved retention duration, authenticated integration and storage deletion remain pending. Keep deployment collection disabled.
- [ ] Complete sensitive-record enforcement: shared policy tested across records, attachments, exports, chat, summaries and notifications; endpoint/database/worker integration and end-to-end revocation tests await the API foundation.

Implementation notes for lines 35–36: [security foundation](apps/api/src/common/security/README.md). Ten policy-level tests pass; these tasks remain unchecked because production integration is not complete.

### Follow-ups from decisions on 2026-12-02

The original lines 16–21 have been split into completed research/recording work and outstanding confirmations below. Completed checkboxes do not mean vendors, clinical policy or commercial rates are approved. See [launch decisions](docs/decisions/launch-decisions.md).

- [ ] Confirm initial Nigerian cities/service coverage and launch interface languages; English is proposed only.
- [ ] Confirm launch partner categories and primary care/counselling as the Phase 1 specialty set from PRD section 14.
- [ ] Reconcile TEL-1's all-specialty P0 scope with the narrower MVP and engineering launch list.
- [ ] Resolve equipment Phase 2 (engineering) versus Phase 3 (PRD), and deferred commerce requirements labelled P0; preserve existing phase sections until agreed.
- [ ] Select video, email and map vendors after reviewing the researched shortlist; verify expected usage, costs, Nigerian network/address performance and processing terms.
- [ ] Obtain selected vendor accounts, sandbox credentials and sender-domain access without committing secrets.
- [ ] Obtain the partner-approved emergency protocol/version, named contacts, coverage hours, fallback responsibility and verified local emergency contact sources before implementing escalation.
- [ ] Obtain admin-approved commercial values, effective dates, partner-policy precedence and qualified tax guidance before enabling affected paid services.
- [ ] Design admin policy controls with scoped permissions, audit history, versioned checkout snapshots and validation; do not invent default rates.
- [ ] Add on-demand consultation availability, queue assignment and acceptance coverage to frontend/backend scope (TEL-3).
- [ ] Add in-app notification inbox/read state and channel-preference coverage (NOT-1).
- [ ] Implement support chat alongside tickets and complaint escalation as explicit P0 scope (SUP-1).
- [ ] Cover downloadable invoices/statements as well as receipts (PAY-5), and lab result trends when diagnostics ships (LAB-4).
- [ ] Schedule all mapped P1/P2 gaps explicitly: social login, check-in/queues, post-visit summaries, pharmacy substitution/interaction checks/cold-chain rules, vaccination reminders, education, hygiene products, external documents and help centre; do not silently omit them.

---

## 1. Milestone 1 — Foundation and environments

Depends on: scope and initial architecture decisions. Goal: project boots locally and in staging.

### Tooling and repository

- [ ] Select and pin compatible Node.js, pnpm, Next.js, React, NestJS and TypeScript versions.
- [ ] Install dependencies and commit the generated lockfile.
- [x] Add Turborepo tasks for development, linting, type checking, testing and builds.
- [x] Bootstrap API `main.ts`, application module, configuration validation and health/readiness endpoints (Neon connectivity readiness).
- [x] Bootstrap both Next.js apps with layouts, routing, metadata and error/not-found boundaries.
- [ ] Configure shared TypeScript presets for backend, Next.js and packages.
- [ ] Configure ESLint and Prettier; add consistent package scripts and workspace dependency references.
- [x] Select `pg` and checked-in SQL migrations with a transactional, checksummed runner; document Neon runtime/direct connections.
- [ ] Complete test tooling: backend Node test runner, Nest testing module and PGlite selected/implemented; browser end-to-end tooling remains open.
- [ ] Configure protected main branch, feature/fix branch conventions and review requirements.
- [ ] Add CI lint, type-check, test and build jobs, dependency checks and secret scanning.

### Infrastructure and data foundation

- [ ] Configure Neon development branch, Cloudinary product environment and local Redis; optional local PostgreSQL via Docker. S3 emulator no longer required.
- [ ] Add application Dockerfiles and separate development/staging/production configuration.
- [ ] Provision staging, TLS, storage, secret management, database and Redis access restrictions.
- [ ] Add deployment, migration and rollback procedures; ensure deployments do not leak credentials.
- [ ] Design schema v1 with UUIDs, timestamps, ownership, foreign keys, indexes and retention-aware deletion.
- [ ] Model multiple roles, organization membership and provider/facility relationships; resolve the single `User.role` limitation.
- [ ] Model profiles, dependants, consent versions, providers, facilities, specialties and services.
- [ ] Model slots, appointments, consultations, prescriptions, referrals and versioned intake definitions.
- [ ] Model payments, settlements, receipts, refunds and immutable financial history.
- [ ] Model record items, share grants, attachments and audit events with patient ownership.
- [ ] Define lifecycle/state transition rules for bookings, consultations, payments and settlements.
- [ ] Define atomic slot reservation, expiration and payment reconciliation behavior.
- [ ] Add migrations and synthetic seeds for roles, specialties and demo users; never seed real patient data.
- [ ] Establish OpenAPI conventions, generated client workflow, standard errors and cursor pagination.
- [ ] Create shared design tokens, typography, responsive layouts and accessible base UI components.
- [ ] Verify clean setup from documented instructions; confirm apps boot locally and in staging.
- [ ] Obtain milestone 1 acceptance.

## 2. Milestone 2 — Phase 1 frontend with mocks

Depends on: bootable apps, design system and agreed API contracts. Mock data must be synthetic and clearly limited to development/demo environments.

### Shared frontend foundations

- [x] Create typed API contracts and mock handlers for Phase 1 flows.
- [x] Build navigation, forms, tables, dialogs, feedback, pagination and loading/empty/error states.
- [ ] Implement responsive layouts, keyboard access, focus management, screen-reader labels and large-text support. Progress (2026-12-07): responsive layouts, labels and skip links are in place; a full accessibility audit (keyboard, screen reader, large text) is outstanding.
- [ ] Add authentication/session UI, role-aware navigation, staff MFA screens and session-expiration handling. Progress (2026-12-07): patient email sign-in, sign-up, code entry, onboarding and role-aware portal navigation are built; staff sign-in/MFA and session-expiry handling are outstanding.
- [ ] Add localization structure, NGN formatting and timezone-aware date display. Progress (2026-12-07): NGN formatting and Africa/Lagos dates are done; no localization structure yet (English only).
- [x] Build explicit consent controls, discreet notifications and sensitive-record presentation.

### Patient web app

- [x] Build marketing home, about, specialties and contact pages.
- [ ] Build phone/email OTP sign-in, onboarding, profile and consent capture. Progress (2026-12-07): email OTP sign-in/sign-up, onboarding, profile and consent are built and connected; phone OTP is outstanding.
- [ ] Build unified service/provider search with map/list views and appropriate filters: location, specialty, price, rating, availability, language and provider gender. Progress (2026-12-07): list search with specialty, location, price, availability and language filters is built; the API now returns ratings and supports sort=rating. Real maps and a provider-gender filter (no data field) are outstanding.
- [x] Build provider/facility/service detail pages, verification badges, pricing and preparation guidance.
- [x] Build slot selection, patient selection, intake, consent, checkout and confirmation.
- [x] Build booking lists/details, rescheduling and cancellation flows using agreed rules.
- [ ] Build telehealth waiting room, device checks, video/audio/chat controls and reconnect/fallback states. Progress (2026-12-07): consult room layout with video/audio/chat controls is built on sample data; device checks and reconnect states wait for the video provider.
- [ ] Build configurable specialty intake forms and secure-photo upload states. Progress (2026-12-07): fixed intake questions and a photo picker are built; per-specialty configurable forms and real uploads are outstanding.
- [x] Build consultation summaries, prescriptions and referral views.
- [ ] Build discreet mental-health booking, screening, follow-up and approved crisis escalation UI. Progress (2026-12-07): private booking, risk screening question and discreet wording are built; approved crisis escalation content is outstanding.
- [x] Build records listing, document viewing, grant/revoke sharing and export/deletion request flows.
- [x] Build payment status, receipts and refund-status views.
- [x] Build notification preferences, support tickets and account/privacy settings.
- [ ] Add emergency guidance at care-request entry points using approved content. Progress (2026-12-07): interim emergency wording is shown at booking, assistant and consult entry points; approved content and local numbers are outstanding.

### Partner portal

- [ ] Build staff sign-in/MFA and organization-aware navigation.
- [x] Build onboarding, document upload, verification status and correction requests.
- [x] Build facility details, service listings, pricing, availability and booking management.
- [ ] Build partner staff/membership management with scoped permissions.
- [x] Build payout, commission and settlement views.
- [ ] Reserve inventory, fulfilment and result screens for Phase 2 unless explicitly required earlier.

### Provider workspace

- [ ] Build provider profile, licensing, verification and specialty configuration views.
- [x] Build availability, schedule, appointments and waiting queue.
- [x] Build consultation room with intake, consent-scoped history, notes and session controls.
- [x] Build prescription, referral, summary and follow-up workflows.
- [ ] Build sensitive-record restrictions, crisis escalation and earnings views. Progress (2026-12-07): earnings view is built; sensitive-record restrictions and crisis escalation screens are outstanding.

### Admin back office

- [x] Build verification review, licence expiry and suspension flows.
- [x] Build user/role/organization administration with least-privilege access.
- [x] Build Phase 1 booking/payment oversight, disputes and refund review.
- [x] Build commission management, content/moderation, basic operational reporting and audit-log views.
- [ ] Build specialty/intake configuration UI where required for adding specialties without deployment.
- [ ] Review every Phase 1 screen and complete mocked critical journeys across all roles.
- [ ] Obtain client confirmation of every Phase 1 screen and flow; record milestone 2 acceptance.

## 3. Milestone 3 — Phase 1 backend

Depends on: schema, contracts and approved business rules. Server authorization applies to every request, independent of frontend controls.

### Authentication, users and access

- [ ] Complete OTP channels: email issuance/verification, expiry, attempt/resend/IP limits implemented; live email validation and phone OTP remain outstanding.
- [x] Implement patient short-lived opaque access tokens, refresh rotation/replay revocation and logout; staff authentication remains separate.
- [x] Define patient browser token/cookie handling: bearer access token, HttpOnly refresh cookie, explicit CORS/origin checks and trusted proxy IP configuration; deployed browser validation remains required.
- [ ] Implement mandatory staff MFA, enrollment and recovery.
- [ ] Complete authorization integration: role/permission guard, scoped organization roles, ownership/onboarding/consent gates and clinical policy service implemented/tested; staff MFA, trusted clinical evidence loaders and business-endpoint enforcement remain outstanding.
- [x] Implement patient profile reads/updates, optional allergy/condition lists, versioned data-processing consent renewal/history and owner-scoped consent revocation.
- [ ] Complete scoped telehealth/data-sharing consent workflows alongside their clinical modules.
- [ ] Define dependant identity and permission model now; defer full family workflows to Phase 3.
- [ ] Implement retention-aware export and deletion request processing: authenticated submission/history/cancellation implemented; export generation and approved deletion fulfillment remain outstanding.

### Directory and bookings

- [ ] Complete provider/facility/service management: provider and partner profiles, verification/suspension, licence/jurisdiction metadata and scoped memberships implemented; service catalogue and filtered search implemented; operating hours and advanced discovery remain outstanding.
- [ ] Implement specialty configuration and versioned intake forms without code deployment.
- [ ] Complete discovery: service/provider/partner text, city, specialty, language, mode, category, price and availability filters implemented; maps/radius, ratings and advanced ranking remain outstanding.
- [ ] Complete availability: explicit-timezone slots, provider overlap protection, transactional holds and occupied-slot uniqueness implemented; recurring schedules and multi-connection PostgreSQL load validation remain outstanding.
- [ ] Complete booking lifecycle: free confirmation, own lists/details, policy-bound cancellation and atomic rescheduling implemented; paid confirmation, no-show and reminder delivery remain outstanding.
- [ ] Implement expired reservation cleanup and payment success after hold-expiry handling.

### Telehealth

- [ ] Implement consultation lifecycle and participant authorization.
- [ ] Implement room/token adapter interfaces, waiting rooms and expiring access.
- [ ] Implement chat persistence, delivery status, reconnect behavior and attachment controls.
- [ ] Implement configurable intake validation and encrypted photo/document references.
- [ ] Implement clinician notes, reviewed summaries and follow-up plans.
- [ ] Implement prescriptions with approved licence/jurisdiction checks and medication restrictions.
- [ ] Implement referrals to verified partner facilities.
- [ ] Implement approved risk screening and human crisis escalation workflow.
- [ ] Enforce sensitive-record restrictions and discreet notification content.
- [ ] Keep recording disabled by default; if enabled later, require explicit consent and approved retention controls.
- [ ] If nursing launches in Phase 1, implement home-visit booking, address access and dispatch workflow.
- [ ] If physiotherapy launches in Phase 1, implement programmes, exercises, sessions and progress notes.

### Payments and records

- [ ] Implement server-authoritative pricing, integer minor-unit money and explicit currency handling.
- [ ] Implement checkout, idempotency keys and durable payment references.
- [ ] Implement signed, idempotent webhook processing with replay/out-of-order protection.
- [ ] Implement payment verification and reconciliation; never trust the client redirect as payment proof.
- [ ] Implement approved refunds, receipts, commissions, split settlement and dispute rules.
- [ ] Add fraud controls, retries, payout reconciliation and failed-settlement handling.
- [ ] Implement record aggregation through module service interfaces.
- [ ] Implement scoped, expiring, revocable share grants and consent enforcement at access time.
- [ ] Implement secure uploads/downloads, content/size checks, malware scanning and short-lived signed links.
- [ ] Audit every health-data read/write, including downloads and background access, without recording health content.

### Notifications, support and administration

- [ ] Implement SMS/email/web-push adapters, preferences and sensitive-content-safe templates.
- [ ] Implement durable jobs, deduplication, retry/backoff and failed-job handling.
- [ ] Implement booking reminders and delivery/failure tracking.
- [ ] Implement support tickets and escalations; include support chat in launch scope per SUP-1.
- [ ] Implement verification, suspension, commission management, disputes and audit access.
- [ ] Define reviews priority; if included at launch, allow verified reviews only after completed services. Progress (2026-12-07): verified reviews (completion-gated, moderated, withdrawable) are implemented; launch priority is still undecided.

### AI — deferred from Phase 1; NVIDIA model direction approved

- [ ] Select exact NVIDIA model/version and hosting option; approve processing terms, consent model and minimized data flow before using real patient data.
- [x] Implement prioritized smart search and/or symptom-to-specialty guidance with patient-facing AI labels.
- [ ] Implement approved emergency redirects and clinical review of guidance behavior. Progress (2026-12-07): server-side red-flag detection routes to the policy's emergency instructions without calling the model; clinical review of the list and guidance is outstanding.
- [x] Implement clinician-reviewed intake summaries and/or support FAQ assistant if prioritized.
- [ ] Implement synthetic-only quality evaluation and clinician override behavior; prohibit real patient prompt/output capture and allow only content-free operational metrics. Progress (2026-12-07): synthetic fixture evaluation, no prompt/output storage and content-free metrics are implemented; clinician override behaviour is outstanding.
- [ ] Test that outputs do not diagnose, prescribe or bypass clinical safeguards. Progress (2026-12-07): tests cover constrained JSON output, ID-only selection and emergency bypass with a stand-in model; testing against the selected NVIDIA model is outstanding.

### Backend acceptance

- [ ] Test pricing, permissions, consent, sensitive records, slot concurrency and prescribing rules.
- [ ] Test module endpoints, validation, pagination, errors and unauthorized cross-organization/patient access.
- [ ] Test duplicate/replayed webhooks, refund failures and interrupted booking/payment flows.
- [ ] Generate OpenAPI and shared client; detect contract drift in CI.
- [ ] Obtain client backend confirmation and milestone 3 acceptance.

## 4. Milestone 4 — Real API and service integration

Depends on: completed frontend/backend contracts and external sandbox credentials. Acceptance boundaries follow the [release/privacy register](docs/decisions/release-and-privacy-decisions.md): Phase 1 prescriptions/referrals do not require later commerce fulfilment.

- [ ] Replace Phase 1 mock calls with the shared generated API client in both frontends. Progress (2026-12-07): patient sign-in, profile, consent, directory, bookings (free visits: hold, confirm, cancel, reschedule) and the assistant use the API outside demo mode; all other patient screens and the whole portal still use sample data.
- [ ] Connect auth refresh, MFA, permissions, consent and session expiry end to end.
- [ ] Integrate Paystack sandbox checkout, signed webhooks, refunds and settlements.
- [ ] Integrate Africa's Talking OTP/SMS delivery and transactional email.
- [ ] Integrate selected video provider, device permissions, chat and low-bandwidth audio fallback.
- [ ] Integrate selected map provider and location search.
- [ ] Integrate Cloudinary authenticated storage, validate encryption/account controls, add upload scanning and revocable authorized downloads; internal upload/delete adapter is implemented.
- [ ] Integrate web push with permission prompts and subscription cleanup.
- [ ] Verify queue workers, reminder scheduling, retries and monitoring in staging.
- [ ] Run telehealth journey: discovery → booking → intake → payment → consultation → summary/prescription/referral.
- [ ] Run mental-health journey, including discreet communication and approved escalation.
- [ ] Run partner onboarding → verification → service listing → booking → payout journey.
- [ ] Verify cancellation/refund, revoked consent, expired licence, failed payment and provider outage journeys.
- [ ] Ensure production builds cannot silently use mock data or test credentials.
- [ ] Obtain milestone 4 acceptance based on staging evidence.

## 5. Milestone 5 — QA, launch and handover

Depends on: integrated staging, legal/clinical decisions and operational ownership.

- [ ] Complete Phase 1 requirement-to-test traceability and resolve launch-blocking defects.
- [ ] Run lint, strict type checks, unit/integration tests and critical browser journeys in CI.
- [ ] Test latest two major browser versions and responsive phone/tablet/desktop layouts.
- [ ] Verify WCAG 2.1 AA, keyboard operation, screen readers, contrast and large text.
- [ ] Measure key-screen load under 3 seconds on agreed 4G conditions and search under 2 seconds with representative data.
- [ ] Load-test booking contention, consultation access, queues and payment webhooks.
- [ ] Verify degraded behavior during video, payment, SMS, email, map and storage outages.
- [ ] Complete security review of auth, authorization, uploads, secrets, dependencies and session handling.
- [ ] Verify TLS, encryption at rest, logging redaction and health-data audit coverage.
- [ ] Obtain qualified legal/compliance review for launch jurisdiction and approved retention/deletion policies.
- [ ] Obtain clinical approval of crisis protocols, prescribing restrictions and specialty-specific workflows.
- [ ] Confirm vendor processing agreements, consent text, privacy policy and terms.
- [ ] Define recovery time/recovery point objectives, backups and restore procedures; perform a restore drill.
- [ ] Configure privacy-safe monitoring, alert ownership and 99.9% uptime measurement.
- [ ] Write incident, outage, breach-response, rollback, payment-reconciliation and failed-job runbooks.
- [ ] Complete production credential setup, domain/TLS checks and deployment rehearsal.
- [ ] Train support, partner, provider and admin operators; deliver setup/API/operations documentation.
- [ ] Obtain final client UAT and release authorization; deploy and run production smoke checks.
- [ ] Monitor the launch and hand over ownership, access and outstanding issues.

## 6. Phase 2 — Commerce and diagnostics

Begin after Phase 1 acceptance and business-rule approval. Reuse the same frontend → backend → integration → QA gates for each domain.

### Pharmacy

- [ ] Confirm pharmacy verification, prescription validation, delivery and restricted-product policies.
- [ ] Build catalogue, stock, pricing, cart and prescription upload/review.
- [ ] Build pharmacist verification, fulfilment, delivery status, cancellation/refund and refill reminders.
- [ ] Build partner inventory and order screens; connect receipts and records with consent.
- [ ] Test prescription upload → pharmacist verification → payment → delivery tracking → refill reminder.

### Diagnostics and preventive services

- [ ] Build lab/imaging catalogue, preparation instructions, capacity and booking.
- [ ] Build home collection address, scheduling, assignment and sample tracking.
- [ ] Build result upload, release authorization, patient notification and consent-based sharing.
- [ ] Define approved critical-result escalation and corrected-result handling.
- [ ] Build preventive-service discovery and booking.
- [ ] Test search → home collection booking → payment → collection → result → sharing.

### Equipment and consumables

- [ ] Build vendor verification, catalogue, comparison, stock and checkout.
- [ ] Build delivery/installation tracking, warranty records and approved return/refund handling.
- [ ] Build vendor inventory, fulfilment and settlement screens.
- [ ] Test browse → compare → pay → deliver/install → warranty record.

### Wallet

- [ ] Approve wallet rules and compliance requirements before implementation.
- [ ] Implement immutable ledger, top-ups, refunds, credits/debits and balance reconciliation.
- [ ] Implement concurrent-spend protection, idempotency and patient wallet history.
- [ ] Test top-up, debit, refund, duplicate events and insufficient funds.
- [ ] Complete Phase 2 security, accessibility, performance and end-to-end regression checks; obtain acceptance.

## 7. Phase 3 — Scale (P1/P2; only when requested)

Each item needs a scoped specification, ownership, acceptance criteria and security review before implementation.

- [ ] Family/dependant onboarding, caregiver permissions and consent lifecycle.
- [ ] Equipment rentals, deposits, returns and availability.
- [ ] Bulk/corporate accounts and organization billing.
- [ ] Insurance/HMO integrations; underwriting and claims processing remain excluded unless scope changes.
- [ ] Subscriptions, renewals, cancellations and recurring-payment rules.
- [ ] Screening reminders and consent-aware recommendations.
- [ ] Expanded analytics with privacy-preserving aggregation.
- [ ] Group therapy scheduling, participant privacy and consent controls.
- [ ] FHIR export with approved mappings and interoperability validation.
- [ ] Reassess capacity and module boundaries using measured production demand.

## Definition of done for each feature

- [ ] Approved requirements and relevant decisions are documented.
- [ ] Frontend states, backend rules, migrations and API contracts are complete for the feature.
- [ ] Permissions, consent, audit events and privacy-safe errors/logs are verified.
- [ ] Relevant tests pass along with lint, type checks and production builds.
- [ ] Accessibility and responsive behavior are checked where applicable.
- [ ] Operations, documentation and staging acceptance evidence are updated.

## Explicit exclusions

No iOS/Android application, mobile push, mobile offline mode or app-store builds in this plan. Emergency ambulance dispatch, insurance underwriting/claims processing, AI diagnosis, wearable integrations, inpatient systems and international shipping remain excluded. Keep the backend API-first so future mobile clients can reuse it.

## Backend progress — 2026-12-03

Owner directed backend-first development with Neon and Cloudinary. See [backend setup](apps/api/README.md) and [architecture decision](docs/decisions/backend-foundation.md). Dependencies and lockfile are installed/generated; no Git commit or remote deployment was made. Runtime, identity migration, internal storage adapter and backend checks are implemented. Live credentials, complete domain schema and patient-facing endpoints remain outstanding.

## Email-first authentication progress — 2026-12-03

Implemented email → OTP → patient session → name/phone/profile onboarding. See [API flow](docs/api/email-authentication.md). Migration 0002 adds OTP challenges, rate limits, hashed sessions/refresh history and profiles. Email transport is disabled until configured; no live email or Neon migration has been performed. Phone contact remains unverified. Staff MFA, full profile updates, consent revocation and clinical-resource authorization remain open.

## Authorization progress — 2026-12-04

- [x] Add live database role permissions, default-deny route policy and cumulative class/method checks.
- [x] Add organization-scoped role migration and active membership enforcement without admin bypass.
- [x] Protect existing profile/onboarding/logout routes with explicit permissions.
- [x] Add own-access summary and onboarding/current-consent gate endpoints.
- [x] Implement and test server-side clinical resource policy for patient ownership and exact provider/consent evidence.
- [ ] Connect staff MFA issuance, provider verification/relationship/consent evidence loaders, clinical endpoints and audit enforcement. No role-assignment endpoint or clinical-data endpoint is enabled by this change.

See [authorization API and integration guide](docs/api/authorization.md). Apply migration 0003 before deploying; live Neon execution remains pending.

## Users and profiles progress — 2026-12-04

- [x] Add profile revision checks, nullable demographic edits, emergency contacts and optional patient-reported allergies/chronic conditions.
- [x] Reset verification when contact phone changes; reject identity, role and verification-field injection.
- [x] Require current consent for edits; retain self-service reads, consent renewal and privacy requests after revocation.
- [x] Add paginated consent history, renewal/revocation and pending export/deletion request submission/history/cancellation.
- [x] Audit successful profile/consent/privacy operations transactionally without health content; test ownership and validation through HTTP.
- [ ] Apply migration 0004 to the target Neon branch and implement privacy-request fulfillment under approved retention policy.

See [Users and profiles API](docs/api/users-and-profiles.md). Shared client types and OpenAPI describe the new routes. Family/dependants remain Phase 2.

## Provider and partner management progress — 2026-12-04

- [x] Add migration 0005 for provider/partner profiles and verification review history.
- [x] Implement admin registration, private profile reads/updates, provider self-management and scoped partner profile management.
- [x] Add review submissions, version-checked approval/rejection/suspension, self-review denial and automatic expiry filtering.
- [x] Publish only currently verified profiles with private credential/contact/review fields excluded.
- [x] Add admin-controlled organization membership assignment/revocation without granting global roles.
- [x] Test MFA enforcement, ownership, organization isolation, validation, stale edits, expiry and suspension using synthetic HTTP/database fixtures.
- [ ] Complete staff MFA/sign-in, role provisioning/invitations, credential uploads and verification evidence integrations.
- [ ] Implement service catalogue, hours, prices, richer discovery and clinical evidence loaders.
- [ ] Apply migration 0005 to the target Neon branch.

See [Provider and partner management API](docs/api/provider-and-partner-management.md). Management endpoints retain staff MFA requirements; existing patient OTP cannot access them.

## Directory/search and bookings progress — 2026-12-04

- [x] Add migration 0006 for services, eligibility view, appointment slots, bookings and event outbox.
- [x] Implement admin-supplied NGN pricing, hold lifetime and notice policies without invented commercial defaults.
- [x] Add filtered service discovery, category separation, live eligibility checks and privacy-safe availability.
- [x] Add future slots, provider overlap checks, idempotent holds, expiry, patient overlap prevention and database occupied-slot uniqueness.
- [x] Implement patient-only reads, free confirmation, cancellation and atomic same-service/same-price rescheduling.
- [x] Gate new care actions by current consent inside transactions; keep cancellation available after revocation.
- [x] Add synthetic HTTP/SQL tests for contention, expiry, ownership, validation, eligibility and policy enforcement; regenerate OpenAPI and shared client types.
- [ ] Connect payment reconciliation, clinical intake/telehealth consent, staff operational workflows and outbox/reminder delivery.
- [ ] Apply migration 0006 to Neon and run real multi-connection contention/load tests.

See [Directory search and bookings API](docs/api/directory-search-and-bookings.md). Paid confirmation remains blocked; events are queued locally in the database, not delivered as notifications.

## Telehealth and clinical workflows progress — 2026-12-04

- [x] Add migration 0007 for versioned specialty intake, consultation-scoped consent, queues, presence, durable chat, clinical artifacts and media cleanup work.
- [x] Implement free on-demand and confirmed scheduled entry, waiting/active/completed/cancelled transitions, one live clinician session and patient/assigned-provider authorization.
- [x] Add short room-token leases through an optional disabled-by-default Daily adapter, audio-only permissions, reconnect/presence contracts and durable chat fallback.
- [x] Add clinician draft/review flows for notes, summaries, care plans, follow-ups, prescriptions, test requests and verified-partner referrals.
- [x] Gate prescription review by current clinician eligibility, explicit prescribing scope and enabled unrestricted formulary; no automatic prescribing or fulfilment.
- [x] Add content-free audits and retryable room-closure cleanup for revoked/expired/ended consultations.
- [ ] Select/approve video vendor and processing terms; configure credentials and validate real rooms, recording controls, media revocation and browser reconnect/low-bandwidth behavior.
- [ ] Complete staff sign-in/MFA, client device/waiting-room/video UI, production job scheduling, secure intake attachments and continuing-care/amendment workflows.
- [ ] Supply approved specialty forms, telehealth consent, prescribing scopes/formulary and emergency protocol before clinical launch.
- [ ] Apply migration 0007 to Neon and run multi-connection and live-vendor acceptance checks.

See [Telehealth and clinical API](docs/api/telehealth-and-clinical.md). Clinical artifacts are records only; pharmacy/lab/referral fulfilment and automatic follow-up booking remain separate modules.

### Backend progress — safeguards, finance and records (2026-12-04)

- [x] Configurable versioned clinical screening protocols, clinician assessments, restricted escalation records and resolution gate for consultation completion.
- [x] Paystack/Whop checkout adapters, durable payment intents, raw-body signature verification, event deduplication and server-side reconciliation with amount/currency/merchant checks.
- [x] Paid-booking confirmation and settlement accrual in one transaction; late/unallocated payments and mismatch/refund/dispute review states.
- [x] Admin-set immutable commission/delay policies, partner settlement statements, approval and separate-admin external payout reconciliation.
- [x] Patient refund-review requests and evidence-based admin review/external completion tracking.
- [x] Consultation record timeline/aggregation and authenticated Cloudinary file lifecycle: quarantine, scanner port, access-controlled proxy download, hash checks, audit and retryable deletion.
- [x] Worker commands, API contracts and synthetic integration coverage. See `docs/api/finance-records-and-safeguards.md` for configuration and precise scope.
- [ ] Vendor sandbox validation and merchant NGN enablement for Whop; deploy webhook endpoints and scheduled workers.
- [ ] Automated provider refunds/payouts, beneficiary onboarding, processing-fee/tax accounting, partial refunds and payout reversal reconciliation.
- [ ] Approved clinical protocols, staffed crisis handoff, scanner deployment, retention/legal holds, staff MFA, Neon migration rehearsal and real multi-connection concurrency checks.
- [ ] PDF/FHIR export, statutory invoices, privacy-request fulfilment and records from later lab/pharmacy domains.

### Backend progress — notifications, support, admin and pharmacy (2026-12-04)

- [x] Owner-scoped notification inbox/read state, versioned preferences, push subscription handling and discreet templates.
- [x] Resend email, Africa's Talking SMS and encrypted Web Push transports; transactional outbox, deduplication, bounded retries and admin failure inspection/requeue.
- [x] Booking event consumption and one-hour reminders; operations worker also expires unpaid pharmacy reservations.
- [x] Private support tickets, explicit operator assignment, durable idempotent chat, escalations/resolution/reopen, and published help articles.
- [x] Audited account suspension/session revocation/reactivation, metadata-only user list and audit access, preserving existing verification/finance controls.
- [x] Verified-pharmacy catalogue, price snapshots, stock reservations, pickup/delivery orders, scoped pharmacist review, e-prescription linking under existing clinical access policy, and status history.
- [x] Pharmacy order targets in Paystack/Whop checkout and verified payment reconciliation; paid fulfilment and completed-order settlement gates.
- [ ] Deploy/validate notification credentials, browser service workers, verified-phone flow, delivery-receipt webhooks and scheduled operations worker.
- [ ] Approve purpose-limited pharmacist access beyond the treating-provider restriction; implement uploaded external prescription verification.
- [ ] Pharmacy substitutions, refill reminders/repeat orders, automated interaction checks, cold-chain and controlled-product handling, carrier/proof-of-delivery integration and returns workflows.
- [ ] Complete staff MFA, operational SLA/on-call staffing, pharmacy policy approvals and real PostgreSQL concurrency/deployment checks.

See `docs/api/notifications-support-admin-pharmacy.md` for API contracts, operating constraints and release requirements.

### Backend progress — diagnostics, preventive services, wallet and logistics (2026-12-05)

- [x] Lab/imaging and preventive offering classification, preparation instructions, centre/home mode, and reuse of verified directory slots/bookings/payments.
- [x] Diagnostic orders with explicit expiring/revocable treating-provider consent, centre receipt, home collection handoff, structured results, clinician release, correction history and trend data.
- [x] Private request/result PDF/image uploads, malware scanning, release-gated downloads, cleanup and discreet result notifications.
- [x] Adult preventive/vaccination records, clinician-selected due dates/reminders and separate wellness discovery.
- [x] Disabled-by-default wallet policy, immutable NGN ledger, verified Paystack top-ups, atomic booking/pharmacy purchases, refund election, dual-admin promotional credits, history and reconciliation freezes.
- [x] In-house/external logistics operator configuration, admin coverage/service/staff assignments, qualification/expiry checks, source-bound requests, versioned tracking, handoff evidence and atomic pharmacy/sample completion.
- [x] Shared API clients/types, migration, operations worker integration and synthetic integration coverage.
- [ ] Approve wallet rules and deploy required compliance/KYC/fraud/safeguarding controls before enabling live money; add Whop wallet funding, split tender, pending-top-up resolution and approved reversal/debt adjustments.
- [ ] Approve and staff critical-result escalation/acknowledgement protocols; direct e-test-request linking, external-provider sharing, DICOM/PACS, grouped capacity and result/record lifecycle retention.
- [ ] Child/dependant preventive records, preventive record corrections, corporate bookings and preventive content/product workflows.
- [ ] Name/configure contracted carriers and internal owner; deploy staff MFA, independently verified collection qualifications, carrier/proof/recipient verification, failed/cancelled-task recovery, returns and nursing dispatch.
- [ ] Neon migration rehearsal, real PostgreSQL concurrent-client testing, vendor sandbox verification and patient/provider/admin frontend integration.

See `docs/api/diagnostics-preventive-wallet-logistics.md` for endpoint contracts, implemented boundaries and rollout requirements. Earlier Phase 2 acceptance checkboxes remain open where they include these broader requirements.

## Frontend integration progress — 2026-12-07

- Landing and content pages use the flat design system (no gradients, glass panels or sparkle icons).
- Outside demo mode, provider pages show the provider's bookable service, fee and real open slots. Booking holds then confirms the exact slot; paid slots are released with an "online payment coming soon" message because the API confirms free bookings only. Bookings, cancel and reschedule use the API. Verified locally against an in-memory API.
- The assistant calls `GET /v1/ai/status`, asks the patient to opt in when AI is enabled, then uses `/v1/ai/guidance`. Emergencies and medicine questions are handled in the browser first and never sent. When AI is unavailable it falls back to labelled example answers.
- Backend: server-side AI red-flag detection, personal-detail minimisation, whole-catalogue shortlists, ratings in search (migration `0012_service_ratings.sql`), and API docs for specialties, equipment, reviews, scale and AI.
- Still on sample data: payments/wallet, pharmacy/shop/equipment orders, labs, records, notifications, support, family, reviews UI and every portal page.


# Health Aid: Engineering Document

Source of truth for building Health Aid with Claude Code. Based on PRD v1.0 plus the agreed telehealth specialty expansion.
Items marked **(proposed)** are engineering decisions that can be changed. Items marked **(open)** need a client answer before they are built.

---

## 1. Product Summary

Health Aid is a digital healthcare hub: patients find verified providers, book visits, consult by video, audio or chat, order medicines, book labs and imaging, and pay, all with one health record.

**Platforms (full product):** iOS, Android, Web.

## Current Scope: Web App and Portals Only

Right now we are building **only the web app and the portals**:

- Patient web app
- Partner portal (hospitals, clinics, labs, imaging, pharmacies, vendors)
- Provider workspace (doctors, dentists, psychiatrists, counsellors, nurses)
- Admin back office

**Not in scope now:** the iOS and Android apps. Do not build them, but keep the backend **API-first** and the shared types in `packages/` so the mobile apps can be added later without rework. Mobile items in this document are marked *(later)*.

**Non-goals (v1):** emergency ambulance dispatch, insurance underwriting, AI-based diagnosis, insurance claims processing, wearable integrations, inpatient systems, international shipping.

---

## 2. Tech Stack (proposed)

| Layer | Choice |
|-------|--------|
| Web app and portals | Next.js (React), TypeScript, responsive for phones and tablets |
| Mobile (iOS and Android) *(later)* | React Native with Expo, TypeScript |
| Backend | Node.js with TypeScript, modular monolith (NestJS) |
| API style | REST, documented with OpenAPI |
| Database | Neon PostgreSQL (confirmed) |
| Cache and queues | Redis (BullMQ for jobs) |
| File storage | Cloudinary native API (confirmed); authenticated assets, required encryption/access controls verified before clinical use |
| Payments | Paystack and Whop (confirmed); NGN only, merchant capabilities verified before enabling |
| SMS and OTP | Africa's Talking |
| Email | Transactional email provider **(open)** |
| Video, audio | Certified WebRTC provider, such as Agora, Daily or Twilio **(open)** |
| Notifications | Web push, SMS and email now; mobile push (Expo, FCM, APNs) *(later)* |
| Maps | Google Maps or Mapbox **(open)** |
| Hosting | Cloud with backups and disaster recovery |
| CI/CD | GitHub Actions |

---

## 3. Architecture

Modular monolith with one module per domain. Modules talk through service interfaces, never through each other's database tables, so they can be split into services later.

See the full folder architecture below.

### Full Project Folder Architecture

Monorepo (pnpm workspaces with Turborepo). One repo, shared types, one CI pipeline.

```
health-aid/
├── apps/
│   ├── api/                          # Node.js backend (NestJS)
│   │   ├── src/
│   │   │   ├── main.ts               # app bootstrap
│   │   │   ├── app.module.ts
│   │   │   ├── config/               # env loading and validation
│   │   │   ├── common/
│   │   │   │   ├── guards/           # auth, roles, consent guards
│   │   │   │   ├── decorators/       # @Roles, @CurrentUser, @Audit
│   │   │   │   ├── filters/          # error shape, exception filters
│   │   │   │   ├── interceptors/     # audit log, logging redaction
│   │   │   │   ├── pipes/            # validation
│   │   │   │   └── utils/            # money (kobo), dates (UTC), ids
│   │   │   ├── database/
│   │   │   │   ├── migrations/       # all schema changes live here
│   │   │   │   ├── seeds/            # specialties, roles, demo data
│   │   │   │   └── database.module.ts
│   │   │   ├── modules/
│   │   │   │   ├── auth/             # OTP login, sessions, MFA for staff
│   │   │   │   ├── users/            # profiles, dependants, consent
│   │   │   │   ├── directory/        # providers, facilities, services, search
│   │   │   │   ├── bookings/         # slots, appointments, reminders
│   │   │   │   ├── telehealth/       # specialties, consultations, intake,
│   │   │   │   │                     # rooms, e-prescriptions, referrals
│   │   │   │   ├── pharmacy/
│   │   │   │   ├── diagnostics/      # labs, imaging, results
│   │   │   │   ├── commerce/         # equipment and consumables
│   │   │   │   ├── payments/         # Paystack, wallet, refunds, settlements
│   │   │   │   ├── records/          # health record, share grants, documents
│   │   │   │   ├── notifications/    # web push, SMS, email
│   │   │   │   ├── reviews/
│   │   │   │   ├── support/
│   │   │   │   ├── admin/            # verification, moderation, disputes
│   │   │   │   └── ai/               # assistive features only
│   │   │   ├── integrations/         # third-party adapters
│   │   │   │   ├── paystack/
│   │   │   │   ├── africastalking/
│   │   │   │   ├── video/            # WebRTC provider adapter
│   │   │   │   ├── email/
│   │   │   │   ├── maps/
│   │   │   │   └── storage/          # object storage
│   │   │   └── jobs/                 # queues: reminders, settlements, cleanup
│   │   └── test/                     # integration and e2e tests
│   │
│   ├── web/                          # Next.js patient web app
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (marketing)/      # home, about, specialties, contact
│   │   │   │   ├── (auth)/           # sign in, OTP, onboarding
│   │   │   │   └── (app)/            # logged-in patient area
│   │   │   │       ├── search/
│   │   │   │       ├── providers/[id]/
│   │   │   │       ├── book/
│   │   │   │       ├── consult/[id]/ # waiting room and session
│   │   │   │       ├── orders/
│   │   │   │       ├── records/
│   │   │   │       ├── wallet/
│   │   │   │       ├── family/
│   │   │   │       ├── support/
│   │   │   │       └── settings/     # profile, consent, privacy
│   │   │   ├── components/           # app-specific components
│   │   │   ├── features/             # feature logic by domain
│   │   │   ├── lib/                  # API client, auth, hooks
│   │   │   └── styles/
│   │   └── public/
│   │
│   ├── portal/                       # Next.js portals (role-guarded route groups)
│   │   └── src/app/
│   │       ├── (auth)/               # staff sign in with MFA
│   │       ├── partner/              # hospitals, clinics, labs, pharmacies, vendors
│   │       │   ├── onboarding/       # documents and verification
│   │       │   ├── services/         # services and prices
│   │       │   ├── calendar/         # availability
│   │       │   ├── bookings/
│   │       │   ├── orders/
│   │       │   ├── results/          # lab and imaging report upload
│   │       │   ├── inventory/
│   │       │   └── payouts/
│   │       ├── provider/             # doctors, counsellors, nurses
│   │       │   ├── schedule/
│   │       │   ├── consult-room/
│   │       │   ├── patients/         # history, only with consent
│   │       │   ├── prescriptions/
│   │       │   ├── referrals/
│   │       │   └── earnings/
│   │       └── admin/                # Health Aid staff
│   │           ├── verification/     # partner and licence checks
│   │           ├── users/
│   │           ├── orders/
│   │           ├── disputes/
│   │           ├── commissions/
│   │           ├── content/          # moderation, health education
│   │           ├── analytics/
│   │           └── audit-logs/
│   │
│   └── mobile/                       # Expo app (later, do not build yet)
│
├── packages/
│   ├── ui/                           # shared design system (React components)
│   ├── types/                        # shared TypeScript types and API client
│   ├── validation/                   # shared schemas (zod)
│   └── config/                       # eslint, tsconfig, prettier presets
│
├── infra/
│   ├── docker/                       # Dockerfiles, docker-compose for local dev
│   ├── ci/                           # pipeline helpers
│   └── scripts/                      # backups, deploy, db tools
│
├── .github/workflows/                # lint, test, build, deploy
├── docs/
│   ├── ENGINEERING.md                # this file
│   ├── api/                          # generated OpenAPI spec
│   ├── decisions/                    # architecture decision records
│   └── runbooks/                     # incident response, backups, on-call
├── .env.example
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

**Module layout (inside each backend module):**

```
modules/<name>/
├── <name>.module.ts
├── <name>.controller.ts      # HTTP routes only, no business logic
├── <name>.service.ts         # business rules, the module's public interface
├── <name>.repository.ts      # database access, private to the module
├── dto/                      # request and response shapes
├── entities/                 # database models
├── <name>.service.spec.ts    # unit tests
└── index.ts                  # exports the service interface only
```

**Folder rules:**

1. Controllers stay thin. Business rules live in services.
2. A module never imports another module's repository or entities. It calls that module's exported service.
3. Third-party providers (Paystack, video, SMS) are only used through `integrations/` adapters, so a provider can be swapped without touching business code.
4. Web apps call the API only through the client in `packages/types`.
5. The three portals share one app but are separated by route group, with role checks in the backend and in route middleware.
6. Shared UI lives in `packages/ui`. Do not copy components between apps.

### Backend modules

| Module | Responsibility |
|--------|----------------|
| `auth` | OTP login, sessions, roles, MFA for staff |
| `users` | Profiles, family and dependants, consent |
| `directory` | Providers, facilities, services, search, filters, verification badge |
| `bookings` | Slots, appointments, rescheduling, cancellations, reminders |
| `telehealth` | Specialties, consultation lifecycle, rooms, intake, e-prescriptions, referrals |
| `pharmacy` | Catalogue, prescription verification, cart, orders, delivery |
| `diagnostics` | Lab and imaging bookings, home collection, results |
| `commerce` | Equipment and consumables, vendors, orders |
| `payments` | Checkout, wallet, refunds, split settlement, receipts |
| `records` | Personal health record, sharing grants, documents |
| `notifications` | Push, SMS, email, preferences |
| `reviews` | Verified ratings after completed services |
| `support` | Tickets, chat, escalations |
| `admin` | Verification, moderation, disputes, commission rules, audit logs |
| `ai` | Assistive features only (see section 9) |

---

## 4. Core Data Model

Use UUID primary keys, `created_at`, `updated_at`, and soft delete where records must be retained. Every table that holds patient data has an owner and is covered by access rules (section 8).

- **User**: id, phone, email, role, status, language
- **Profile**: user_id, demographics, allergies, chronic_conditions, emergency_contact
- **Dependant**: id, account_user_id, relationship, profile fields, permissions
- **Consent**: user_id, type (data_processing, telehealth, data_sharing), version, granted_at, revoked_at
- **Provider**: id, user_id, specialty_ids, licence_number, licence_expiry, verified_at, jurisdictions
- **Facility**: id, type (hospital, clinic, lab, imaging, pharmacy, vendor), verified_at, location, hours
- **Specialty**: id, name, category, mode (`telehealth`, `in_person`, `both`), requires_photos, sensitive, active
- **Service**: id, owner (provider or facility), name, price, prep_instructions, duration
- **Slot**: id, provider_or_service_id, starts_at, ends_at, status
- **Appointment**: id, patient_id, dependant_id, slot_id, type, status, payment_id
- **Consultation**: id, appointment_id, mode (video, audio, chat), intake, notes, summary, status
- **Prescription**: id, consultation_id, items, issued_by, jurisdiction_check, status
- **Order**: id, buyer_id, type (pharmacy, equipment, lab), items, status, delivery, payment_id
- **LabResult**: id, order_id, file_ref, structured_values, released_at
- **Payment**: id, payer_id, amount, currency, provider_ref, status, fees, taxes
- **Settlement**: id, payment_id, partner_id, gross, commission, net, status
- **WalletEntry**: id, user_id, type (topup, refund, credit, debit), amount, balance_after
- **HealthRecordItem**: id, user_id, type, source_id, visibility
- **ShareGrant**: id, record_scope, granted_to, expires_at, revoked_at
- **AuditLog**: id, actor_id, action, resource, resource_id, at, ip

---

## 5. Telehealth Specialties

Specialties are **data, not code**. Adding a specialty is a database record plus an intake form definition, with no deploy.

**Launch list:** primary care, counselling, psychiatry, dental, eye, ENT, urology, surgery, internal medicine, gynaecology and obstetrics, neurology, physiotherapy and rehabilitation, nursing services, dermatology and skin care, sexual and reproductive health, beauty and wellness.

Rules:

1. Each specialty has a configurable **intake form** (symptoms, history, medications, plus specialty questions).
2. Specialties with `requires_photos` (dermatology, dental, ENT, eye) allow image upload in intake, stored encrypted.
3. Physical-exam-heavy specialties (surgery, urology, neurology, ENT, eye, ob/gyn) are consult, triage, second opinion and follow-up. Every consultation can create a **referral** to a partner facility.
4. **Nursing services** are in-person home visits. Build them as a bookable service with address and dispatch, not as a video consultation.
5. **Physiotherapy** supports a programme: a set of exercises, sessions and progress notes.
6. **Beauty and wellness** is a separate catalogue and is not mixed into clinical search by default.
7. **Sensitive specialties** (counselling, psychiatry, sexual and reproductive health, gynaecology, urology) use enhanced privacy: restricted record visibility, discreet notification text, user-controlled sharing limited to consented treating providers, and a discreet entry point in the UI.
8. **Mental health safeguards:** risk screening in intake, crisis escalation protocol, local emergency contacts shown. This is P0.
9. **Prescribing rules** are enforced by provider licence and jurisdiction. Controlled medications are blocked unless the rules allow them.

---

## 6. Functional Scope and Priority

Priority comes from the PRD: **P0** launch-critical, **P1** important, **P2** later. Build P0 first.

### Phase 1: MVP (P0)
- Accounts: OTP sign-in by phone or email, profile, consent capture (ACC-1, 3, 5)
- Search and discovery: unified search, filters, map and list, verified badge, service pages (DIS-1 to 5)
- Facility profiles and appointment booking with real-time slots, reminders (HOS-1 to 3)
- Telehealth: consult types, video, audio, chat with low-bandwidth fallback, waiting room, intake, in-consult tools, post-consult summary, mental health safeguards, enhanced privacy, recording off by default, prescribing rules (TEL-1 to 8, 10, 11)
- Payments: Paystack checkout, transparent pricing, refunds, receipts, split settlement, fraud controls (PAY-1, 2, 4 to 7)
- Health records and user-controlled sharing (REC-1, 2)
- Notifications and support (NOT-1, SUP-1)
- Partner portal, provider workspace, admin back office

### Phase 2: Commerce and diagnostics
- Pharmacy with prescription verification and order tracking (PHA-1 to 3)
- Lab and imaging booking, home collection, results delivery (LAB-1, 2, 4, 5)
- Preventive services (PRE-1)
- Equipment catalogue and purchase flow (EQP-1, 2, 5)
- Wallet (PAY-3)

### Phase 3: Scale (P1 and P2)
- Family features, rentals, bulk accounts, insurance and HMO, subscriptions, recommendations, analytics, group therapy, FHIR export

---

## 7. Build Order and Payment Milestones

Work follows the agreed payment milestones. Each one has a clear acceptance gate. Owner update (2026-12-03): begin backend implementation now, ahead of frontend completion; remaining acceptance gates still apply. See [backend foundation](docs/decisions/backend-foundation.md).

| # | Milestone | Engineering scope | Done when |
|---|-----------|-------------------|-----------|
| 1 | Commitment deposit | Repo setup, CI, design tokens, database schema v1, environments | Project boots locally and in staging |
| 2 | Front end completion | All web app and portal screens for Phase 1 flows (patient, partner, provider, admin), wired to mock data or a mock API | Client confirms every screen and flow |
| 3 | Back end completion | All Phase 1 modules, database, auth, roles, business rules (AI scheduled separately) | Endpoints pass tests; client confirms |
| 4 | API integration | Front end connected to the real API; Paystack, Africa's Talking, video provider, maps, email | End-to-end flows work on staging |
| 5 | Testing and sign-off | QA, security checks, bug fixes, production web builds, handover | Client confirms full implementation |

---

## 8. Security, Privacy and Compliance (non-negotiable)

1. Encrypt data in transit (TLS) and at rest, including uploads.
2. **Role-based access control.** Roles: `patient`, `caregiver`, `provider`, `facility_admin`, `vendor`, `admin`. Check permissions in the backend on every request, never only in the UI.
3. Patients see their own data and their dependants' data (with permission). Providers see patient history **only with consent** and an active relationship.
4. All records marked sensitive, including counselling, psychiatry, sexual and reproductive health, gynaecology and urology, are visible only to the patient and a verified treating provider with an active relationship and applicable consent. Share grants cannot override this restriction; caregivers and administrative/support roles have no default access to sensitive clinical content.
5. Write an **audit log** entry for every read or write of patient health data.
6. Never log health data, tokens, OTPs or card details. Redact in logs and error reports.
7. Payments run through the certified gateway. Card details never touch our servers (PCI-DSS).
8. MFA for all staff accounts. Rate limit auth and OTP endpoints.
9. Sessions and consultations are **not recorded** by default. Recording needs explicit consent.
10. Support user data export and deletion.
11. Validate every input. Use parameterised queries only.
12. Store secrets in environment variables or a secrets manager, never in the repo.
13. Respect Nigerian data protection law and confirm other launch markets **(open)**. A qualified legal and compliance advisor reviews PRD section 10 before launch.
14. Show an **emergency disclaimer** and redirect to local emergency services wherever care is requested.

---

## 9. AI Scope and Guardrails

AI is assistive. It never diagnoses, prescribes or replaces a clinician.

Approved direction (2026-12-03): use an NVIDIA model; exact model/version and hosting option remain open. AI features are scheduled separately and do not block Phase 1 acceptance. See [approved release and privacy decisions](docs/decisions/release-and-privacy-decisions.md).

Allowed in v1, subject to separate scheduling:
- Smart search across providers, services and medicines
- **Symptom-to-specialty guidance**: suggests which specialist to see, with a clear "not a diagnosis" label
- Summaries of intake forms for the provider to review
- Support chatbot and FAQ assistant
- Screening reminders and recommendations (later phase)

Rules:
1. Show an AI label and disclaimer on every AI output shown to patients.
2. If symptoms suggest an emergency, show the emergency redirect instead of a suggestion.
3. Do not send identifiable health data to an AI provider without consent and a data processing agreement. Minimise and redact fields first.
4. Use synthetic inputs/outputs only for quality review. Never persist real patient prompts, outputs or clinical content in quality logs, traces, error reports or review datasets. Restrict synthetic-artifact access to authorized engineering/QA reviewers. Allow only content-free operational metrics; their retention follows an approved monitoring policy. Patient-content retention in quality storage is zero. Clinician-reviewed summaries saved as health records follow clinical-record permissions and retention instead.
5. A clinician can always override or ignore AI output.

---

## 10. API Conventions

- Base path `/v1`. JSON only. Auth with short-lived access tokens and refresh tokens.
- Resource-style routes, such as `GET /v1/providers`, `POST /v1/appointments`, `POST /v1/consultations/:id/prescriptions`.
- Standard error shape: `{ "error": { "code": "string", "message": "string", "details": {} } }`.
- Cursor pagination: `?limit=` and `?cursor=`.
- Idempotency key on payment and order creation (`Idempotency-Key` header).
- Payment webhooks verified by signature and processed idempotently.
- Generate an OpenAPI spec from code and keep the shared TypeScript client in `packages/types` in sync.
- Keep every list endpoint filterable by the PRD filters: location, specialty, price, rating, availability, language, provider gender.

---

## 11. Non-Functional Targets

- Key screens load in under 3 seconds on 4G. Search returns in under 2 seconds.
- Uptime target 99.9%. Degrade gracefully if a partner system is offline.
- Low-bandwidth mode with audio-first fallback. Offline access to records and bookings *(later, mobile)*.
- Accessibility: WCAG 2.1 AA, large text, screen reader support, plain language.
- Multi-language and local currency (NGN), with local date formats.
- Monitoring, alerting and crash reporting, with privacy controls.
- Support the latest two versions of major browsers, with a responsive layout for phones and tablets. iOS and Android versions apply *(later)*.

---

## 12. Coding Conventions

- TypeScript strict mode everywhere. No `any` without a comment explaining why.
- Format with Prettier, lint with ESLint. CI fails on lint, type or test errors.
- Branches: `main` (protected), feature branches `feat/<name>`, fixes `fix/<name>`. Squash merge with clear messages.
- Database changes only through migrations. Never edit the schema by hand.
- Tests: unit tests for business logic (pricing, slots, prescribing rules, permissions), integration tests for each module's endpoints, and end-to-end tests for the critical journeys.
- Each module exposes a small service interface. Do not import another module's repository or tables.
- Environment config through `.env` files with a committed `.env.example`.
- Store money as integer minor units (kobo), never floats.
- Store all timestamps in UTC and convert for display.

---

## 13. Critical User Journeys (acceptance tests)

1. **Telehealth:** choose service, pick provider and time, complete intake, pay, join session, receive prescription and notes, then order medicines or book tests.
2. **Lab with home collection:** search test, choose slot and address, pay, sample collected, result notification, share with doctor.
3. **Medicines:** upload prescription, pharmacist verifies, pay, track delivery, refill reminder.
4. **Equipment:** browse, compare, checkout, delivery and installation, warranty record.
5. **Mental health:** discreet booking, screening, session, follow-up plan, crisis escalation if risk is flagged.
6. **Partner:** onboard, upload documents, get verified, list services and prices, receive bookings, upload results, get paid.

---

## 14. Open Decisions

1. Launch country or city, and the regulations that follow
2. Employed providers, independent providers, or both
3. Who handles delivery and home sample collection
4. Video provider, email provider, map provider
5. Emergency and crisis protocol for urgent cases
6. Commission structure per partner category
7. Whether insurance or HMO integration is needed at launch
8. Which specialties go live at launch and which come later

---

## 15. Instructions for Claude Code

- Read this file before starting work. Follow the build order in section 7.
- **Build only the web app and portals.** Do not create or work on the mobile app.
- Build P0 items first. Do not start P2 items unless asked.
- Before writing code for a module, state the plan in a few lines and confirm it matches this document.
- Keep changes small and tested. Run lint, type check and tests before finishing a task.
- Never weaken a rule in section 8 or section 9 to make something easier. If a rule blocks the work, stop and ask.
- Do not invent medical, legal or pricing rules. Mark them as open decisions.
- When a decision is missing, choose the simplest option, note it in the pull request, and list it under open decisions.

# PRD requirements traceability

Source: [prd.md](../../prd.md), v1.1 Draft, received 2026-12-02. This maps every explicit functional requirement ID to a delivery workstream in [task.md](../../task.md) and a proposed acceptance test. Tests are specifications, not implemented or passed tests. Priority is preserved from the PRD; it does not resolve release-plan conflicts.

Use `AT-<requirement ID>` as the stable acceptance-test reference when implementing tests. Phase 1 modules flow through task milestones 2 (frontend), 3 (backend), 4 (integration) and 5 (QA); later modules use their Phase 2/3 workstreams. P1 items without an agreed phase remain backlog items.

| Requirement | PRD priority | Requirement scope | task.md workstream | Proposed acceptance test |
| --- | --- | --- | --- | --- |
| ACC-1 | P0 | Sign up and sign in via phone number or email with OTP verification | Authentication, users and access | **AT-ACC-1:** Valid phone/email OTP succeeds; expired, reused and rate-limited attempts fail. |
| ACC-2 | P1 | Optional social login | Authentication, users and access | **AT-ACC-2:** Unlinked social account cannot take over an existing identity. |
| ACC-3 | P0 | Profile with demographics, allergies, chronic conditions and emergency contact | Authentication, users and access | **AT-ACC-3:** Owner edits profile; other patients cannot read it. |
| ACC-4 | P1 | Family and dependant profiles under one account with permission controls | Authentication, users and access | **AT-ACC-4:** Authorized caregiver can manage a dependant; revoked permission denies access. |
| ACC-5 | P0 | Consent capture for data processing, telehealth and data sharing with providers | Authentication, users and access | **AT-ACC-5:** Consent version and timestamp persist; revocation blocks subsequent access. |
| ACC-6 | P1 | Multi-language support and accessible design | Authentication, users and access | **AT-ACC-6:** Approved languages render correctly; keyboard, screen reader and large text checks pass. |
| DIS-1 | P0 | Unified search across providers, facilities, services, medicines and products | Directory and bookings | **AT-DIS-1:** Search returns relevant permitted domain results with pagination. |
| DIS-2 | P0 | Filters: location, specialty, price range, rating, availability, language, provider gender | Directory and bookings | **AT-DIS-2:** Each filter and combined filters return matching results. |
| DIS-3 | P0 | Map and list views of nearby facilities | Directory and bookings | **AT-DIS-3:** Map and list represent the same nearby verified facilities; denied geolocation has a usable fallback. |
| DIS-4 | P0 | Verified-partner badge on every listing | Directory and bookings | **AT-DIS-4:** Only approved partners receive verified badges; suspension removes them. |
| DIS-5 | P0 | Service pages with description, prices, preparation instructions and reviews | Directory and bookings | **AT-DIS-5:** Service details show approved price, preparation and eligible reviews. |
| DIS-6 | P2 | Personalised recommendations and preventive screening reminders | Phase 3 / deferred backlog | **AT-DIS-6:** Opted-in users receive approved relevant reminders; opt-out suppresses them. |
| DIS-7 | P1 | Symptom-to-specialty guidance that suggests which specialist to see (not a diagnosis) | AI — only after scope confirmation | **AT-DIS-7:** Guidance is labelled non-diagnostic and redirects approved emergency cases. |
| HOS-1 | P0 | Facility profiles: services, specialists, hours, location, accepted payment methods | Directory and bookings | **AT-HOS-1:** Facility profile displays current services, specialists, hours, location and methods. |
| HOS-2 | P0 | Appointment booking with real-time slots, rescheduling and cancellation | Directory and bookings | **AT-HOS-2:** Concurrent booking attempts cannot reserve one slot twice; cancellation/rescheduling follows policy. |
| HOS-3 | P0 | Reminders by web push, SMS and email | Directory and bookings | **AT-HOS-3:** Scheduled reminders reach enabled channels without duplicates. |
| HOS-4 | P2 | Digital check-in and queue status | Phase 3 / deferred backlog | **AT-HOS-4:** Queue/check-in status updates only for authorized appointments. |
| HOS-5 | P1 | Post-visit summary shared to the patient's health record | Directory and bookings | **AT-HOS-5:** Completed visit summary appears only in the authorized patient record. |
| LAB-1 | P0 | Browse tests and packages with prices and preparation instructions | Diagnostics and preventive services | **AT-LAB-1:** Test catalogue shows current prices and preparation. |
| LAB-2 | P0 | Book an at-center visit or home sample collection with a time slot | Diagnostics and preventive services | **AT-LAB-2:** Centre and home collection slots reserve capacity and capture correct location. |
| LAB-3 | P1 | Upload a doctor's request, or order via a Health Aid consultation | Diagnostics and preventive services | **AT-LAB-3:** Doctor request and consultation order link to the correct patient and test. |
| LAB-4 | P0 | Secure delivery of results (PDF and structured values) with trend view | Diagnostics and preventive services | **AT-LAB-4:** Released results show files, structured values and trends; unauthorized access fails. |
| LAB-5 | P0 | Imaging booking (X-ray, ultrasound, CT, MRI) with report and image link delivery | Diagnostics and preventive services | **AT-LAB-5:** Imaging booking delivers authorized report and image link. |
| LAB-6 | P1 | Result-ready notifications and one-click share with a provider | Diagnostics and preventive services | **AT-LAB-6:** Result notification is discreet; sharing requires a valid grant. |
| PHA-1 | P0 | Medicine catalogue with prescription-only items clearly flagged | Pharmacy | **AT-PHA-1:** Prescription-only medicines are visibly flagged. |
| PHA-2 | P0 | Prescription upload or e-prescription linking, with pharmacist verification before dispatch | Pharmacy | **AT-PHA-2:** Unverified prescription cannot proceed to dispatch; pharmacist decision is audited. |
| PHA-3 | P0 | Cart, checkout, delivery or pickup selection and order tracking | Pharmacy | **AT-PHA-3:** Checkout supports delivery/pickup and consistent fulfilment tracking. |
| PHA-4 | P1 | Substitution suggestions with pharmacist and patient approval | Pharmacy | **AT-PHA-4:** Substitution requires both pharmacist and patient approval. |
| PHA-5 | P1 | Refill reminders and repeat orders | Pharmacy | **AT-PHA-5:** Eligible refill/repeat flow respects prescription validity and preferences. |
| PHA-6 | P1 | Drug interaction and allergy warnings at checkout | Pharmacy | **AT-PHA-6:** Approved interaction/allergy checks warn on matching cases without inventing clinical rules. |
| PHA-7 | P1 | Cold-chain and controlled-substance handling per regulation | Pharmacy | **AT-PHA-7:** Restricted and temperature-sensitive products follow approved handling rules. |
| PRE-1 | P0 | Booking for vaccinations, screening packages, dental cleaning, eye checks and wellness programmes | Diagnostics and preventive services | **AT-PRE-1:** Eligible preventive service can be discovered, booked and paid. |
| PRE-2 | P1 | Vaccination records and schedule reminders, including children | Diagnostics and preventive services | **AT-PRE-2:** Vaccination history and reminders use approved schedules and dependant permissions. |
| PRE-3 | P1 | Health education articles, short videos and checklists | Diagnostics and preventive services | **AT-PRE-3:** Only approved educational content is published. |
| PRE-4 | P1 | Personal hygiene and wellness product category in the store | Diagnostics and preventive services | **AT-PRE-4:** Hygiene/wellness products appear in the correct store category. |
| PRE-5 | P2 | Corporate and group wellness bookings | Phase 3 / deferred backlog | **AT-PRE-5:** Corporate/group bookings enforce organization access and capacity. |
| WEL-1 | P1 | Beauty and wellness catalogue and booking, kept separate from clinical search by default | Phase 3 — Scale | **AT-WEL-1:** Beauty/wellness results are excluded from default clinical search and bookable separately. |
| EQP-1 | P0 | Catalogue with specifications, certifications, warranty and usage guides | Equipment and consumables | **AT-EQP-1:** Product shows specifications, certification, warranty and usage guidance. |
| EQP-2 | P0 | Purchase flow with delivery, installation request and returns policy | Equipment and consumables | **AT-EQP-2:** Purchase captures delivery/installation needs and displays approved returns policy. |
| EQP-3 | P2 | Rental option for equipment | Phase 3 / deferred backlog | **AT-EQP-3:** Rental dates prevent conflicting allocations and use approved deposit/return rules. |
| EQP-4 | P2 | Bulk ordering and business accounts for clinics and care homes | Phase 3 / deferred backlog | **AT-EQP-4:** Bulk ordering enforces account permissions and agreed pricing. |
| EQP-5 | P0 | Vendor verification and compliance documents required before listing | Equipment and consumables | **AT-EQP-5:** Unverified vendor cannot publish equipment listings. |
| TEL-1 | P0 | Consultation across all specialties in section 6, managed as configurable data | Telehealth | **AT-TEL-1:** Approved specialty and versioned intake can be enabled without deployment. |
| TEL-2 | P0 | Modes: video, audio and secure chat, with low-bandwidth fallback | Telehealth | **AT-TEL-2:** Video/audio/chat work; throttled connection exercises audio fallback. |
| TEL-3 | P0 | Scheduled and on-demand consultations with a waiting room | Telehealth | **AT-TEL-3:** Scheduled and on-demand requests reach the correct waiting queue without double assignment. |
| TEL-4 | P0 | Pre-consultation intake form, with specialty-specific questions | Telehealth | **AT-TEL-4:** Each specialty validates required intake fields and records definition version. |
| TEL-5 | P0 | In-consult tools: notes, e-prescription, lab and imaging orders, referral to partner facility | Telehealth | **AT-TEL-5:** Authorized clinician creates notes, prescription, test order and referral for the correct patient. |
| TEL-6 | P0 | Post-consult summary, follow-up scheduling and care plan | Telehealth | **AT-TEL-6:** Completed consultation exposes reviewed summary, care plan and follow-up booking. |
| TEL-7 | P0 | Mental health safeguards: risk screening, crisis escalation protocol, local emergency contacts | Telehealth | **AT-TEL-7:** Approved risk scenario triggers the documented partner escalation and verified contact display. |
| TEL-8 | P0 | Enhanced privacy for counselling, psychiatric, reproductive and related records: restricted visibility, user-controlled sharing, discreet notifications | Telehealth | **AT-TEL-8:** All sensitive records deny caregivers, unrelated providers and administrative/support roles by default; only the patient and consented active treating provider can access them, including via share grants; notifications remain discreet. |
| TEL-9 | P1 | Photo upload for assessment (dental, dermatology, ENT, eye), with referral to partner facilities | Telehealth | **AT-TEL-9:** Authorized image upload works; unsafe uploads and unrelated viewers are rejected. |
| TEL-10 | P0 | Session recording off by default; only with explicit consent where permitted | Telehealth | **AT-TEL-10:** Sessions start unrecorded; any recording enablement requires permitted explicit consent. |
| TEL-11 | P0 | Prescribing rules enforced by provider licence and jurisdiction | Telehealth | **AT-TEL-11:** Expired/unlicensed/out-of-jurisdiction prescribing and disallowed medication are blocked. |
| TEL-12 | P2 | Group therapy and support groups | Phase 3 / deferred backlog | **AT-TEL-12:** Only authorized consenting participants enter a group session. |
| TEL-13 | P1 | Nursing services: booking and dispatch for in-person home visits | Telehealth | **AT-TEL-13:** Nursing booking captures address and dispatches an authorized nurse; no video room is substituted. |
| TEL-14 | P1 | Physiotherapy programmes: exercise plans, sessions and progress notes | Telehealth | **AT-TEL-14:** Exercise plan, sessions and progress remain scoped to patient and treating provider. |
| TEL-15 | P0 | Emergency disclaimer and redirection to local emergency services | Telehealth | **AT-TEL-15:** Care entry points display approved emergency guidance and local redirection. |
| PAY-1 | P0 | Pay via cards, mobile money, bank transfer and local payment methods | Payments and records | **AT-PAY-1:** Supported Nigerian payment methods reconcile success and failure without duplicate charges. |
| PAY-2 | P0 | Transparent pricing with taxes, fees and delivery costs shown before payment | Payments and records | **AT-PAY-2:** Checkout total matches server calculation and displays all applicable charges. |
| PAY-3 | P1 | Health Aid wallet for top-up, refunds and promotional credits | Wallet | **AT-PAY-3:** Ledger remains balanced under duplicate top-ups, refunds and concurrent debits. |
| PAY-4 | P0 | Refunds and cancellations per partner policy, with clear status | Payments and records | **AT-PAY-4:** Cancellation/refund applies the accepted policy version and exposes status. |
| PAY-5 | P0 | Digital receipts, invoices and downloadable statements | Payments and records | **AT-PAY-5:** Receipt/invoice/statement totals match reconciled transactions and are owner-only. |
| PAY-6 | P0 | Split payments and automated settlement to partners, net of commission | Payments and records | **AT-PAY-6:** Commission and partner net match approved rules; duplicate events do not duplicate settlement. |
| PAY-7 | P0 | Fraud detection and PCI-DSS compliant processing through a certified gateway | Payments and records | **AT-PAY-7:** Gateway signature and replay tests pass; server never receives raw card data. |
| PAY-8 | P2 | Instalments, insurance co-pay or HMO integration | Phase 3 / deferred backlog | **AT-PAY-8:** Approved instalment/co-pay/HMO scenario reconciles payer obligations. |
| REC-1 | P0 | Personal health record: visits, prescriptions, results, vaccinations, notes | Payments and records | **AT-REC-1:** Permitted source records aggregate for the correct patient only. |
| REC-2 | P0 | User-controlled sharing with providers (time-limited, revocable) | Payments and records | **AT-REC-2:** Grant expiry/revocation immediately prevents subsequent access; sensitive-record grants never authorize anyone outside the patient and consented treating provider. |
| REC-3 | P1 | Upload and organisation of external documents | Payments and records | **AT-REC-3:** Owner uploads and organizes safe documents; other patients are denied. |
| REC-4 | P2 | Export of records in PDF and standard formats such as FHIR | Phase 3 / deferred backlog | **AT-REC-4:** Authorized export contains the permitted record scope and validates target format. |
| NOT-1 | P0 | Web push, SMS, email and in-app notifications with user preferences | Notifications, support and administration | **AT-NOT-1:** Web push, SMS, email and in-app messages honor preferences and hide sensitive content. |
| REV-1 | P1 | Verified ratings and reviews after completed services | Notifications, support and administration | **AT-REV-1:** Only an eligible completed-service participant can submit a review. |
| SUP-1 | P0 | In-app support chat, ticketing and complaint escalation | Notifications, support and administration | **AT-SUP-1:** Authorized support chat creates a traceable conversation/ticket and escalates complaints. |
| SUP-2 | P1 | FAQs and help center | Notifications, support and administration | **AT-SUP-2:** Published FAQs are searchable and accessible; unpublished content is hidden. |

## Requirements without functional IDs

| PRD section | Task mapping | Acceptance evidence |
| --- | --- | --- |
| 3: success metrics | Launch analytics and operational monitoring | Agree registration target; define denominators and dashboards for engagement, completion, fulfilment, ratings, retention, uptime and payment success. These are measurement targets, not launch test results. |
| 6: specialty modes and safeguards | Telehealth; launch scope reconciliation | Each enabled specialty has approved mode/intake/privacy rules; nursing stays in-person. |
| 8: three portals | Milestone 2 portal work and milestone 3 admin/access services | Run onboarding, provider treatment and admin oversight journeys; reject cross-organization access. |
| 9: seven user journeys | Milestone 4 and Phase 2/3 acceptance | Exercise telehealth, lab collection, medicines, equipment, mental health, specialist referral and home nursing in their approved release. |
| 10: non-functional requirements | Milestone 5 | Performance, load, accessibility, browser, outage, privacy and restore evidence. |
| 11: regulatory and safety | Scope decisions and milestone 5 reviews | Obtain qualified review and approved protocols; no regulatory approval is claimed by this mapping. |
| 12–13: architecture and design | Foundation, shared frontend and integration | API-first boundaries, responsive accessible UI, discreet entry points and sandbox integration evidence. |
| 14–18: releases, revenue, risks and dependencies | Launch decisions; phased task list | Resolve release conflicts, assign owners, obtain provider agreements and validate operations. |

## Release conflicts requiring a decision

See [launch decisions](../decisions/launch-decisions.md). In particular, P0 commerce requirements are deferred by the release plans; equipment differs between the PRD and engineering phases; TEL-1 has broader scope than the primary-care/counselling MVP. Mapping coverage does not resolve these conflicts.

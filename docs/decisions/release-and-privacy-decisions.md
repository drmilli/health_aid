# Release boundaries and privacy decisions

Date: 2026-12-03. Covers the tasks originally at task.md lines 22–29. “Resolved” means supported by existing project requirements; “pending” means no decision has been supplied. Owner roles indicate the responsible function, not an appointed individual. No clinical, legal or pricing policies are invented here. The project owner approved this document on 2026-12-03, selected NVIDIA as the AI model direction, and confirmed external logistics companies plus an in-house logistics capability. This approval is not a completed clinical/legal review.

## Decision register

| Task | Status | Decision / outstanding question | Responsible role |
| --- | --- | --- | --- |
| 22: delivery, collection, nursing dispatch | Approved operating model | External logistics companies plus Health Aid in-house logistics. Named operators and allocation by delivery, collection and nursing dispatch remain implementation prerequisites; logistics approval does not authorize couriers to perform clinical work. | Admin configures companies, in-house operations owner, service assignments and coverage |
| 23: insurance/HMO | Resolved from existing scope | Remains Phase 3, outside Phase 1 acceptance. Both engineering section 6 and PRD section 14 defer it; PAY-8 is P2. | Product owner; engineering implements the agreed phase boundary |
| 24: AI priority | Approved | AI does not block Phase 1 and is scheduled separately. Use an NVIDIA model; exact model/version, deployment option and terms remain open. | Product owner |
| 25: store builds | Resolved from explicit web-only scope | Milestone 5 covers production web builds, staging QA and handover. No mobile application or app-store submission. | Engineering / QA |
| 26: acceptance boundaries | Resolved for Phase 1 vs later delivery | Core clinical access is accepted independently of pharmacy, diagnostic fulfilment and equipment purchasing. Equipment's Phase 2 vs Phase 3 placement remains a separate open decision. | Product owner accepts scope; QA maintains separate suites |
| 27: AI quality logs | Approved | No real patient prompts/outputs in quality-review storage; use synthetic cases and content-free metrics. See below. | Product owner with privacy/compliance reviewer |
| 28: sensitive-record sharing | Approved | Patient + consented treating-provider access only for sensitive records; share grants do not override this restriction. See below. | Product owner with clinical/privacy reviewer |
| 29: record decisions and owners | Completed | This register and launch-decisions.md distinguish confirmed decisions, proposed rules and unresolved ownership. Named operational contacts still need assignment. | Project owner assigns named contacts; engineering maintains records |

## Acceptance boundaries

### Phase 1 gate

- Patient account, consent, directory, verified facility/provider details and booking.
- Scheduled/on-demand telehealth for the approved launch specialties, intake, modes/fallback, notes, prescription, summary and referral.
- Mental-health privacy and the approved partner crisis workflow.
- Paystack checkout, reconciliation, receipts/invoices/statements, approved refunds and settlements.
- Basic records and permitted sharing; notifications and support chat/tickets.
- Partner verification/listing/booking/payout, provider consultation and admin oversight.
- Security, accessibility, performance, backup/restore and operational checks in milestone 5.

A consultation may create a prescription, test request or referral in Phase 1. Purchasing medicines, fulfilling a laboratory order, collecting a sample and delivering equipment are later-service acceptance gates. Do not advertise unavailable fulfilment or report a simulated purchase as a successful end-to-end clinical journey. Patient-facing follow-up actions must honestly show which services are available.

### Later-service gates

- Pharmacy: prescription verification, checkout, delivery/pickup and fulfilment tracking.
- Diagnostics: centre/home-collection booking, collection tracking, result release and sharing.
- Equipment: purchase, delivery/installation and warranty. Excluded from Phase 1 regardless of unresolved Phase 2/3 placement.
- Insurance/HMO: Phase 3 only. Underwriting and claims processing remain excluded.

Keep separate browser/API test suites and acceptance records for these domains. Later suites must not be represented as passing or required to sign off an otherwise agreed Phase 1 scope. The outstanding launch-specialty conflict still requires its own resolution.

## Approved AI quality-review rule

This approved rule reconciles engineering section 8's prohibition on logging health data with section 9's request to log AI inputs/outputs. Removing names alone is not sufficient for this design.

- Real patient prompts, outputs, free text, attachments and clinical summaries are never persisted in quality logs, traces, error reports, replay tools or review datasets.
- Debug capture of request/response bodies is disabled in the AI adapter and monitoring integrations.
- Quality evaluation uses synthetic inputs/expected outputs containing no real patient data.
- Operational metrics contain only allowlisted fields such as model/version, duration, token count, status code and aggregate error category; no patient IDs, record IDs, prompts or clinical labels.
- Access to synthetic evaluation artifacts is limited to authorized engineering/QA reviewers. Treat changes to the allowlist as security-reviewed code changes.
- Real patient content retention in quality storage is zero because it is never captured. Retention of content-free operational metrics must be set in the approved monitoring policy; no arbitrary duration is selected here.
- A clinician-reviewed summary saved into a patient's health record is clinical data, not a quality log; it follows record consent, access, audit and retention rules.
- AI vendor processing, consent, retention settings and agreements remain separate prerequisites before sending real patient data.

Engineering section 9 rule 4 is aligned. Implementation remains outstanding: add redaction/allowlist checks and verify synthetic sentinel clinical content cannot enter quality logs. Real-patient AI quality logging is prohibited.

## Approved sensitive-record rule

- Patient access requires authenticated ownership. Treating-provider access requires a verified provider, active relationship and applicable consent.
- For protected counselling, psychiatric and sexual/reproductive records, a share grant cannot override the patient/treating-provider restriction in engineering section 8.
- Approved consistent extension: use the same restrictive rule for all specialties marked sensitive, including gynaecology and urology, until an approved policy distinguishes them.
- No default access for caregivers, partner administrators, support, finance or platform administrators to sensitive clinical content.
- New-provider access requires the approved treating-relationship and consent workflow; an arbitrary share-link recipient does not qualify.
- Revocation/expiry blocks future access; audit events contain access metadata, not clinical content. Emergency/crisis involvement does not itself introduce an unapproved access override.
- Enforcement must cover list/search, attachments, signed links, exports, summaries, chat and notifications as well as primary record endpoints.

Engineering sections 5 and 8 and REC-2/TEL-8 acceptance cases are aligned. Implementation and access-control tests remain outstanding. This decision does not establish legal retention or clinical emergency exceptions; those require the approved protocol/policy.

## Ownership clarification — 2026-12-03

The project owner assigned logistics setup (task 33) to admin and will handle NVIDIA selection/account setup (task 34) personally. These assignments resolve who supplies the configuration; they do not mean contracts, operator assignments, credentials or model validation are complete. Engineering will integrate and validate supplied configuration.

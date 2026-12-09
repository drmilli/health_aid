# Telehealth and clinical workflows

Migration `0007_telehealth_clinical.sql` adds immutable intake definitions, consultation queues, presence, durable chat, clinical artifacts, prescribing configuration and media-room closure work. These are backend APIs; the browser device checks, video SDK controls, polling/reconnect UI and actual network-quality validation are not implemented by this change. `GET /v1/telehealth/consultations/:id` also returns `patient: { firstName, lastName }` to the assigned clinician once they have accepted the visit (and while consent and licence checks pass); the queue stays anonymous and the patient's own view is unchanged. Clinicians use the portal's Online visits screens after staff sign-in with a passkey ([staff-sign-in.md](staff-sign-in.md)).

## Configuration and media integration

Set `TELEHEALTH_CONSENT_VERSION` to the version of approved text displayed before joining. Missing configuration blocks joining. `VIDEO_PROVIDER=disabled` is the default and room-token requests return 503. Chat and clinical workflows still operate. An optional Daily evaluation adapter is available with `VIDEO_PROVIDER=daily` and `DAILY_API_KEY`; this does not select/approve a vendor or its processing agreement. No live Daily call or credential validation has been performed.

The adapter uses private opaque room names, two participants, pseudonymous per-consultation participant IDs, no owner/admin privileges, recording/transcription/screen sharing disabled, room expiry and room-bound 60-second tokens with ejection on expiry. Audio tokens allow sending audio only. Tokens are returned only to the authenticated patient or currently authorized assigned clinician in an active consultation and are never stored or audited as content. Never put a token in a URL, persistent browser storage or application logs.

The API returns `renewAfterSeconds: 40`; a client must reauthorize and use a fresh token when reconnecting/rejoining. The room adapter alone does not implement seamless renewal or demonstrate network performance. Existing vendor connections cannot be synchronously revoked by a database update: scheduled room closure provides prompt termination, and token expiry bounds a successfully enforced vendor lease to 60 seconds. Validate this behavior in the sandbox before live use. Client presence is advisory and never proves identity or clinical attendance.

Implementation references: Daily [room creation](https://docs.daily.co/reference/rest-api/rooms/create-room), [meeting tokens](https://docs.daily.co/reference/rest-api/meeting-tokens/create-meeting-token), and [room updates](https://docs.daily.co/reference/rest-api/rooms/update-room). Vendor account defaults, recording controls, contract/residency requirements, error behavior and token expiry/reconnect behavior still require sandbox validation. No clinical content, names, emails or patient account IDs are sent in room/token payloads.

## Intake and queue

Admins with MFA create specialty forms via `POST /v1/telehealth/intake-forms` with `{ specialty, version, fields }`. Each field has `id`, `label`, `type` (`text`, `boolean`, `number`, `choice`), `required`, and `options` for choices. Definitions have up to 50 fields and cannot be overwritten. Create a new version for changes. `GET /v1/telehealth/intake-forms/:serviceId` returns matching specialty versions to authorized patient/provider sessions. The client must display approved form content; no diagnosis or automated crisis triage is inferred from answers. Secure-photo intake remains pending attachment scanning/access controls.

`POST /v1/telehealth/consultations` takes `serviceId`, optional `bookingId`, UUID `requestKey`, `intakeFormId`, `answers`, `consentVersion`, `accepted: true` and `mode` (`video`, `audio`, `chat`). Unknown answers/fields and missing required answers are rejected. Joining requires current data-processing consent, verified/live provider and partner, scoped provider membership and a telehealth service. Self-treatment is rejected. A telehealth consent is recorded for exactly this consultation's patient and assigned provider; it expires after a technical 12-hour session limit, which is not a data-retention period.

Without a booking this is a free-service on-demand queue for that service's assigned clinician; paid on-demand checkout and routing across multiple providers are not implemented. A scheduled booking must be confirmed, owned by the patient, for the same service and between 30 minutes before its start and its end. One live consultation per patient is permitted. The request key is retry-safe and cannot be reused for another service/booking. A booking can create only one consultation. Active consultations block cancellation/rescheduling of the underlying booking; cancel the consultation first.

- `GET /v1/telehealth/me?offset=0`: patient's consultations.
- `GET /v1/telehealth/queue?offset=0`: assigned clinician's queue metadata; no patient names, answers or clinical contents.
- `GET /v1/telehealth/consultations/:id`: authorized detail/intake/presence.
- `POST .../:id/transition`: `{ version, action }` with `claim`, `start`, `complete` or `cancel`.

Lifecycle: `queued → waiting → active → completed`; a patient can cancel a live consultation, including after withdrawing consent. Only the assigned verified clinician with MFA and applicable consent can claim/start/complete. Claim serializes on the clinician; a database index permits one waiting/active consultation per clinician. Stale revisions return 409. This is not an emergency service or a guarantee of immediate clinician availability; approved escalation procedures and staffing rules remain release dependencies.

## Waiting rooms, chat and fallback

`POST .../:id/presence` accepts `connection: connected|reconnecting|disconnected` and a mode. Heartbeats are suggested every 15 seconds; presence is stale after 45 seconds. Use bounded client retry/backoff starting at the returned three seconds and present audio/chat fallback choices. No media token is issued before the clinician starts the session.

`POST .../:id/room-token` accepts `{ mode: "video" }` or `{ mode: "audio" }`. `POST .../:id/messages` accepts UUID `clientMessageId` and `body` (1–4000 characters). Stable message IDs deduplicate reconnect retries; reusing an ID with different text returns 409. `GET .../:id/messages?offset=0` returns chronological pages of 50. Chat is stored in the application's database, not in vendor chat logs. Polling/WebSocket presentation and browser bandwidth adaptation remain frontend integration work. Do not render message text as HTML.

Live reads/writes recheck consent, licence, provider verification, organization membership and booking eligibility. Other patients receive 404; admin/caregiver roles have no clinical bypass. Patients retain their own historical chats and reviewed records after completion/revocation. Provider access ends when the consultation ends; continuing-care relationships require a separate future workflow.

## Clinical artifacts

Routes under `/v1/clinical/consultations/:id/artifacts`:

- `GET ?offset=0`: patients see reviewed artifacts; the active assigned clinician can also see drafts.
- `POST`: clinician creates `{ kind, content }` during an active consultation.
- `PUT /:artifactId`: same kind/content plus current `version`; drafts only.
- `POST /:artifactId/review`: `{ version, reviewed: true }` explicitly approves the record.

Kinds and content:

| Kind | Fields |
| --- | --- |
| `note`, `summary` | `text` |
| `care_plan` | `goals` (string array), `instructions` |
| `follow_up` | future ISO `scheduledAt`, `instructions` |
| `test_request` | `tests` (string array), `reason` |
| `referral` | verified `targetOrganizationId`, `reason` |
| `prescription` | `items` (code, dose, route, frequency, duration, integer quantity), `instructions` |

Unknown content fields are rejected. Review captures issuer identity/time and makes the artifact immutable. Corrections require a new reviewed artifact; a formal amendment linkage/version-history workflow remains pending. Summaries are clinician-authored/reviewed; NVIDIA-generated summaries are not enabled. Care plans/follow-ups are records, not automatically booked appointments or delivered notifications. Referrals/test requests do not initiate partner fulfilment, laboratory orders or payments.

Prescribing is disabled for every clinician/drug by default. An admin must configure `PUT /v1/clinical/prescribing-scopes/:providerUserId` with `{ enabled, evidenceReference }` and `PUT /v1/clinical/formulary/:code` with `{ name, strength, enabled, restricted, evidenceReference }`. Restricted/controlled entries are rejected in this phase. Admins read the whole list, switched-off entries included, with `GET /v1/clinical/formulary`, and a clinician's permission with `GET /v1/clinical/prescribing-scopes/:providerUserId` (`{ enabled, evidenceReference, updatedAt }`). The portal's **Admin → Medicines list** and clinician review page use these. A clinician reads their own permission and the enabled medicines with `GET /v1/clinical/prescribing/me` (`{ enabled, formulary: [{ code, name, strength }] }`; the list is empty unless they are enabled). The portal's visit room uses it for the prescription form. Formulary codes should match pharmacy product SKUs so patients can order a prescription. The references must point to approved independent scope/formulary reviews. This implementation does not decide clinical appropriateness, scope-of-practice rules or medication restrictions. Qualified reviewers must supply the approved configuration; do not enable arbitrary medicines for production.

Prescription review rechecks active consent, consultation, clinician verification, unexpired licence, NG jurisdiction, enabled scope and every formulary code; name/strength/issuer details are snapshotted from server data. No dosage recommendations, interactions engine, signature PDF, pharmacy transmission or dispensing is implemented.

## Cleanup and operations

Run `pnpm --filter @health-aid/api telehealth:cleanup` on a scheduler (target every five seconds when live media is enabled), preventing overlapping job runs. A compiled deployment can run `node scripts/telehealth-cleanup.mjs` without rebuilding each time. The job marks invalid/expired consultations cancelled, closes created media rooms, and retries failures. Consent revocation queues room closure in the same database transaction, including data-processing consent revocation. Completion/cancellation queues closure too. Failed closures remain pending; monitor the nonzero job exit status. The 12-hour session expiry does not delete clinical data.

The outbox job is implemented, but no scheduler has been deployed. All reads/writes are audited without clinical text; production storage encryption, retention, backups and restricted database access remain deployment responsibilities. There are no patient-content admin endpoints. Tests use synthetic data and a mocked media adapter; browser media, real vendor revocation, multi-connection contention and actual prescribing governance require separate validation.

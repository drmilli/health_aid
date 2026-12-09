# Directory search and bookings

Migration `0006_catalogue_bookings.sql` adds the service catalogue, eligibility view, appointment slots, bookings and a transactional event outbox. Nigeria uses NGN integer minor units (kobo); timestamps are timezone-aware and the display timezone is Africa/Lagos. No live Neon migration has been run.

## Catalogue and search

`GET /v1/directory/search` returns service listings containing the provider and partner names. It supports `q` (literal substring), exact case-insensitive `city` and `specialty`, exact `language`, `mode=in_person|telehealth`, `category=clinical|wellness`, `minPriceMinor`, `maxPriceMinor`, `available=true` and `offset`. Results are ordered by name/ID, 50 per page. `available=false` leaves availability unfiltered. Clinical and wellness services have explicit categories. Existing `/directory/providers` and `/directory/partners` remain separate verified-profile directories; search currently discovers providers/partners through their services.

`GET /v1/directory/services/:id` returns public service detail. Only active services with verified/unexpired provider and partner profiles, an active provider account/global role, and active scoped provider membership in that partner are discoverable/bookable. Private licences, registration identifiers and patient data are excluded. Availability-filtered results also require an enabled future unoccupied slot within the verification/licence period. Maps/radius, ratings, gender filters, typo tolerance, multilingual ranking and AI symptom guidance remain separate work.

Staff admins with MFA use:

- `GET /v1/directory/admin/services?offset=0` and `GET .../services/:id` to inspect all catalogue states.
- `POST /v1/directory/admin/services` to create a service.
- `PUT /v1/directory/admin/services/:id` to replace editable fields with the current `version`.

Required input: `providerId`, `organizationId`, `name`, `description`, `preparation`, `mode`, `category`, `priceMinor`, `currency: "NGN"`, `durationMinutes`, `holdMinutes`, `cancellationNoticeMinutes`, `rescheduleNoticeMinutes`, `active`. Values are explicitly admin-supplied, not approved business defaults. Price zero is an intentional free service. Durations are 5–480 minutes; hold lifetime is 1–30 minutes. These are technical bounds. Provider, organization, duration, mode and category are immutable after creation; create another service for those changes. Deactivate via `active: false`; there is no destructive catalogue delete.

Provider and partner global-role provisioning/staff MFA login are still pending. Catalogue/slot management cannot be accessed using patient OTP.

## Slots

- `POST /v1/bookings/admin/slots` with `{ "serviceId": "<uuid>", "startsAt": "2027-06-01T10:00:00+01:00" }` creates one capacity-one slot. The end is derived from service duration.
- `DELETE /v1/bookings/admin/slots/:id` disables an unoccupied slot. Active holds and confirmed bookings block disabling.
- `GET /v1/bookings/availability/:serviceId?offset=0` returns up to 50 future available slots and `timeZone: "Africa/Lagos"`.

Starts must include `Z` or an explicit offset. Creation locks the provider to reject overlapping slots across all their services; disabled slots also retain their time interval, so they cannot be recreated under another ID. No recurring hours, bulk generation, room resources or group capacity is implemented yet. Slots cannot extend beyond licence/provider/partner verification expiry. Public availability contains no booking or patient identifiers.

## Patient booking flow

All self-service paths require the patient role and an authenticated session. Creating holds, confirming and rescheduling also require onboarding and active current-version data-processing consent. Consent is checked again inside the booking transaction while holding the profile lock shared with consent updates. Own reads and cancellation remain available after consent withdrawal. There are no administrative/caregiver/provider booking-detail overrides.

| Method | Route under `/v1/bookings` | Body / behavior |
| --- | --- | --- |
| POST | `/holds` | `slotId`, stable UUID `idempotencyKey` |
| GET | `/me?offset=0` | Own booking history, 50 per page |
| GET | `/me/:id` | Own booking detail; another patient's ID returns 404 |
| POST | `/me/:id/confirm` | Current `version`; only free bookings can confirm today |
| POST | `/me/:id/cancel` | Current `version`; held or confirmed booking |
| POST | `/me/:id/reschedule` | Current `version`, new `slotId`; confirmed booking only |

States: `held → confirmed → cancelled`, or `held → cancelled/expired`. A hold snapshots server-side price/currency and cancellation/rescheduling notice periods. Clients cannot set patient identity, payment state, prices or booking status. The hold expires at the earlier of its configured lifetime or appointment start. Reads report elapsed holds as expired; confirmation and slot reuse materialize expiry with an audit event. Repeating the same patient/key/slot returns the same booking; reusing that key for another slot returns 409. Use a new key for a genuinely new attempt after expiration/cancellation.

Free confirmation rechecks live service/provider/partner eligibility. Paid holds cannot be confirmed by this endpoint (409); a verified payment reconciliation flow must be built before accepting paid checkout. No payment is taken by these routes. This avoids inventing payment, cancellation-fee or refund behavior. Existing confirmed appointments are retained if a listing becomes ineligible; operational cancellation/notification remains to be built.

Confirmed cancellations and reschedules must precede the snapshotted notice deadline. Rescheduling only supports a slot for the same service at the same current price. It keeps the original notice-policy snapshot and atomically releases the old slot after acquiring the new one; a failed attempt leaves the original unchanged. Expired holds cannot be confirmed. Repeated successful confirmation/cancellation is idempotent; other stale revisions return 409. The generic conflict envelope currently requires reloading booking/availability to identify the current state.

## Consistency and privacy

Patient locks serialize their booking changes and prevent overlapping patient appointments. Slot row locks serialize reservation attempts; a partial unique index prevents multiple held/confirmed rows for a slot. Provider locks serialize slot creation. Live eligibility and policy rows are locked while holding/confirming. All mutations and self-service reads are audited transactionally without consultation names or clinical text. Outbox records contain only booking ID, event type and timestamp; they are not notification deliveries.

Tests cover concurrent HTTP hold attempts, SQL uniqueness, expiry, idempotency, permissions, consent revocation, configured notice periods, failed reschedule rollback, free confirmation and paid-confirmation rejection. PGlite uses one serialized connection; these tests do **not** replace true multi-connection PostgreSQL/Neon contention/load testing.

## Remaining work

- Verified payment webhooks/reconciliation, paid confirmation, refunds and checkout retry recovery.
- Telehealth/intake consent, approved intake definitions and clinical booking-to-treatment relationship integration.
- Staff appointment workflows, completion/no-show rules, partner cancellation and expiry disruption handling.
- Reminder scheduling and outbox delivery/retry/deduplication; no email/SMS reminder is sent yet.
- Recurring schedules, operating hours, multi-resource capacity and richer discovery filters.
- Apply migration 0006 on a development Neon branch and run multi-connection contention/load tests.

Shared clients are `catalogueApi` and `bookingsApi` in `packages/types`; OpenAPI lists request fields. All responses use `Cache-Control: no-store`.

## Clinician schedule (portal)

For the signed-in clinician only (`provider:manage:self`, a staff session with a passkey). Slots are always the clinician's own; services are found through their provider profile.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/v1/bookings/provider/schedule?from&to` | At most 42 days. Returns `{ services, slots }`. Each slot carries the booking that occupies it (confirmed, or held and unexpired) and any linked online visit. The patient's first and last name are included only for confirmed bookings, and each such read is audited. No contact or health details. |
| POST | `/v1/bookings/provider/slots` | `{ serviceId, startsAt: [1-200 ISO times] }`. The service must be bookable now. Past times, times overlapping an open slot, and times ending after the licence or either verification expires are skipped. A switched-off free slot at the same start is reused. Returns `{ created, skipped }`. |
| POST | `/v1/bookings/provider/slots/close` | `{ from, to }`, at most a year. Time off: switches off every free slot starting in the range. Returns `{ closed, booked }`, where `booked` counts slots in the range that stay on because they're booked. |
| DELETE | `/v1/bookings/provider/slots/:id` | Switches off one free slot; `409` if it's booked or held. |

Clinicians can't cancel or move a patient's booking themselves.

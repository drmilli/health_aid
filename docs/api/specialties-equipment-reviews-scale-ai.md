# Specialties, equipment, reviews, scale features and AI

Backend implementation. Apply migrations `0011_specialties_equipment_scale_ai.sql` and `0012_service_ratings.sql` with the migration runner. Every route keeps the API's default-deny authorization. Admin routes need the named admin permission, and staff MFA applies as elsewhere. Only these reads are public: `GET /v1/specialties`, `GET /v1/equipment/catalogue`, `GET /v1/reviews/services/:id`, `GET /v1/reviews/products/:id` and `GET /v1/scale/plans`. Lists return 50 items per page and take `?offset=`. Request and response schemas are in [openapi.json](openapi.json).

## Expanded specialties

- `GET /v1/specialties`: enabled specialties, each with its category (`clinical` or `wellness`), allowed formats, sensitivity flag, scope, referral and emergency instructions.
- `GET /v1/specialties/admin/templates` and `PUT /v1/specialties/admin` (`admin:verification:manage`): create or update a specialty. Updates are versioned. The `formats` are `video`, `audio`, `chat` and `in_person`.
- `PUT /v1/specialties/admin/:id/credentials`: `{providerUserId,enabled,expiresAt,evidenceReference}`. Grants or revokes a provider's credential for the specialty.
- `PUT /v1/specialties/admin/:id/services`: `{serviceId,intakeFormId?}`. Ties a directory service to the specialty and, optionally, to an intake form.
- When a service is tied to a specialty, it appears in search and can be booked only if all of these hold:
  - The specialty is enabled.
  - The provider's specialty and the service's category match it.
  - The provider holds an enabled credential for it that hasn't expired.

  Untied services behave as before.
- Still open: intake form questions are seeded rather than edited in an admin tool, and specialty wording needs clinical sign-off.

## Equipment

- `GET /v1/equipment/catalogue`: active, compliance-approved products from verified vendors. Each product has specifications, a certification reference, warranty months, a usage guide, a returns policy, a price, a daily rental price, a deposit, stock and an installation option.
- `POST|PUT /v1/equipment/partners/:organizationId/products[/:id]` (vendor members): create or update products. A change sends the product back for compliance review.
- `POST /v1/equipment/admin/products/:id/review` (`admin:verification:manage`): `{version,approved,evidenceReference}`.
- `POST /v1/equipment/orders` (patient, onboarding complete): `{productId,requestKey,quantity,mode,rentalDays?,address,installationRequested}`, where `mode` is `purchase` or `rental`. The order snapshots price, warranty and returns terms, and reserves stock. `requestKey` makes the call idempotent.
- `GET /v1/equipment/orders[/:id]`: lists the caller's own orders. Vendors use the matching `/partners/:organizationId/orders` routes.
- `POST .../orders/:id/transition`: `{version,action,evidenceReference}`.
  - Actions: `cancel`, `dispatch`, `deliver`, `install`, `request_return`, `receive_return`.
  - Order states: `submitted`, `paid`, `dispatched`, `delivered`, `installed`, `return_requested`, `returned`, `cancelled`.
- Payment uses the existing payments flow (an equipment order is a payment target).
- The vendor's settlement becomes eligible only after verified payment and delivery. Rental deposits are held out of released settlements, and rentals track a due date.
- Not built yet:
  - bulk or business ordering (EQP-4)
  - warranty claims
  - delivery of rental due-date reminders

## Reviews

- `POST /v1/reviews/bookings/:id/complete` (`clinical:write:treating`): after an in-person booking ends, the treating provider marks it complete, with an evidence reference. An in-person booking can be reviewed only after this. An online visit can be reviewed once its consultation is completed. The clinician schedule (`GET /v1/bookings/provider/schedule`) returns `serviceCompleted` for each slot. The portal's Today page lists in-person visits that have ended but haven't been marked complete, each with a "Patient was seen" button.
- `POST /v1/reviews` (patient, onboarding complete): `{bookingId | equipmentOrderId, rating 1–5, body, publicConsent: true}`. Allowed once per completed booking or delivered order, and only by its owner.
- New reviews are `pending` and not public. `GET /v1/reviews/admin/queue` and `POST /v1/reviews/admin/:id/moderate` (`admin:operations:manage`) publish or reject them. Queue items include `service_name`, `provider_name` or `product_name` so moderators know what each review is about. They never include who wrote it. Administrators can't moderate their own reviews. The portal page is `/admin/content`.
- `POST /v1/reviews/:id/withdraw`: the author removes their review, and it drops out of public totals. `GET /v1/reviews/mine` lists the caller's reviews.
- `GET /v1/reviews/services/:id` and `GET /v1/reviews/products/:id`: published reviews with `{count, average}`, where `average` is a number or `null`. They never include patient or order identifiers. The patient app shows them on the clinician's page, labelled by month only.
- In the patient app, the review screen sends to `POST /v1/reviews`. Selected "what went well" tags and the comment are combined into `body`. Each booking's review state comes from `GET /v1/reviews/mine`. A booking can have only one review, even after it is withdrawn.
- **Ratings in search:** `GET /v1/directory/search` results now include:
  - `rating_count`: published reviews only.
  - `rating_average`: rounded to one decimal; `null` when there are no published reviews.

  New query parameters:
  - `sort=rating`: best average first, then most reviews; unrated services come last. The default is `sort=name`.
  - `minRating=1..5`: hides unrated services and those below the value.

## Scale features

- **Family:**
  - `POST /v1/scale/family`: a patient invites a caregiver with `{caregiverUserId,label,expiresAt}`.
  - `POST .../family/:id/accept|revoke`, and `GET /v1/scale/family`.
  - `GET .../family/:id/appointments`: an accepted caregiver sees appointment times and status. A family link never grants access to records, consultations or prescriptions.
- **Business accounts:**
  - `POST|GET /v1/scale/businesses`: create and read business accounts.
  - `GET .../businesses/:id/statement`: paid equipment orders for a verified account.
  - `POST /v1/scale/admin/businesses/:id/review` (`admin:verification:manage`): verify or suspend an account.
- **Memberships:**
  - `GET /v1/scale/plans`: public list of plans.
  - `PUT /v1/scale/admin/plans` and `POST /v1/scale/admin/memberships` (`admin:finance:manage`): create plans and grant memberships. Grants are idempotent on `requestKey`.
  - `GET /v1/scale/memberships` and `POST .../memberships/:id/cancel`: users read and cancel their own.
- **Analytics:** `GET /v1/scale/admin/analytics` (`admin:operations:manage`) returns last calendar month's counts of bookings, equipment orders and published reviews. Any count under 10 is returned as `null`.
- Not built yet:
  - self-service paid memberships (plans have no price)
  - insurance and HMO
  - personalised recommendations
  - broader analytics

## AI (NVIDIA)

Every AI route returns `503` unless all of the following are true:

- `AI_PROVIDER=nvidia`, `NVIDIA_API_KEY` and `NVIDIA_MODEL` are set.
- `AI_REAL_DATA_ENABLED=true`.
- The latest admin policy is enabled and names the same model.
- The user has opted in to the policy's consent version and holds current data-processing consent. Without that opt-in the routes return `403`.

Each user may make 20 requests an hour. Calls are audited without their content, and no prompt or answer is stored.

- `POST /v1/ai/admin/policies` (`admin:operations:manage`): `{enabled,model,consentVersion,emergencyInstructions,evidenceReference}`.
- `GET /v1/ai/status` (signed-in user): `{available, consentVersion, consented}`. The patient app uses it to choose between live AI, an opt-in prompt and its labelled example answers. `consentVersion` is `null` while the AI is unavailable.
- `PUT /v1/ai/consent`: `{version,active}`. Opts the caller in or out.
- `POST /v1/ai/search`: `{question}`. Returns up to five bookable services, chosen by the model from Health Aid's own catalogue.
- `POST /v1/ai/guidance`: `{question,emergency}`. Returns up to three specialties, marked `notDiagnosis: true`, along with the emergency instructions.
- `POST /v1/ai/support`: `{question}`. Picks one published help article. When none fits it returns `requiresHumanSupport: true`. It never writes an answer of its own.
- `POST /v1/ai/consultations/:id/summary` (treating provider with MFA): returns a draft summary of the intake answers, marked `requiresClinicalReview: true`. The draft is not saved.
- `POST /v1/ai/admin/evaluate` takes `{fixture}` and runs only fixed synthetic examples. `GET /v1/ai/admin/metrics` returns operational metrics without content.

**Safeguards that run before the model:**

1. **Emergency check.** The server checks every question for red-flag symptoms itself. These include trouble breathing, chest pain, stroke signs, collapse, seizures, severe bleeding, overdose or poisoning, severe allergic reactions, pregnancy or infant danger signs, and suicide or self-harm. The client's `emergency` flag is still honoured.

   On a match the model is not called. The response is `{aiAssisted:false, route:"emergency", instructions}`, plus `specialties: []` from guidance, `items: []` from search, or `article: null, requiresHumanSupport: true` from support. Frontends must check `route` before reading other fields.

   The patterns are in `apps/api/src/modules/ai/ai-safety.ts`. They are a conservative starting set, English only, and must be reviewed by a clinician before launch.
2. **Minimisation.** Before a question is sent, the server replaces email addresses, phone and other long numbers, dates and links with placeholders, and cuts the question to 500 characters. Only the minimised question goes to NVIDIA, together with catalogue names, IDs, specialty names and city (no descriptions), or specialty names and scopes.
3. **Whole catalogue, bounded shortlist.** Search reads every bookable clinical service (up to 2,000), and guidance reads every enabled specialty.

   The model sees at most 40 services. Services that share words with the question come first; when nothing matches, one service per specialty is sent so every kind of care is represented. Support works the same way, over every published article, with at most 20 sent.
4. **Output checks.** The model's answer must be strict JSON that names only the IDs it was given. Consent and policy are checked again before results are returned, and results are re-read from the live catalogue.

Still open:

- choosing the exact NVIDIA model and hosting
- the processing terms
- clinical sign-off of the red-flag list and the guidance behaviour
- languages other than English for red-flag detection

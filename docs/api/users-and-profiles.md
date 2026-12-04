# Users and profiles

Apply migration `0004_profiles.sql` after migrations 0001–0003. All routes use the signed-in patient's bearer token, derive ownership from the session and return `Cache-Control: no-store`. Administrative roles have no profile access through these endpoints. No email/login identity, user ID, role, phone-verification flag or privacy-request status can be set by a client.

| Method | Route (under `/v1`) | Behavior |
| --- | --- | --- |
| GET | `/users/me` | Own identity and profile, including revision `version` |
| POST | `/users/me/onboarding` | Existing first-time profile and explicit versioned consent capture |
| PATCH | `/users/me` | Partial profile edit with required current `version`; returns new version |
| GET | `/users/me/consents?offset=0` | Own consent history, 50 per page |
| POST | `/users/me/consents/data-processing` | Accept current configured data-processing consent |
| DELETE | `/users/me/consents/:id` | Revoke an owned consent; repeat calls are safe |
| GET | `/users/me/privacy-requests?offset=0` | Own request history, 50 per page |
| POST | `/users/me/privacy-requests` | Submit `{ "type": "export" }` or `{ "type": "deletion" }` |
| DELETE | `/users/me/privacy-requests/:id` | Cancel an owned pending request; repeat cancellation is safe |

## Profile changes

Example PATCH body:

```json
{
  "version": 1,
  "firstName": "Ada",
  "city": "Lagos",
  "allergies": ["Penicillin"],
  "chronicConditions": ["Asthma"]
}
```

Names and international-format contact phone are required profile values and cannot be cleared. Optional birth date, gender, city and emergency contact fields accept `null` to clear. Omitted fields stay unchanged. Date of birth must be a valid date no later than today. Allergy/condition lists contain at most 50 entries of 1–200 characters; `[]` clears a list. These are patient-reported details, not verified diagnoses; an empty list does not mean clinically confirmed absence. Health details are optional and can be added after onboarding.

Edits require an active, unexpired data-processing consent matching `DATA_PROCESSING_CONSENT_VERSION`. A transaction locks the profile and checks consent before writing. Consent changes use the same lock. A stale revision returns 409 without changing the profile; reload and let the user reconcile their edits. Missing onboarding returns 404; an empty patch or invalid fields returns 400. Changing contact phone clears its verification; it does not change the login identity. Reads and changes are audited transactionally without names, phone numbers or health content in audit metadata.

## Consent lifecycle

Grant body: `{ "consentVersion": "<approved configured version>", "accepted": true }`. Display the approved consent text before submitting. The server accepts only the configured version; it does not author or approve legal text. A grant revokes preceding active data-processing consents and records a new event. History is retained. A withdrawn consent immediately fails subsequent care-access checks and profile edits; own reads, renewal and privacy requests remain available. `onboardingRequired` indicates profile absence, not current consent validity; use `/authorization/me/care-access` for that gate.

Other users' consent/request IDs return 404. Consent history includes existing telehealth and data-sharing events, but granting those consents awaits their scoped clinical workflows. Family/dependant access is outside this phase.

## Privacy requests

Submission persists a **pending request**, not a finished export or account deletion. Repeating a type while pending returns the existing request. Cancelling allows a new request. Requests do not close the account, revoke sessions or delete records. Audit metadata tracks these actions against the owning user.

Export generation/download, identity re-verification for fulfillment, retention review, deletion execution and notifications remain to be implemented. No worker or admin completion endpoint is exposed. Fulfillment must honor approved retention requirements and the same sensitive-record restrictions as direct reads. Never present a pending request as fulfilled.

Validation uses synthetic local HTTP and embedded PostgreSQL tests. Live Neon migration and vendor configuration were not exercised.

# Email-first patient authentication

Implemented flow: **email → emailed OTP → authenticated session → profile completion**. Existing patients use the same OTP flow and skip onboarding when their profile already exists. These routes are patient-only; staff require a separate MFA-capable flow and cannot enter through this one.

## Routes

All paths below use `/v1`. Authentication responses and profile reads use `Cache-Control: no-store`.

| Method / path | Input | Result |
| --- | --- | --- |
| `POST /auth/email/request-otp` | `{ "email": "patient@example.com" }` | 202 with generic acknowledgement; email is trimmed/lowercased |
| `POST /auth/email/verify-otp` | `{ "email": "patient@example.com", "code": "123456" }` | Access token, expiry and user ID; HttpOnly refresh cookie |
| `GET /users/me` | Bearer access token | Current email, own profile and `onboardingRequired` |
| `POST /users/me/onboarding` | Bearer token and profile below | Completes onboarding and records consent atomically; repeat submission returns 409 |
| `POST /auth/refresh` | Refresh cookie, empty JSON body | Rotated access token and refresh cookie |
| `POST /auth/logout` | Bearer token, empty JSON body | Revokes current session and clears cookie |

For all `/auth` POST routes, send an `Origin` matching `CORS_ORIGINS`. Browser requests must include credentials to receive/send the refresh cookie. Use the access token in memory and send `Authorization: Bearer <token>` for protected calls. Never place tokens in URLs. Cookie delivery uses HttpOnly, SameSite=Strict, `/v1/auth` scope and Secure in production. Deploy frontend/API on the same site for this cookie strategy; cross-site hosting requires a separate reviewed configuration.

After OTP verification, call `/users/me`. If `onboardingRequired` is true, collect:

```json
{
  "firstName": "Ada",
  "lastName": "Okafor",
  "phoneNumber": "+2348012345678",
  "dateOfBirth": "1990-02-10",
  "gender": "female",
  "city": "Lagos",
  "emergencyContactName": "Example Contact",
  "emergencyContactPhone": "+2348098765432",
  "consentVersion": "the-approved-version-displayed-to-the-patient",
  "dataProcessingConsent": true
}
```

First name, last name, international-format phone and explicit current-version consent are required. Date of birth, gender, city and emergency contact are optional. Future or invalid birth dates are rejected. Supported gender values are `female`, `male`, `other`, `prefer_not_to_say`. Unknown fields, including client-supplied user IDs and roles, are rejected.

The phone is **unverified contact information**, not a login/recovery identifier or a unique identity claim. No SMS verification is performed. Profile updates, email changes, allergies/chronic-condition intake, family profiles and staff MFA remain separate work. Country defaults to NG for this Nigeria launch.

## Configuration and deployment

1. Apply migrations with `corepack pnpm db:migrate` using the Neon direct URL. No remote migration has been performed in this change.
2. Set `AUTH_OTP_SECRET` to a cryptographically random secret of at least 32 characters. It HMACs OTPs and rate-limit keys; changing it invalidates outstanding codes.
3. Email delivery defaults to disabled. The Gmail adapter (`EMAIL_PROVIDER=gmail`) sends through `smtp.gmail.com:465` over TLS with `GMAIL_USER` and a 16-character Google app password in `GMAIL_APP_PASSWORD`; `EMAIL_FROM` defaults to `Health Aid <GMAIL_USER>` (Gmail rewrites any other From address unless it is a verified alias of the account). SMTP has no idempotency header, so a retried send can deliver twice; the Message-ID is derived from the idempotency key so mail clients can collapse duplicates. Gmail's daily sending caps (about 500 messages for a personal account, 2,000 for Google Workspace) bound sign-ins and notifications. The optional Resend adapter requires `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` and a verified `EMAIL_FROM`. This implements an adapter option, not a vendor contract approval. The send API and idempotency header follow [Resend's official API specification](https://github.com/resend/resend-openapi/blob/main/resend.yaml).
4. Set `DATA_PROCESSING_CONSENT_VERSION` to the approved text version shown in the frontend. No legal consent wording/version is invented by the backend. Profile completion fails closed if it is unset or the submitted version differs.
5. Configure exact allowed origins and trusted reverse-proxy IPs. By default forwarded IP headers are ignored. Only explicitly trusted proxies may affect rate-limit client IPs; never trust arbitrary forwarding headers. Configure the ingress to overwrite/sanitize forwarding headers and block direct bypass.
6. Schedule `corepack pnpm --filter @health-aid/api auth:cleanup` at least hourly to remove expired challenges/rate buckets and expired/revoked sessions. Schedule wiring is deployment work, not an already-running job.

## Controls

- Six-digit cryptographically generated OTP; 10-minute expiry; five attempts per challenge.
- 60-second resend cooldown; new issued code replaces the old challenge. A cooldown response is generic and sends no duplicate email.
- Request limits: five requests/email/hour and 20/IP/hour; verification and refresh each limited to 60/IP/15 minutes. These are initial engineering defaults, not clinical or business policy. Adjust for measured traffic without removing abuse controls.
- Rate limits persist in PostgreSQL across API processes. OTP verification locks the challenge and commits failed attempts; successful use is single-use. Live multi-connection concurrency testing remains a staging check.
- Codes are stored as keyed hashes and compared in constant time. Access and refresh tokens are random 256-bit opaque values stored only as hashes.
- Access tokens expire after 15 minutes. Sessions have a seven-day absolute lifetime. Refresh rotates both tokens; replay of a previously consumed refresh token revokes its session. Clients must serialize refresh calls.
- Logout revokes the current session. Suspended/closed users and users with staff roles are denied, including when roles/status change after login.
- Default-deny remains for endpoints without an explicit public or patient-session annotation. A patient session does not authorize cross-patient or staff access. Future clinical endpoints must also enforce onboarding, consent and resource-level authorization.
- Profile reads/writes and recorded consent writes produce metadata-only audits. Profile data is never put into application/error logs.
- No console OTP delivery, test-code override or public debug endpoint exists. Delivery failures invalidate the challenge and return a generic service error.

## Verification limits

Automated tests use synthetic mail capture and embedded PostgreSQL. They cover the HTTP flow, normalization, input/consent validation, attempt/expiry/rate controls, profile isolation, session rotation/replay/logout and blocked staff/suspended accounts. No real email was sent and no live Neon account was accessed. Provider delivery, browser cookie behavior on deployed domains and real database concurrency need staging validation.

## Authorization integration

Apply migration 0003 as well as the email-auth migration. Patient identity now includes live database roles for backend enforcement; profile/onboarding/logout require explicit permissions. See [authorization](authorization.md) for the access summary and current-consent gate. Staff remain blocked in this OTP flow.

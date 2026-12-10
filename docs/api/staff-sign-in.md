# Staff sign-in (portal)

Staff (clinicians, facility admins, vendors, admins) sign in to the portal with **an emailed code, then a passkey**. The passkey step is the MFA evidence the policy service requires for every staff role (see [authorization.md](authorization.md)). Patients keep using the app's email-code flow, which still refuses staff accounts.

## Flow

1. `POST /v1/auth/staff/email/request-otp` `{ email }`. Always `202` with the same message; a code is emailed only to an active staff account. Same limits as patients (20/hour per IP, 5/hour per email, one new code a minute).
2. `POST /v1/auth/staff/email/verify-otp` `{ email, code }` returns `{ ticket, passkeyRegistered, expiresIn }`. The ticket is not a session: it allows one passkey step within 10 minutes and 5 tries. Only its SHA-256 hash is stored.
3. First sign-in (`passkeyRegistered: false`): `POST …/passkeys/register/options` `{ ticket, setupCode }`, then `POST …/passkeys/register/verify` `{ ticket, response }`. The one-time **setup code** is issued by an operator (below), so someone with access to the mailbox alone can't enrol a passkey. User verification (biometric or device PIN) is required.
4. Later sign-ins: `POST …/passkeys/authenticate/options` `{ ticket }`, then `POST …/passkeys/authenticate/verify` `{ ticket, response }`.
5. Steps 3 and 4 return `{ accessToken, expiresIn, userId }` and set the HttpOnly, SameSite=Strict `health_aid_staff_refresh` cookie (path `/v1/auth/staff`). Staff sessions last 12 hours; access tokens 15 minutes. `POST /v1/auth/staff/refresh` rotates (replay revokes the session), `POST /v1/auth/staff/logout` ends it, `GET /v1/auth/staff/me` returns `{ userId, email, roles }`.

All staff auth endpoints require an `Origin` listed in `WEBAUTHN_ORIGINS`. Sessions record `kind='staff'` and `mfa_verified_at`; the API accepts a staff session only while the account still holds a staff role, and never accepts a patient session for a staff account.

## Configuration

- `WEBAUTHN_RP_ID`: the domain passkeys belong to, e.g. `example.com`. The portal must be on it or a subdomain (`portal.example.com`). Changing it later invalidates every registered passkey.
- `WEBAUTHN_ORIGINS`: the portal origin(s), e.g. `https://portal.example.com`. Each must also be in `CORS_ORIGINS` and use HTTPS in production.
- `AUTH_OTP_SECRET` and email delivery as for patients. Staff sign-in returns 503 until these are set.
- Apply migration `0014_staff_passkeys.sql`.

## Issuing setup codes

There is no self-service enrolment. An administrator issues codes in the portal under **Admin → Staff access** (`POST /v1/admin/operations/staff/:id/setup-code` with `{ replace, evidenceReference }`, `admin:users:manage`). The response carries the code once; only the HMAC is stored, with `created_by = admin:<actor id>` and an `admin_actions` row. Admins can't issue a code for themselves or for another administrator; those, and the very first administrator, use the server script. With database access, run:

```
pnpm --filter @health-aid/api staff:setup-code -- clinician@example.com
pnpm --filter @health-aid/api staff:setup-code -- clinician@example.com --replace   # lost or replaced device
```

The code is printed once, valid for 72 hours and 5 tries, and stored only as an HMAC. Give it to the person in person or by phone, never by email. `--replace` also removes their existing passkeys and signs them out everywhere. The script only works for existing staff accounts: creating staff accounts and roles is still an operator task (no public role-assignment endpoint exists).

`scripts/auth-cleanup.mjs` also deletes expired tickets and setup codes.

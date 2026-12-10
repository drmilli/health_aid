# Authorization

Implemented 2026-12-04. Roles and session state are read from the database on each authenticated request. Client headers, bodies, query parameters and access-summary responses cannot grant roles or permissions.

## Available endpoints

| Endpoint | Access requirement | Result |
| --- | --- | --- |
| `GET /v1/authorization/me` | Valid session and `access:read:self` | Own user ID, current roles and role-level permissions |
| `GET /v1/authorization/me/care-access` | `clinical:read:own`, completed onboarding and current unrevoked/unexpired data-processing consent | `{ "allowed": true }`, otherwise 403 |
| `GET /v1/authorization/organizations/:organizationId/access` | `organization:read`, an active membership and matching organization-scoped role | Scoped access confirmation, otherwise 403 |

These responses support navigation and capability display. They never replace authorization at the actual business endpoint. The care-access result does not authorize access to a specific clinical record or establish treatment consent.

Apply migration `0003_authorization.sql` through `corepack pnpm db:migrate` before running this version against Neon. It adds organization-scoped membership roles and a staff MFA timestamp field. Existing memberships receive no automatic scoped permissions. No remote migration has been performed.

## Permission model

| Role | Role-level permissions |
| --- | --- |
| Patient | Own access summary, profile, onboarding, logout and own clinical read |
| Caregiver | Own access summary, profile, onboarding and logout; dependant access is not yet implemented |
| Provider | Own access summary/logout, organization read, treating-provider clinical read/write subject to resource checks |
| Facility admin | Own access summary/logout; organization read/manage, services and bookings within assigned organization scope |
| Vendor | Own access summary/logout; organization read and inventory management within assigned organization scope |
| Admin | Own access summary/logout; verification, user administration and disputes; no wildcard clinical or organization access |

All staff-role identities require server-established MFA in the policy service. Patient email OTP still refuses staff identities and does not set MFA evidence. Staff sign in through the portal with an emailed code plus a passkey, which records MFA evidence on the session (see [staff-sign-in.md](staff-sign-in.md)). The schema and service-level tests prepare those rules; they do not create a staff login bypass.

There is no public role-assignment or organization-membership mutation endpoint. Provisioning/admin workflows require their own authorization, audit and MFA implementation. Never populate roles from registration/profile input.

## Protecting endpoints

```ts
@Authorize({ permissions: ['profile:read:self'] })
@Get('me')
```

`@Authorize` supports:

- `permissions`: all listed permissions are required; empty policies deny access.
- `roles`: optional list of allowed roles (any one matches).
- `ownerParam`: route parameter must equal the authenticated user ID. Useful for user-owned routes; this is not a substitute for loading an arbitrary resource's real owner.
- `organizationParam`: validated UUID route parameter with live active membership and matching scoped roles. Organization permissions require this scope; a global role alone never suffices.
- `requireOnboarding`: requires a profile and valid data-processing consent matching the configured current version.

Class and method policies are cumulative. A method cannot weaken a class policy. Combining public metadata with inherited protection fails closed. Unannotated endpoints remain denied. `@PatientSession` remains available for patient-only routes and is compatible with additional permission checks.

For organization resources, the domain query must also constrain the resource's stored organization ID to the authorized organization. Changing a route organization ID must never allow access to a resource loaded independently from another tenant. This resource binding remains a requirement for future business endpoints.

Self-service profile routes remain accessible after consent revocation so the user can manage their account; clinical gates deny access. Consent renewal/revocation endpoints are separate outstanding features.

## Clinical resource policy

`AuthorizationService.assertPatientResource` accepts a **server-loaded** resource descriptor and optional **server-loaded** treating-access evidence. There is no HTTP endpoint accepting these objects from clients.

- Own-patient reads are allowed; patient identity alone never permits writing clinician-authored records.
- Cross-patient read/write requires a provider permission, MFA, verified provider status, unexpired licence, active treatment relationship and active consent.
- Evidence must match actor, patient, resource ID, resource kind and requested action exactly.
- Missing, revoked or expired evidence fails closed.
- These restrictions apply to records, attachments, exports, chat, summaries and notifications. Sensitive content has no caregiver, admin, membership, emergency or arbitrary-share-link override.
- General caregiver/dependant and broader sharing workflows remain unimplemented and denied until their own approved scoped policy is built.

The policy function is implemented and tested. Clinical repositories, provider licence/relationship lookups, scoped consent evidence loaders, resource endpoints and health-data audit integration are still required. It must be invoked at the point of use, not just when a URL is issued. Reads/writes must be audited without clinical content; sensitive downloads need revocable delivery, and queued/live operations must recheck access. Permission checks and mutations need consistent transaction boundaries when those endpoints are implemented.

## Tests

Tests cover the role/MFA matrix, unknown roles, lack of admin wildcard, organization scope and live membership revocation, missing/wrong/revoked/expired consent, ownership, all clinical resource kinds, inherited policy conflicts, forged role headers, role removal during a session and the real patient onboarding/consent gate.

Organization/provider allow paths are exercised at the service/database level using synthetic MFA evidence, not by weakening patient authentication. HTTP tests cover patient endpoints and denial of organization access. No live Neon or staff MFA integration has been claimed.

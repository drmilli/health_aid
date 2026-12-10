# Provider and partner management

The `directory` module owns provider profiles, partner/facility profiles and verification reviews. Migration `0005_directory.sql` follows 0004. Nigeria (`NG`) is the supported jurisdiction. Partners include hospitals, clinics, laboratories, imaging facilities, pharmacies, equipment vendors and logistics companies; storing a category does not enable its booking, dispensing or commerce workflow.

## Staff access prerequisite

These are protected staff APIs. Existing email OTP only issues patient sessions and rejects staff identities. Staff MFA enrollment/session issuance and controlled global-role provisioning remain outstanding; there is no development bypass or client role assignment. Tests inject synthetic identities at the authentication boundary and exercise the real MFA/permission guards and database. Until the staff flow is implemented, real staff cannot use management endpoints through OTP.

Admin registration requires an already-active provider identity with the provider role. Partners are created as organizations with a draft profile. Creating either profile grants no role, membership, verification badge or clinical access. Providers support employed and independent arrangements. Organization membership links staff/providers to a partner, but does not establish a patient treatment relationship.

## Routes

All paths below are under `/v1/directory`; responses use `Cache-Control: no-store`.

| Method | Path | Access / result |
| --- | --- | --- |
| GET | `/providers`, `/partners` | Public, verified and unexpired listings; `offset`, page size 50 |
| GET | `/providers/:id`, `/partners/:id` | Public verified detail; otherwise 404 |
| GET / POST | `/admin/providers`, `/admin/partners` | Admin queue (pending first; includes name, specialty or category, licence and verification expiry) / create draft |
| GET / PUT | `/admin/providers/:id`, `/admin/partners/:id` | Admin private detail / full profile replacement |
| POST | `/admin/providers/:id/submit`, `/admin/partners/:id/submit` | Admin submit for review |
| POST | `/admin/providers/:id/review`, `/admin/partners/:id/review` | Admin verification/rejection/suspension |
| GET / PUT | `/provider/me/profile` | Provider's own private profile / full replacement |
| POST | `/provider/me/submit` | Provider submits their own draft |
| GET / PUT | `/organizations/:organizationId/profile` | Active scoped facility administrator reads/edits partner profile |
| POST | `/organizations/:organizationId/submit` | Scoped facility administrator submits partner |
| GET | `/admin/organizations/:organizationId/members` | Admin reads members; `offset`, page size 100 |
| PUT / DELETE | `/admin/organizations/:organizationId/members/:userId` | Admin sets one scoped role / revokes membership |

Updates and submission require the current integer `version`; updates include all editable fields. Every state change increments the version; stale versions return 409. Unknown fields are rejected. Profile IDs, ownership, status, verification expiry and global roles cannot be altered through profile payloads. Private detail responses currently use database-style field names; input and public fields use camelCase. Shared types describe both.

Provider creation includes `userId`, `displayName`, `biography`, `specialty`, `languages`, `employmentType`, `licenceNumber`, `licensingBody`, `jurisdiction: "NG"` and future `licenceExpiresOn` (`YYYY-MM-DD`). Partner creation includes `name`, `category`, `description`, `address`, `city`, `state`, `countryCode: "NG"`, `contactEmail`, international `contactPhone` and `registrationNumber`. See generated OpenAPI for validation.

## Verification lifecycle

Draft/rejected profiles may be submitted as pending. Verified profiles can also resubmit for renewal, which removes public visibility while pending. Approval requires pending status, the expected version, `evidenceChecked: true`, an internal `evidenceReference` and future ISO `verificationExpiresAt`. Provider verification cannot extend past the start of the licence-expiry date. An administrator must independently check the evidence; these fields do not automate licence validation. References should identify an approved internal review case, never contain clinical content, credentials or public document URLs.

Example review body:

```json
{
  "version": 2,
  "decision": "verified",
  "evidenceChecked": true,
  "evidenceReference": "verification-case-123",
  "verificationExpiresAt": "2027-06-01T00:00:00Z"
}
```

Review decisions are `verified`, `rejected` or `suspended`. Rejection returns a pending profile for correction; rejection of a suspended profile allows correction and resubmission. Suspension prevents resubmission and remains in force even after profile edits. Any edit otherwise returns the profile to draft and clears verification. Reviews and successful reads/writes are audited transactionally. Review history retains the reviewer, evidence reference and reviewed revision; general audit metadata contains no profile or evidence contents.

A provider cannot review their own profile even if also an admin. An active member cannot review their own partner organization. Public projections omit user IDs, licence/registration identifiers, contacts and review references. Expiry and suspension hide listings at query time without relying on a scheduled worker; suspended/closed provider accounts and removed provider roles also hide their listings. No hard-delete route is exposed.

## Memberships

PUT body is `{ "role": "facility_admin" }`, `provider` or `vendor`. This sets a single scoped role, replacing previous scoped roles for that member. The target must already have that global role and an active account. Only administrators can change memberships; organization administrators cannot elevate staff. Revocation deletes scoped roles and takes effect on subsequent guarded requests. Cross-organization reads/edits are denied. Member listing supports `offset` pagination with 100 members per page.

## Remaining integrations

- Staff sign-in/MFA and controlled role provisioning/invitation acceptance.
- Private credential upload, malware scanning and evidence retrieval; no document upload or licence-registry integration is exposed here.
- Approved verification criteria per partner category and exact specialty catalogue.
- Facility services, prices, opening hours, geolocation, scheduling, affiliations on public listings and richer directory search.
- Licence-expiry notifications and clinical evidence loaders. Directory verification alone never grants access to patient records.

The migration and HTTP workflow were validated using synthetic embedded PostgreSQL data. Apply the migration to a development Neon branch before enabling these routes; no remote migration or vendor call was performed.

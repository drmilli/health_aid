# Security foundation

These dependency-free TypeScript policies are tested building blocks, not integrated endpoint protection. Run `corepack pnpm --filter @health-aid/api test:security` from the repository root using Node 24. Tests now import compiled backend code; lint and strict TypeScript checks are available. Policies are not yet wired to patient endpoints.

## Sensitive content

`canAccessSensitiveContent` applies the approved patient/consented-treating-provider rule to records, attachments, exports, chat, summaries and notifications. All sensitive classifications must use this policy; do not downgrade classification in derived data.

Callers must derive identity, patient ownership, verified provider status, relationship and consent from trusted server-side sources on every access. Consent must belong to the same actor/patient/resource scope and action; this helper does not load or verify those database bindings. Never accept these booleans or patient identifiers as authorization evidence from a request body. Failed loads deny access. No caregiver, admin, share-link or emergency override is provided.

Integration still required:

- Filter list/search results before returning content and authorize each item in exports or mixed bundles.
- Authorize file issuance and download. Direct bearer storage links can outlive revoked consent: use an authenticated download proxy or an equivalent revocable delivery design for sensitive files.
- Recheck consent for live chat/session events, background summaries, queued exports and notifications.
- Use generic external notification text; authenticated content views still require the policy.
- Audit permitted and denied access using metadata only. Provide transactional consistency for permission checks and reads where required.

## AI metrics

`AiMetrics` is a bounded in-memory prototype with an exact field allowlist. Extra fields, getters, unconfigured model IDs, arbitrary outcomes and invalid numeric fields are rejected. No raw payload sink is exposed. Metric reads require the server-derived `ai_metrics_reviewer` permission; ordinary admin status does not imply access.

For deployment, keep collection disabled (`retentionMs: 0`) until the operational retention policy is approved. Positive TTLs in tests are synthetic fixtures, not approved retention durations. The prototype prunes on reads/writes and returns no expired entries; it is not a persistent TTL backend or a timed physical-erasure mechanism. Durable collection must not be enabled until storage TTL/deletion, authenticated review access and deletion verification are integrated.

Model IDs must be static server configuration. Do not encode patient IDs, prompts or clinical labels into otherwise allowed numeric/string fields. Vendor retention, reverse-proxy logging, APM capture and error reporting need independent review; this helper cannot control them.

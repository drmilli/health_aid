# Backend foundation — 2026-12-03

The owner requested backend work now, overriding the frontend-before-backend milestone sequence. They selected **Neon PostgreSQL** and **Cloudinary storage**. Existing privacy, consent and audit requirements remain in force.

Implementation choices: NestJS 11, TypeScript 5.9, Node 24, pnpm 10; `pg` with parameterized SQL and checked-in SQL migrations. Exact dependency versions are pinned in the API manifest and workspace lockfile. Framework upgrades are separate work.

Neon has pooled and direct endpoints. Use the pooled endpoint for runtime traffic and direct access for schema migrations; see [Neon's official connection guidance](https://github.com/neondatabase/website/blob/main/content/docs/connect/connection-pooling.md). The application requires verified TLS for remote connections.

Cloudinary replaces the proposed S3 provider through the storage adapter; it is not treated as an S3-compatible service. Cloudinary distinguishes public, private and authenticated assets; [its upload documentation](https://cloudinary.com/documentation/upload_parameters) explains that authenticated delivery restricts originals and derivatives. Our adapter requests authenticated raw assets and exposes no public URLs. Scanning, revocable access and verification of contractual/encryption requirements remain prerequisites for clinical uploads.

Completed foundation: bootstrap, strict config validation, default-deny route guard, safe errors, CORS/security headers, health/connectivity checks, development OpenAPI, database lifecycle, migration runner and identity migration, internal storage adapter, lint/type/build/test commands.

Not completed: live cloud configuration, real provider verification, auth/OTP/MFA, clinical domain endpoints, full schema, Redis jobs, audit enforcement, upload scanning, deployment or staging sign-off. No cloud resources were created and no remote migrations/uploads were executed.

# Health Aid

Web-only project skeleton based on [ENGINEERING.md](ENGINEERING.md). See [task.md](task.md) for the full delivery checklist.

## Workspace

- `apps/api`: NestJS modular backend; domain modules, adapters, queues and database migrations.
- `apps/web`: Next.js patient web application.
- `apps/portal`: Next.js partner, provider and admin interfaces.
- `packages/ui`: shared React design system.
- `packages/types`: shared API types and generated client.
- `packages/validation`: shared validation schemas.
- `packages/config`: shared TypeScript, lint and formatting configuration.
- `infra`: local containers, CI helpers and operational scripts.
- `docs`: API contracts, architecture decisions and runbooks.

## Implementation status

The backend foundation is runnable. See [API setup and commands](apps/api/README.md). Neon PostgreSQL and Cloudinary are the selected providers; credentials belong in a local `.env` or deployed secret manager. Patient web (`localhost:3000`) and portal (`localhost:3001`) are bootable Next.js 16 apps with layouts, route placeholders, shared UI tokens/components, a typed API client and zod schemas; feature screens are not built yet. Run `pnpm dev:web`, `pnpm dev:portal` or `pnpm dev` (requires `corepack enable` so `pnpm` is on PATH).

The root `ENGINEERING.md` remains the source of truth. No mobile app is included. Later-phase directories reserve locations and do not indicate implemented features. The owner requested backend-first implementation on 2026-12-03.

## Engineering boundaries

Controllers handle HTTP; services own business rules; repositories remain private to their module. Modules use exported service interfaces. Integrations go through adapters. Both frontends use the shared API client. Enforce permissions and consent in the backend, including organization and patient scope. Store money in integer minor units and timestamps in UTC.

Never put secrets in `NEXT_PUBLIC_*` variables. Copy `.env.example` to a local `.env` only when configuring the runtime; each application will need explicit environment loading and validation.

# Domain modules

Each domain uses `<name>.module.ts`, `<name>.controller.ts`, `<name>.service.ts`, `<name>.repository.ts`, `dto/`, `entities/`, `<name>.service.spec.ts` and `index.ts` when implemented. Export only the public service interface. Do not import another domain's repositories or entities.

Directories reserve the full product scope. Build Phase 1 first; pharmacy, diagnostics and commerce are Phase 2. AI scope requires explicit prioritization in task.md.

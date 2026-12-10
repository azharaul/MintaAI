---
id: adr-001
title: ADR-001 Modular Monolith and Lean pnpm Monorepo
status: accepted
date: 2026-12-10
phase: phase-0
tags:
  - adr
  - architecture
  - monorepo
---

# ADR-001: Modular Monolith and Lean pnpm Monorepo

## Status

Accepted (2026-12-10)

## Context

MintaAI is a local-first, single-user engineering control plane built with TypeScript across its web UI, domain services, SQLite persistence, and later MCP server, CLI, and Obsidian integration. The `MASTER_PROMPT.md` conceptual structure lists nine packages under `packages/`, but explicitly warns against creating empty placeholder packages before they are needed.

Building distributed microservices or scaffolding all nine packages upfront would introduce unnecessary IPC overhead, broken stubs, and maintenance drag during Phase 1.

## Decision

1. **Adopt a Modular Monolith architecture:** Run the Phase 1 web UI (`apps/web`) and domain services (`packages/core`, `packages/database`) inside a single local Node.js/Next.js runtime with strict package-level import boundaries.
2. **Start with a lean 4-package `pnpm` workspace in Phase 1:**
   - `apps/web` — Next.js App Router UI, Tailwind CSS, shadcn/ui, Catppuccin Mocha theme, and local server endpoints.
   - `packages/shared` — Zod schemas, domain types, typed errors, and UTC timestamp utilities (zero internal dependencies).
   - `packages/database` — Drizzle ORM schema, SQLite adapter, and versioned migrations (depends on `packages/shared`).
   - `packages/core` — Domain services for Projects, Repositories, Settings, and Activity Logs (depends on `packages/database`, `packages/shared`).
3. **Forbid empty placeholder packages:** Future packages (`packages/ai`, `packages/knowledge`, `packages/mcp`, `packages/integrations`, `packages/cli`, `packages/workflow`) are added only when their corresponding roadmap phase begins.
4. **Enforce unidirectional dependencies:** `apps/web` -> `packages/core` -> `packages/database` -> `packages/shared`. UI code must never query SQLite directly.

## Consequences

### Positive
- Fast local startup, zero network/IPC serialization overhead, and trivial local debugging.
- Shared TypeScript types and Zod validators across UI, server routes, and future MCP/CLI entrypoints.
- Clean repository with zero dead code or empty stub packages.

### Negative / Trade-offs
- Requires discipline (enforced via workspace `package.json` dependencies and code review) to keep domain logic out of Next.js routes and React components.
- Later standalone processes (such as the Phase 5 stdio MCP server and CLI) must consume `packages/core` without importing Next.js-specific runtime modules.

## Alternatives Considered

- **Microservices / separate local daemons from Phase 1:** Rejected as over-engineered for a personal local-first tool; adds process management and port complexity with no MVP benefit.
- **Single flat Next.js app (no workspace packages):** Rejected because Phase 5 requires standalone `packages/mcp` and `packages/cli` entrypoints that share core domain logic and database access without coupling to Next.js.
- **Scaffolding all 9 packages in Phase 1:** Rejected because empty packages violate the Master Prompt's simplicity rule and create unused build/lint targets.

## Related Documents

- [[ARCHITECTURE]]
- [[ADR-002-data-ownership]]
- [[ADR-003-sqlite-and-toolchain]]

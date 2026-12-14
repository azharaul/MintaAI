---
id: arch-system-overview
title: MintaAI System Architecture
status: accepted
phase: v1.0.1
updated: 2026-12-14
tags:
  - architecture
  - modular-monolith
  - mintaai
---

# MintaAI System Architecture

## 1. System Positioning

MintaAI is a local-first, personal-first AI engineering control plane designed around a strict separation of responsibilities:

- **MintaAI (Control Plane):** Manages projects, specifications, tasks, workflows, verification evidence, and context assembly.
- **Obsidian Vault (Knowledge Layer):** Stores human-owned Markdown documentation, approved requirements, ADRs, and durable project knowledge.
- **Coding Agents (Execution Layer):** External agents (Zed Agent primary; Codex, Claude Code, Gemini CLI, OpenCode optional) execute code changes via MCP, skills, and CLI integrations.

MintaAI does **not** implement a proprietary coding-agent runtime during the MVP. Extension interfaces are preserved for future orchestration phases.

## 2. Architectural Style: Modular Monolith

MintaAI uses a **Modular Monolith** built in a single TypeScript `pnpm` workspace (see [[ADR-001-modular-monolith]]). All runtime modules share one local Node.js/Next.js 16.5.1 process, with strict package-level boundaries so modules evolve cleanly without distributed-system overhead.

```mermaid
flowchart TD
    User["Developer / User"] --> Web["Presentation Layer (apps/web) - Next.js 16.5.1, React 19, Tailwind v4, Catppuccin Mocha"]
    Web --> Core["Core Engine (packages/core) - 12 Domain Services, AI Client, Safe Git Adapter"]
    Core --> DB["Persistence (packages/database) - Drizzle ORM + Local SQLite (WAL & FTS5)"]
    Core --> Vault["Knowledge Layer (Obsidian Vault) - Markdown + YAML Frontmatter"]
    Core --> Shared["Shared Contracts (packages/shared) - Zod Schemas, Types, Path Security, Errors, UTC Utils"]
    DB --> Shared
    Web --> Shared
    Integration["Integration Layer - 24-Tool MCP Server (/api/mcp), 6 Agent Skills, 22-Command CLI, AGENTS.md"] --> Core
    Agents["External Coding Agents - Zed Primary, Claude Code, Codex, Gemini CLI, OpenCode"] --> Integration
```

## 3. Layer Boundaries & Dependency Rules

Dependencies flow strictly downward. Circular workspace dependencies are prohibited.

| Layer / Package     | Responsibility                                                                                       | Allowed Workspace Dependencies         | Forbidden Responsibilities                                                     |
| :------------------ | :--------------------------------------------------------------------------------------------------- | :------------------------------------- | :----------------------------------------------------------------------------- |
| `apps/web`          | Next.js App Router UI, Route Handlers / Server Actions, Catppuccin Mocha design system, client state | `packages/core`, `packages/shared`     | Direct SQL/Drizzle queries, raw filesystem vault mutation, business invariants |
| `packages/core`     | Domain services, transactional use cases, validation orchestration, activity logging                 | `packages/database`, `packages/shared` | React/Next.js UI imports, HTTP request/response formatting                     |
| `packages/database` | Drizzle ORM schema, SQLite connection & pragmas, migrations, low-level repositories                  | `packages/shared`                      | UI logic, AI provider calls, external process orchestration                    |
| `packages/shared`   | Zod schemas, TypeScript domain types, typed error classes, UTC ISO timestamp helpers, constants      | None                                   | Database drivers, Node filesystem I/O, framework bindings                      |

## 4. Implemented Monorepo Structure (`v1.0.1`)

MintaAI intentionally keeps a **lean 4-package monorepo** rather than splitting every domain into separate workspace packages. All domain services live inside `packages/core`, exposed through Next.js Route Handlers (`apps/web`, 71 routes: 61 API + 10 pages), the live 24-tool MCP endpoint (`/api/mcp`), and the zero-dependency headless CLI (`scripts/mintaai-cli.mjs`).

```text
MintaAI/
├── apps/
│   └── web/            # Next.js 16.5.1 App Router UI (10 pages), 61 API routes, loopback CSRF proxy
├── packages/
│   ├── shared/         # Zod schemas, domain types, path/CSV security helpers, errors, ULID/UTC utilities
│   ├── database/       # Drizzle ORM schema (19 tables + knowledge_notes_fts), SQLite WAL client, 11 repositories
│   └── core/           # Domain services: project, provider, specification, planner, chat, knowledge,
│                       # task, agent-runtime (24 MCP tools), workflow, backup, settings, activity, ai-client, git-detector
├── scripts/
│   ├── mintaai-cli.mjs # Zero-dependency 22-command headless local CLI (`npx pnpm cli`)
│   └── smoke-e2e.mjs   # Live HTTP E2E smoke test suite (`npx pnpm smoke`)
├── skills/             # 6 project-local Agent Skills (`skills/mintaai-*/SKILL.md`)
├── docs/               # User guide, product, architecture, ADRs, development, security docs
├── package.json
└── pnpm-workspace.yaml
```

## 5. Core Cross-Cutting Concerns

- **Data Ownership:** Explicit single-source-of-truth rules separate Obsidian Markdown, SQLite operational state (19 normalized tables), Git history, and the derived `knowledge_notes_fts` FTS5 index (see [[ADR-002-data-ownership]]).
- **Local Persistence & Toolchain:** Local SQLite in WAL mode accessed via `@libsql/client` + Drizzle ORM on Node.js `>= 22.0.0` and `pnpm@12.x` workspace tooling (see [[ADR-003-sqlite-and-toolchain]]).
- **Validation & Error Handling:** All external inputs (UI forms, 61 Route Handlers, 24 MCP tool inputs) are validated with Zod schemas from `packages/shared`. Services return typed domain errors (`CoreServiceError`); unexpected errors scrub secrets before emission.
- **Security & Privacy:** Loopback-only binding (`127.0.0.1`) and Host/Origin/Sec-Fetch-Site CSRF proxy (`apps/web/src/proxy.ts`), strict CSP and HTTP security headers, `fs.realpath()` path traversal and OS system subtree guards, Cloud Metadata SSRF filtering, and exclusion of `.obsidian`, `.git`, and `.env` from vault indexing.

## 6. Future Extension Points

Interfaces in `packages/core` are designed so post-MVP capabilities can be added without rewriting Phase 1–6 foundations:

- Pluggable agent runner adapters (automatic execution, failover, git worktree isolation).
- Semantic/vector retrieval alongside FTS5 behind a unified `KnowledgeRetriever` interface.
- Optional desktop packaging or authenticated remote access over the same core service layer.

## Related Documents

- [[DATA-MODEL]]
- [[ADR-001-modular-monolith]]
- [[ADR-002-data-ownership]]
- [[ADR-003-sqlite-and-toolchain]]

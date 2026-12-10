---
id: arch-system-overview
title: MintaAI System Architecture
status: accepted
phase: phase-0
updated: 2026-12-10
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

MintaAI uses a **Modular Monolith** built in a single TypeScript `pnpm` workspace (see [[ADR-001-modular-monolith]]). All runtime modules share one local Node.js/Next.js process in Phase 1, with strict package-level boundaries so modules can evolve cleanly without distributed-system overhead.

```mermaid
flowchart TD
    User["Developer / User"] --> Web["Presentation Layer (apps/web) - Next.js, Tailwind, shadcn/ui, Catppuccin"]
    Web --> Core["Core Engine (packages/core) - Project, Repo, Settings, Activity Services"]
    Core --> DB["Persistence (packages/database) - Drizzle ORM + Local SQLite"]
    Core --> Vault["Knowledge Layer (Obsidian Vault) - Markdown + YAML Frontmatter (Phase 3)"]
    Core --> Shared["Shared Contracts (packages/shared) - Zod Schemas, Types, Errors, UTC Utils"]
    DB --> Shared
    Web --> Shared
    Integration["Integration Layer (Phase 5+) - MCP Server, Skills, CLI, Local API"] --> Core
    Agents["External Coding Agents - Zed Primary, Claude Code, Codex"] --> Integration
```

## 3. Layer Boundaries & Dependency Rules

Dependencies flow strictly downward. Circular workspace dependencies are prohibited.

| Layer / Package     | Responsibility                                                                                       | Allowed Workspace Dependencies         | Forbidden Responsibilities                                                     |
| :------------------ | :--------------------------------------------------------------------------------------------------- | :------------------------------------- | :----------------------------------------------------------------------------- |
| `apps/web`          | Next.js App Router UI, Route Handlers / Server Actions, Catppuccin Mocha design system, client state | `packages/core`, `packages/shared`     | Direct SQL/Drizzle queries, raw filesystem vault mutation, business invariants |
| `packages/core`     | Domain services, transactional use cases, validation orchestration, activity logging                 | `packages/database`, `packages/shared` | React/Next.js UI imports, HTTP request/response formatting                     |
| `packages/database` | Drizzle ORM schema, SQLite connection & pragmas, migrations, low-level repositories                  | `packages/shared`                      | UI logic, AI provider calls, external process orchestration                    |
| `packages/shared`   | Zod schemas, TypeScript domain types, typed error classes, UTC ISO timestamp helpers, constants      | None                                   | Database drivers, Node filesystem I/O, framework bindings                      |

## 4. Lean Monorepo Package Strategy

To avoid premature scaffolding, **no empty packages are created**. Only packages required by the active phase exist in the workspace.

### Phase 1 Active Workspace

```text
MintaAI/
├── apps/
│   └── web/            # Next.js App Router UI & local server endpoints
├── packages/
│   ├── shared/         # Zod schemas, domain types, errors, UTC utilities
│   ├── database/       # Drizzle ORM schema, SQLite adapter, migrations
│   └── core/           # Project, Repository, Settings, Activity services
├── docs/               # Product, architecture, ADR, development, security docs
├── package.json
└── pnpm-workspace.yaml
```

### Planned Packages (Added Per Phase)

| Phase   | Package / Directory     | Purpose                                                                                                                                               |
| :------ | :---------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 2 | `packages/ai`           | Provider-agnostic AI adapters (Vercel AI SDK / OpenAI-compatible), model profiles, structured planning generation, temporary local Markdown workspace |
| Phase 3 | `packages/knowledge`    | Obsidian vault filesystem adapter, YAML frontmatter/wikilink parser, Chokidar watcher, conflict detector, SQLite FTS5 indexing                        |
| Phase 5 | `packages/mcp`          | Official MCP TypeScript SDK server exposing verified project, task, and knowledge tools                                                               |
| Phase 5 | `packages/integrations` | Zed config generator, `AGENTS.md` generator, safe Git CLI adapter                                                                                     |
| Phase 5 | `packages/cli`          | Commander.js local CLI for project/task inspection and setup                                                                                          |
| Phase 5 | `skills/`               | Custom reusable agent skill definitions                                                                                                               |
| Phase 6 | `packages/workflow`     | Deterministic workflow state machine, verification evidence rules, human approval gates, handover records                                             |

## 5. Core Cross-Cutting Concerns

- **Data Ownership:** Explicit single-source-of-truth rules separate Obsidian Markdown, SQLite operational state, Git history, and derived FTS5 indexes (see [[ADR-002-data-ownership]]).
- **Local Persistence & Toolchain:** Local SQLite accessed through Drizzle ORM with a Windows/Node 26-safe driver strategy and `pnpm` workspace tooling (see [[ADR-003-sqlite-and-toolchain]]).
- **Validation & Error Handling:** All external inputs (UI forms, Route Handlers, future MCP tool inputs) are validated with Zod schemas from `packages/shared`. Services return typed domain errors; unexpected errors are logged without leaking secrets.
- **Security & Privacy:** Local-only binding (`127.0.0.1`) by default, strict path traversal guards for repository and vault paths, and zero indexing of `.obsidian` or unrelated private vault files.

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

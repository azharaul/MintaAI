---
id: dev-roadmap
title: MintaAI Development Roadmap
type: roadmap
status: active
updated: 2026-12-11T06:10:00Z
---

# MintaAI — Development Roadmap

## Phase 0 — Discovery and Project Initialization (`Completed — CP-0001..CP-0002`)
- Environment & repository inspection, Git initialization (`main` + `develop`), `.gitignore`.
- Product baseline: `VISION.md`, `PRD.md`, `REQUIREMENTS.md`.
- Architecture baseline: `ARCHITECTURE.md`, `DATA-MODEL.md`, `ADR-001`..`ADR-003`.
- Design system: `DESIGN.md` (Hallmark v2.0.0 App Screen scope, Catppuccin Mocha).
- Security & testing baseline: `SECURITY.md`.
- Development continuity & root docs: `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/development/*`.

## Phase 1 — Core Application (`Completed — CP-0003`)
- `pnpm` monorepo scaffold (`apps/web`, `packages/shared`, `packages/database`, `packages/core`).
- Catppuccin Mocha theme tokens, Hallmark-compliant application shell, collapsible sidebar, command palette (`Ctrl+K` / `Cmd+K`).
- SQLite + Drizzle ORM database, migrations, and repository layer.
- Project Hub (create, edit, archive, safe local Git repository association), Overview dashboard, Activity history, Settings, error handling.

## Phase 2 — AI Planning (`Completed — CP-0004`)
- Configurable AI providers (OpenAI-compatible adapter, connection testing, model selection per operation).
- Interactive AI Product Planner (discovery workflow, PRD/architecture/task draft generation, preview & approval).
- Project-scoped local Markdown document workspace (14 specification types).

## Phase 3 — Obsidian Integration (`Completed — CP-0005`)
- Vault selection, configurable folder mappings, project vault initialization.
- Markdown + YAML frontmatter + wikilink processing, conflict-aware sync, SQLite FTS5 knowledge indexing & search, `obsidian://` URI launcher.

## Phase 4 — Project and Task Management (`Completed — CP-0006`)
- Backlog, Kanban board, Milestones, Roadmap view.
- Task dependencies (DAG cycle rejection), priorities, acceptance criteria, requirements traceability, deterministic next-task selection & claim ownership.

## Phase 5 — Zed, MCP, and Skills (`Completed — CP-0007, Upgraded CP-0070..CP-0076`)
- Live JSON-RPC 2.0 MCP server (`/api/mcp`) with **24 live tools** (projects, tasks create/claim/release/update, impact, specs, knowledge, memory, evidence list/record, handover, checkpoints, workflows, skills) + `notifications/initialized` (`202`) + configurable `MINTAAI_URL`.
- Zed setup screen, handover packet generator, `AGENTS.md` generator, and 5 project-local Agent Skills (`skills/mintaai-*/SKILL.md`).

## Phase 6 — Verification and Persistent Workflow (`Completed — CP-0008`)
- Deterministic workflow state machine, verification evidence ledger, human approval checkpoints, Git integration, session handover, persistent memory, knowledge promotion, reverse-DAG change-impact analyzer.

## Phase 7 — Stabilization & Cross-Device Hardening (`Completed — CP-0009..CP-0070`)
- Online WAL-safe SQLite backup (`VACUUM INTO`), integrity verification (`PRAGMA integrity_check`), and verified human-in-the-loop WAL restore (`POST /api/backups/restore` + pre-restore safety backup + `resetServices`).
- Local-only CSRF/Origin/Host proxy (`apps/web/src/proxy.ts`), strict `Content-Security-Policy`, cross-platform path & DB URL hardening (Linux/Windows/macOS), Hallmark Catppuccin Mocha token & accessibility remediation, `@mintaai/web` Vitest suite (157/157 total monorepo tests), `.env.example`, `.nvmrc`, and live 21-route E2E smoke suite (`pnpm smoke`).

## Phase 8 — Post-v0.1 MCP, CLI & API Test Hardening (`Completed — CP-0072..CP-0087`)
- Completed: 22-command Headless CLI (`backups`, `backup-restore <file> --confirm`, `workflows <projectId>`, `memories [projectId] [category]`, `sessions [projectId] [status]`, `skills [projectId]`), full workspace `role="alert"`/`role="status"` + `aria-label` accessibility & error surfacing, 24-tool live MCP server (checkpoints, memory list/create, workflows CRUD, task create/release, evidence list, skills list), dynamic MCP count & `MINTAAI_URL` binding across `/integrations` and `/agents`, `/workflow` & `/evidence` accessibility/error alerts, Hallmark badge normalization (zero CSS `uppercase` pills across `apps/web/src/components`), `KnowledgeService.createNoteInVault` subfolder creation fix, subprocess CLI test suite (`headless-cli.test.ts`), and **100% (52/52) Next.js API Route Handler integration coverage** across 5 suites (**184/184 total Vitest across 32 files**).
- Queued: Route handler integration tests for AI Providers (`/api/providers`), Chat Threads, Vault/Knowledge search & Skills export + remaining UI audit (`P8-008`).
- Release Gate: Authenticate GitHub CLI (`gh auth login -h github.com`) on this Linux workstation to push `develop` commits (`CP-0070`+) to `origin/develop`, then await explicit user approval before merging `develop` into `main` or tagging `v0.1.0`.

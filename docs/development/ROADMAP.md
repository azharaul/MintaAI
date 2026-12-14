---
id: dev-roadmap
title: MintaAI Development Roadmap
type: roadmap
status: active
updated: 2026-12-14T01:05:00Z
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
- Zed setup screen, handover packet generator, `AGENTS.md` generator (auto-exported during AI Planner workspace approval), and 6 project-local Agent Skills (`skills/mintaai-*/SKILL.md`).

## Phase 6 — Verification and Persistent Workflow (`Completed — CP-0008`)

- Deterministic workflow state machine, verification evidence ledger, human approval checkpoints, Git integration, session handover, persistent memory, knowledge promotion, reverse-DAG change-impact analyzer.

## Phase 7 — Stabilization & Cross-Device Hardening (`Completed — CP-0009..CP-0070`)

- Online WAL-safe SQLite backup (`VACUUM INTO`), integrity verification (`PRAGMA integrity_check`), and verified human-in-the-loop WAL restore (`POST /api/backups/restore` + pre-restore safety backup + `resetServices`).
- Local-only CSRF/Origin/Host proxy (`apps/web/src/proxy.ts`), strict `Content-Security-Policy`, cross-platform path & DB URL hardening (Linux/Windows/macOS), Hallmark Catppuccin Mocha token & accessibility remediation, `@mintaai/web` Vitest suite (157/157 total monorepo tests), `.env.example`, `.nvmrc`, and live 21-route E2E smoke suite (`pnpm smoke`).

## Phase 8 — Post-v0.1 MCP, CLI & API Test Hardening (`Completed — CP-0072..CP-0087`)

- Completed: 22-command Headless CLI (`backups`, `backup-restore <file> --confirm`, `workflows <projectId>`, `memories [projectId] [category]`, `sessions [projectId] [status]`, `skills [projectId]`), full workspace `role="alert"`/`role="status"` + `aria-label` accessibility & error surfacing, 24-tool live MCP server (checkpoints, memory list/create, workflows CRUD, task create/release, evidence list, skills list), dynamic MCP count & `MINTAAI_URL` binding across `/integrations` and `/agents`, `/workflow` & `/evidence` accessibility/error alerts, Hallmark badge normalization (zero CSS `uppercase` pills across `apps/web/src/components`), `KnowledgeService.createNoteInVault` subfolder creation fix, subprocess CLI test suite (`headless-cli.test.ts`), and **100% (52/52) Next.js API Route Handler integration coverage** across 5 suites (**184/184 total Vitest across 32 files**).
- Completed (`CP-0088`): Removed `.github/workflows/ci.yml` per user preference (local 5-gate verification only) and synced `develop` with `origin/develop`.

## Release `v1.0.0` & `v1.0.1` (`Completed — Shipped on main`)

- **`v1.0.0` (`75ad93e`, PR #1):** Split-Pane Free Chat Workspace (Active/Archived tabs, search, Rename/Archive/Delete, inline Edit & Regenerate with deterministic `rowid ASC` pruning, server-enforced `HTTP 409` read-only guard on archived threads, zero orphaned user messages on provider failures), in-app Local Folder Picker CRUD with `fs.realpath()` & OS system subtree protection, required Local Project Folder workflow, unified Specs hub (14 doc types), automatic `AGENTS.md` export in AI Planner Studio, 100% consistent English web UI, MIT `LICENSE`, **71 Next.js 16.5.1 routes** (`61` API + `10` pages), and **195/195 passing Vitest tests across 32 files**.
- **`v1.0.1` (`10faab0`, PR #2–#6):** Switched GitHub default branch to `main`, modernized `README.md` with release/stack badges and full feature parity, translated `docs/USER-GUIDE.md` completely to English, documented automatic `AGENTS.md` export, and published GitHub Release `v1.0.1` (`Latest`).

## Planned Future Extensions (`v1.1+`)

- Streaming chat completions (SSE) for AI Planner and Free Chat.
- Automated Playwright browser E2E test suite.
- OS Credential Store / encrypted-at-rest API key storage.
- Git worktree management, semantic retrieval alongside FTS5, knowledge graph visualization, and optional desktop packaging.

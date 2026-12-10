---
id: dev-roadmap
title: MintaAI Development Roadmap
type: roadmap
status: active
updated: 2026-12-10T16:51:00Z
---

# MintaAI — Development Roadmap

## Phase 0 — Discovery and Project Initialization (`Completed`)
- Environment & repository inspection, Git initialization (`main` + `develop`), `.gitignore`.
- Product baseline: `VISION.md`, `PRD.md`, `REQUIREMENTS.md`.
- Architecture baseline: `ARCHITECTURE.md`, `DATA-MODEL.md`, `ADR-001`..`ADR-003`.
- Design system: `DESIGN.md` (Hallmark v2.0.0 App Screen scope, Catppuccin Mocha).
- Security & testing baseline: `SECURITY.md`.
- Development continuity & root docs: `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/development/*`.

## Phase 1 — Core Application (`Next`)
- `pnpm` monorepo scaffold (`apps/web`, `packages/shared`, `packages/database`, `packages/core`).
- Catppuccin Mocha theme tokens, Hallmark-compliant application shell, collapsible sidebar, command palette (`Ctrl+K` / `Cmd+K`).
- SQLite + Drizzle ORM database, migrations, and repository layer.
- Project Hub (create, edit, archive, safe local Git repository association), Overview dashboard, Activity history, Settings, error handling.
- Unit, integration, and Playwright E2E smoke tests + Hallmark `sloplint`.

## Phase 2 — AI Planning
- Configurable AI providers (OpenAI-compatible adapter first, connection testing, model selection per operation).
- Interactive AI Product Planner (discovery workflow, PRD/architecture/task draft generation, preview & approval).
- Project-scoped local Markdown document workspace (pre-Obsidian sync).

## Phase 3 — Obsidian Integration
- Vault selection, configurable folder mappings, project vault initialization.
- Markdown + YAML frontmatter + wikilink processing, Chokidar file monitoring, conflict detection, SQLite FTS5 knowledge indexing & search, Obsidian URI launcher.

## Phase 4 — Project and Task Management
- Backlog, Kanban board (`dnd-kit`), Milestones, Roadmap view.
- Task dependencies (cycle rejection), priorities, acceptance criteria, requirements traceability, deterministic next-task selection & claim ownership.

## Phase 5 — Zed, MCP, and Skills
- Official MCP TypeScript SDK server (`list_projects`, `get_project_context`, `list_tasks`, `get_next_task`, `claim_task`, `report_progress`, `search_knowledge`, etc.).
- Zed setup screen, config generator, `AGENTS.md` generator, custom MintaAI Agent Skills (`skills/mintaai-*`), optional Superpowers compatibility.

## Phase 6 — Verification and Persistent Workflow
- Deterministic workflow state machine, testing evidence & restricted verification runner, human approval checkpoints, Git integration, session handover, persistent memory, knowledge promotion, change impact analysis.

## Phase 7 — Stabilization
- Backup & restore, migration safety, performance, accessibility, security review, error recovery, Windows/cross-platform verification, full E2E suite.

---
id: dev-tasks
title: MintaAI Development Backlog
type: task-backlog
status: active
updated: 2026-12-10T16:51:00Z
---

# MintaAI — Task Backlog

## Phase 0 — Initialization
| Task ID | Title | Owner | Status | Checkpoint |
| --- | --- | --- | --- | --- |
| INIT-001 | Initialize Git repo (`main`, `develop`), `.gitignore`, baseline commit | Lead Agent | Completed | CP-0001 |
| INIT-002 | Create product specs (`VISION.md`, `PRD.md`, `REQUIREMENTS.md`) | SA-01 | Completed | CP-0002 |
| INIT-003 | Create architecture, data model, and ADRs (`ADR-001..003`) | SA-02 | Completed | CP-0002 |
| INIT-004 | Create Hallmark Catppuccin Mocha `DESIGN.md` | SA-04 | Completed | CP-0002 |
| INIT-005 | Create `SECURITY.md` and Phase 1 test strategy | SA-09 | Completed | CP-0002 |
| INIT-006 | Create `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/development/*` | SA-10 / Lead | Completed | CP-0002 |

## Phase 1 — Core Application
| Task ID | Title | Owner | Status | Dependencies |
| --- | --- | --- | --- | --- |
| P1-001 | Scaffold `pnpm` monorepo (`apps/web`, `packages/shared`, `packages/database`, `packages/core`) + Vitest/ESLint/TS configs | SA-10 / SA-02 | Pending | INIT-003 |
| P1-002 | Implement `packages/shared` (Zod schemas, types, canonical path/boundary validator) & unit tests | SA-05 / SA-09 | Pending | P1-001 |
| P1-003 | Implement `packages/database` (SQLite + Drizzle schema, migrations, repositories for projects, repos, activity_logs, settings) & integration tests | SA-06 | Pending | P1-002 |
| P1-004 | Implement `packages/core` (ProjectService, ActivityService, SettingsService, safe Git repo detector) & unit/integration tests | SA-05 / SA-08 | Pending | P1-003 |
| P1-005 | Implement `apps/web` Catppuccin Mocha tokens (`tokens.css`, `base.css`), app shell, collapsible sidebar, command palette (`Ctrl+K`) | SA-03 / SA-04 | Pending | P1-001, INIT-004 |
| P1-006 | Implement API routes + UI pages: Overview, Projects (create/edit/archive/associate repo), Activity, Settings, and honest placeholders for Phases 2-6 | SA-03 / SA-05 | Pending | P1-004, P1-005 |
| P1-007 | Independent QA, security review, Hallmark `sloplint` audit, Playwright E2E smoke tests, and production build verification | SA-09 / SA-04 | Pending | P1-006 |

---
id: dev-tasks
title: MintaAI Development Backlog
type: task-backlog
status: active
updated: 2026-12-10T17:36:00Z
---

# MintaAI — Task Backlog

## Phase 0 — Initialization

| Task ID  | Title                                                                  | Owner        | Status    | Checkpoint |
| -------- | ---------------------------------------------------------------------- | ------------ | --------- | ---------- |
| INIT-001 | Initialize Git repo (`main`, `develop`), `.gitignore`, baseline commit | Lead Agent   | Completed | CP-0001    |
| INIT-002 | Create product specs (`VISION.md`, `PRD.md`, `REQUIREMENTS.md`)        | SA-01        | Completed | CP-0002    |
| INIT-003 | Create architecture, data model, and ADRs (`ADR-001..003`)             | SA-02        | Completed | CP-0002    |
| INIT-004 | Create Hallmark Catppuccin Mocha `DESIGN.md`                           | SA-04        | Completed | CP-0002    |
| INIT-005 | Create `SECURITY.md` and Phase 1 test strategy                         | SA-09        | Completed | CP-0002    |
| INIT-006 | Create `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/development/*`  | SA-10 / Lead | Completed | CP-0002    |

## Phase 1 — Core Application

| Task ID | Title                                                                                                                                                | Owner        | Status    | Checkpoint |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------- | ---------- |
| P1-001  | Scaffold `pnpm` monorepo (`apps/web`, `packages/shared`, `packages/database`, `packages/core`) + Vitest/ESLint/TS configs                            | Lead / SA-10 | Completed | CP-0003    |
| P1-002  | Implement `packages/shared` (Zod schemas, types, canonical path/boundary validator) & unit tests                                                     | Lead / SA-05 | Completed | CP-0003    |
| P1-003  | Implement `packages/database` (SQLite + Drizzle schema, migrations, repositories for projects, repos, activity_logs, settings) & integration tests   | Lead / SA-06 | Completed | CP-0003    |
| P1-004  | Implement `packages/core` (ProjectService, ActivityService, SettingsService, safe Git repo detector) & unit/integration tests                        | Lead Agent   | Completed | CP-0003    |
| P1-005  | Implement `apps/web` Catppuccin Mocha tokens (`tokens.css`, `globals.css`), app shell, collapsible sidebar, command palette (`Ctrl+K`)               | Lead / SA-03 | Completed | CP-0003    |
| P1-006  | Implement API routes + UI pages: Overview, Projects (create/edit/archive/associate repo), Activity, Settings, and honest placeholders for Phases 2-6 | Lead Agent   | Completed | CP-0003    |
| P1-007  | QA, lint, typecheck, unit/integration tests, live HTTP E2E smoke tests, and production build verification                                            | Lead Agent   | Completed | CP-0003    |

## Phase 2 — AI Planning

| Task ID | Title                                                                                                                                                 | Owner      | Status    | Checkpoint |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------- | ---------- |
| P2-001  | Add Phase 2 Zod schemas, types, and `redactSecret` in `packages/shared` + unit tests                                                                  | Lead Agent | Completed | CP-0004    |
| P2-002  | Add `ai_providers`, `specifications`, `chat_threads`, `chat_messages` tables & repos in `packages/database`                                           | Lead Agent | Completed | CP-0004    |
| P2-003  | Implement OpenAI-compatible client, `ProviderService`, `SpecificationService`, `ChatService`, `PlannerService` in `packages/core` + integration tests | Lead Agent | Completed | CP-0004    |
| P2-004  | Implement Phase 2 REST API routes (`/api/providers`, `/api/projects/[id]/specifications`, `/api/chat/threads`, `/api/planner`)                        | Lead Agent | Completed | CP-0004    |
| P2-005  | Implement AI Providers settings UI, `/planner` (Product Planner + Chat Workspace), and Project Specification Manager UI                               | Lead Agent | Completed | CP-0004    |
| P2-006  | Full Phase 2 QA (`lint`, `typecheck`, Vitest, `next build`, live HTTP E2E smoke test)                                                                 | Lead Agent | Completed | CP-0004    |

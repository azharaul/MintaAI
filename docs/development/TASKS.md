---
id: dev-tasks
title: MintaAI Development Backlog
type: task-backlog
status: active
updated: 2026-12-11T06:30:00Z
---

# MintaAI — Task Backlog

## Phase 0 — Initialization (`Completed`)

| Task ID  | Title                                                                  | Owner        | Status    | Checkpoint |
| -------- | ---------------------------------------------------------------------- | ------------ | --------- | ---------- |
| INIT-001 | Initialize Git repo (`main`, `develop`), `.gitignore`, baseline commit | Lead Agent   | Completed | CP-0001    |
| INIT-002 | Create product specs (`VISION.md`, `PRD.md`, `REQUIREMENTS.md`)        | SA-01        | Completed | CP-0002    |
| INIT-003 | Create architecture, data model, and ADRs (`ADR-001..003`)             | SA-02        | Completed | CP-0002    |
| INIT-004 | Create Hallmark Catppuccin Mocha `DESIGN.md`                           | SA-04        | Completed | CP-0002    |
| INIT-005 | Create `SECURITY.md` and Phase 1 test strategy                         | SA-09        | Completed | CP-0002    |
| INIT-006 | Create `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/development/*`  | SA-10 / Lead | Completed | CP-0002    |

## Phases 1–7 — Core MVP Delivery (`Completed`)

| Phase   | Tasks           | Scope Summary                                                                                   | Status    | Checkpoints        |
| ------- | --------------- | ----------------------------------------------------------------------------------------------- | --------- | ------------------ |
| Phase 1 | P1-001..P1-007  | 4-package monorepo, Catppuccin Mocha App Shell, SQLite WAL + Drizzle, Projects, Activity, Git   | Completed | CP-0003            |
| Phase 2 | P2-001..P2-006  | OpenAI-compatible Providers, 14-type Specifications, AI Product Planner, Chat Workspace         | Completed | CP-0004            |
| Phase 3 | P3-001..P3-006  | Obsidian Vault sync, YAML frontmatter/wikilinks, FTS5 search, 9-category Persistent Memory      | Completed | CP-0005            |
| Phase 4 | P4-001..P4-006  | Milestones, Tasks, DAG cycle rejection (`409`), claim/release locks, Board/Backlog UI           | Completed | CP-0006            |
| Phase 5 | P5-001..P5-006  | Live MCP JSON-RPC 2.0 server, Agent Sessions, Skills Registry/Export, Evidence, Zed Handover    | Completed | CP-0007            |
| Phase 6 | P6-001..P6-006  | Persistent Workflow Runs, Git Checkpoints, Integrations Hub (`/integrations`, `/workflow`)      | Completed | CP-0008            |
| Phase 7 | P7-001..P7-008  | WAL-safe SQLite backups, JSON snapshot export, security audit, CI, E2E smoke, 16-command CLI    | Completed | CP-0009..CP-0069   |

## Cross-Device Linux Resume & Hardening (`Completed — CP-0070..CP-0071`)

| Task ID | Title                                                                                                                            | Owner              | Status    | Checkpoint |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------ | --------- | ---------- |
| CD-001  | Cross-device Linux bootstrap (Fedora 45, Zed Node v24.22.1, frozen lockfile `pnpm@12.28.0`) & 4-agent parallel baseline audit    | Lead + SA-02/04/08/09/10 | Completed | CP-0070    |
| CD-002  | Security & cross-platform hardening: NTFS/reserved-device paths, `isSafeExternalUri`, `file:///` DB URLs, `safeGitHeadInfo`, FTS/frontmatter | SA-05 / SA-06      | Completed | CP-0070    |
| CD-003  | Local-only API Host/Origin CSRF proxy (`apps/web/src/proxy.ts`), strict `CSP` header, and 80-test `@mintaai/web` Vitest suite    | SA-09              | Completed | CP-0070    |
| CD-004  | Hallmark v2.0.0 Catppuccin Mocha UI remediation: `--color-*` tokens, `@theme inline`, 0 tracked-caps/eyebrows, ARIA & portable placeholders | SA-03 / SA-04      | Completed | CP-0070    |
| CD-005  | MCP JSON-RPC 2.0 lifecycle upgrade (8 -> 13 live tools, `notifications/initialized` 202, `MINTAAI_URL`) & WAL Backup Restore     | SA-05 / SA-06 / SA-08 | Completed | CP-0070    |
| CD-006  | Cross-device config (`.env.example`, `.nvmrc`), 5 project-local `skills/mintaai-*/SKILL.md`, and live 13-tool/CSRF/CSP/restore E2E smoke | SA-07 / SA-10      | Completed | CP-0070    |
| CD-007  | Synchronize all continuity docs (`ROADMAP`, `TASKS`, `PROGRESS`, `HANDOVER`, `CHECKPOINTS`, `AGENT-REGISTRY`, `AGENT-ACTIVITY`, `CHANGELOG`, `README`, `state.json`) | Lead / SA-10       | Completed | CP-0071    |

## Phase 8 — Post-v0.1 MCP, Headless CLI & Route Test Expansion (`Completed — CP-0072..CP-0087`)

| Task ID | Title                                                                                                                            | Owner              | Status    | Checkpoint |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------ | --------- | ---------- |
| P8-001  | Add headless CLI `backups`, `backup-restore <file> --confirm` & `skills [projectId]` subcommands (19 CLI commands) + smoke tests | SA-08 / SA-09      | Completed | CP-0072    |
| P8-002  | Expand live MCP JSON-RPC 2.0 server from 13 -> 20 tools (checkpoints, memory list/create, workflow list/create/update) + UI/tests | SA-05 / SA-08      | Completed | CP-0072..73 |
| P8-003  | Add live Next.js Route Handler integration tests (`apps/web/src/__tests__/api-routes.test.ts`: health, MCP, backup/restore)       | SA-09              | Completed | CP-0073    |
| P8-004  | Add automated unit tests for `scripts/mintaai-cli.mjs` + expanded API route CRUD tests + fix `includeArchived=1`                 | SA-08 / SA-09      | Completed | CP-0075    |
| P8-005  | Expand live MCP server to 24 tools (`create_task`, `release_task`, `list_evidence`, `list_skills`), CLI `workflows` (20 cmds) & UI | SA-03 / SA-05 / SA-08 | Completed | CP-0076    |
| P8-006  | Fix dynamic MCP count on `/integrations`, harden `/workflow` accessibility/alerts & expand `api-routes.test.ts` (specs/evidence/CSV/DAG) | SA-03 / SA-09      | Completed | CP-0078    |
| P8-007  | Wire dynamic `MINTAAI_URL` MCP endpoint on `/agents` & add `api-routes-extended.test.ts` (memory, sessions, milestones, handover, backups) | SA-03 / SA-09      | Completed | CP-0079    |
| P8-008  | Fix `createNoteInVault` subfolder creation, harden Evidence UI (`role="alert"` + `aria-label`) & add provider/vault/skills API tests | SA-03 / SA-05 / SA-09 | Completed | CP-0081    |
| P8-009  | Eliminate remaining CSS `uppercase` pill badges (`tasks`, `workflow`) & add repository/task/restore/search API tests              | SA-03 / SA-09      | Completed | CP-0082    |
| P8-010  | Complete 100% (52/52) Next.js API route test coverage (provider test, AI planner generate/approve, chat messages via mock LLM)   | SA-09              | Completed | CP-0083    |
| P8-011  | Add `role="alert"`/`role="status"`, form `aria-label`, and explicit API error surfacing across 6 workspace client modules       | SA-03 / SA-04      | Completed | CP-0085    |
| P8-012  | Expand Headless CLI to 22 commands (`memories`, `sessions`) + harden quick-copy/backup alert roles & live smoke verification    | SA-03 / SA-08 / SA-09 | Completed | CP-0086    |

## Next / Backlog

| Task ID | Title                                                                                             | Owner      | Status  | Checkpoint |
| ------- | ------------------------------------------------------------------------------------------------- | ---------- | ------- | ---------- |
| CD-008  | Re-authenticate `gh` (`gh auth login -h github.com`) and push `develop` to `origin/develop`       | User/Lead  | Blocked | —          |
| REL-001 | Review `develop` and approve merge into `main` / tag `v0.1.0`                                     | User       | Pending | —          |
| P8-008  | Add route handler tests for AI Providers (`/api/providers`), Chat Threads, Vault/Knowledge & Skills export + remaining UI audit | SA-03/SA-09 | Queued  | —          |

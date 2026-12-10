# Changelog

All notable changes to MintaAI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) once versioned releases begin.

## [Unreleased]

### Added

- **Post-MVP Tasks Search, Priority & Blocked-Only Filters + JSON Export (`CP-0038`):**
  - Upgraded `/projects/[id]/tasks` (`ProjectTasksClient`) with live code/title/owner search, priority filtering (`critical`, `high`, `medium`, `low`), a **Blocked Only** DAG filter toggle, and filtered **JSON Export** (including milestones and dependencies).
- **Post-MVP Agent Sessions & Skills Search, Filters & Copy SKILL.md (`CP-0037`):**
  - Upgraded `/agents` (`AgentsHubClient`) with live search and status filter pills (`running`, `idle`, `blocked`, `completed`, `failed`) for Agent Sessions, plus live search and 1-click **Copy MD** (`SKILL.md` frontmatter + body) for every registered skill.
- **Post-MVP GitHub Actions CI Pipeline (`CP-0036`):**
  - Added `.github/workflows/ci.yml` running `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm smoke` on every push and pull request targeting `develop` or `main`.
- **Post-MVP Expanded 21-Route + Live CLI Smoke Suite (`CP-0035`):**
  - Expanded `scripts/smoke-e2e.mjs` (`npx pnpm smoke`) to verify all **21 SSR routes** (including `requirements`, `architecture`, `ui-ux`, `roadmap`, `decisions`) and run live `mintaai-cli.mjs` (`mcp-tools`, `projects`) assertions against the isolated production server.
- **Post-MVP Automated Live HTTP E2E Smoke Script (`CP-0034`):**
  - Added `scripts/smoke-e2e.mjs` (exposed via `npx pnpm smoke` in root `package.json`) that boots the built Next.js 16.5.1 production server against an isolated temporary SQLite DB and verifies all 16 core SSR routes, project creation, `/context`, `/agents-md`, `/api/search`, `/api/activity/export?format=csv`, and live MCP JSON-RPC 2.0 `tools/list` (8 tools) + `tools/call`.
- **Post-MVP Planner Draft & Chat Transcript Markdown Export (`CP-0033`):**
  - Upgraded `/planner` (`PlannerClient`) with 1-click **Copy MD** & **Download `.md`** for generated specification drafts, live Chat Thread filtering, and **Copy MD** / **Export `.md`** for persisted chat transcripts.
- **Post-MVP Documentation & Settings CLI Reference Sync (`CP-0032`):**
  - Updated `README.md` to reflect the implemented technology stack, 61 routes, 8 live MCP tools, 46/46 passing Vitest tests, and `CP-0011..CP-0032` milestones, and expanded `/settings` Operator Shortcuts & Local CLI Reference with `handover`, `evidence`, and `checkpoints`.
- **Post-MVP Headless CLI Handover, Evidence & Checkpoints Commands (`CP-0031`):**
  - Extended `scripts/mintaai-cli.mjs` (`npx pnpm cli`) with `handover <projectId>`, `evidence <projectId>`, and `checkpoints <projectId>` subcommands for pipe-friendly terminal workflows.
- **Post-MVP Live MCP Tool Playground & AGENTS.md Copy (`CP-0030`):**
  - Added an interactive **MCP Tool Playground (`tools/call`)** in `/agents` (`AgentsHubClient`) supporting all 8 live MCP tools with auto-populated JSON templates, plus 1-click **Copy JSON** and **Copy AGENTS.md** buttons.
- **Post-MVP Projects Hub Live Search & 1-Click Module Links (`CP-0029`):**
  - Upgraded `/projects` (`ProjectsClient`) with live name/slug/description/path filtering alongside status tabs and added 1-click module jump links (`Tasks`, `Specs`, `Vault`, `Memory`, `Evidence`, `Workflow`) directly on every project card.
- **Post-MVP Specifications Search, Status Filters & Markdown Copy/Download (`CP-0028`):**
  - Upgraded `/projects/[id]/specs` (`ProjectSpecsClient`) with live title/content search, status filter pills (`approved`, `in_review`, `draft`, `superseded`), 1-click **Copy MD**, and per-spec `.md` file download.
- **Post-MVP Project Memory Trust KPIs, Filters & Markdown/JSON Export (`CP-0027`):**
  - Upgraded `/projects/[id]/memory` (`ProjectMemoryClient`) with a 4-card Memory Trust KPI Strip (`Total Entries`, `Trusted (AGENTS.md)`, `Agent-Reported`, `Unverified`), live search + category/verification filters, **Copy Markdown**, and filtered **Export JSON**.
- **Post-MVP Workflow & Checkpoint Filtering, SHA Copy & Ledger Export (`CP-0026`):**
  - Upgraded `/projects/[id]/workflow` (`ProjectWorkflowClient`) with a 4-card Workflow & Checkpoint KPI Strip (`Active Runs`, `Completed Runs`, `Checkpoints`, `Verified Checkpoints`), run status filter pills, checkpoint search & verification-status filters, 1-click commit SHA copy, and full Ledger JSON export.
- **Post-MVP Project Overview Vault & Verification Status Strip (`CP-0024`):**
  - Added a live SSR **Obsidian Vault & Verification Status Strip** on `/projects/[id]` (`apps/web/src/app/projects/[id]/page.tsx`) showing vault linkage, indexed note count, last sync date, verification pass/fail tally, and 1-click jump links to Specs, Tasks, Vault, Memory, Evidence, and Workflow.
- **Post-MVP Verification Evidence Health Strip, Filtering & Export (`CP-0023`):**
  - Upgraded `/projects/[id]/evidence` (`ProjectEvidenceClient`) with a 4-card Verification Health KPI Strip (`Total Runs`, `Passed`, `Failed`, `Pass Rate`), live status/kind/text filtering, distinct `skipped` status badges, one-click filtered JSON export, and a **Copy JSON** button for the Zed MCP Context Server config block.
- **Post-MVP Knowledge Hub Deep-Link Search (`CP-0022`):**
  - Updated `/knowledge` (`apps/web/src/app/knowledge/page.tsx` & `KnowledgeWorkspaceClient`) to hydrate `?q=<query>` search parameters directly into SSR FTS5 results and auto-focus the Search tab when jumping from `Ctrl+K` Global Search.
- **Post-MVP Integrations Diagnostics Alignment (`CP-0021`):**
  - Updated `WorkflowService.getIntegrationsOverview` to accurately report all **8 live MCP tools** and linked Integrations cards directly to `/settings` (WAL backups & audit) and `/agents` (MCP bridge & `AGENTS.md`).
- **Post-MVP Operator Reference Card & Release Audit Sync (`CP-0020`):**
  - Added an **Operator Shortcuts & Local CLI Reference** card to `/settings` (`apps/web/src/app/settings/page.tsx`) documenting `Ctrl+K` Global Search, the 8-tool `/api/mcp` endpoint, `/api/activity/export`, and `npx pnpm cli` commands.
  - Completed fresh shell-free security audit (0 unsafe `execSync`/`shell: true`/`child_process.exec` matches) and synced `README.md`, `docs/development/PROGRESS.md`, and `docs/development/HANDOVER.md` to exact `CP-0020` state (61 routes, 8 MCP tools, 46/46 Vitest tests, 0 warnings).
- **Post-MVP Activity Audit Filtering & CSV/JSON Export (`CP-0019`):**
  - Added `GET /api/activity/export?format=csv|json&projectId=...` exporting up to 500 recent audit log rows as RFC-4180 escaped CSV or formatted JSON attachments.
  - Upgraded `/activity` (`apps/web/src/app/activity/activity-client.tsx`) with live action/summary text search, actor filtering (`user`, `agent`, `system`), and one-click CSV/JSON export links.
- **Post-MVP Project Detail Control-Plane Summary Strip & Full E2E Smoke Verification (`CP-0018`):**
  - Upgraded `/projects/[id]` (`apps/web/src/app/projects/[id]/page.tsx`) with a live 4-card Project Control-Plane Summary Strip showing Recommended Next Task, Verified Memory count, Latest Checkpoint (`HEAD` SHA), and Enabled Skills with direct links to `AGENTS.md JSON` and the Project Context Packet.
  - Verified full live HTTP E2E across `/projects/[id]`, `/api/projects/[id]/context`, `/api/projects/[id]/agents-md`, `/api/tasks/[taskId]/impact`, and `/api/mcp` (`tools/list` = 8 tools).
- **Post-MVP Consolidated Project Context Packet & Task Velocity Strip (`CP-0017`):**
  - Added `AgentRuntimeService.getProjectContextPacket` and exposed `mintaai_get_project_context` as the 8th live MCP JSON-RPC 2.0 tool (plus `GET /api/projects/[id]/context` and `npx pnpm cli context <projectId>`) for single-call agent startup context hydration.
  - Added a 4-stat Task Velocity & DAG Bottleneck strip (`Total Tasks`, `In Progress`, `Blocked by DAG`, and `Completion %` progress bar) to `/projects/[id]/tasks`.
  - Updated `phase5.integration.test.ts` to verify all 8 MCP tools and `mintaai_get_project_context` execution (46/46 tests, 60 routes, 0 warnings).
- **Post-MVP Headless Local CLI & Release Docs Sync (`CP-0015`):**
  - Added zero-dependency headless local companion CLI (`scripts/mintaai-cli.mjs`, exposed via `npx pnpm cli`) supporting `health`, `projects`, `next`, `impact`, `search`, `backup` (create + verify), `agents-md [--export]`, and `mcp-tools`.
  - Updated `README.md` with full Phase 0–7 + Post-MVP capabilities, 59-route status, 7-tool MCP summary, and CLI usage examples.
- **Post-MVP Change-Impact UI Panel & MCP `mintaai_analyze_impact` Tool (`CP-0014`):**
  - Exposed `mintaai_analyze_impact` as the 7th live MCP JSON-RPC 2.0 tool in `/api/mcp` (`AgentRuntimeService`) so Zed and external AI agents can inspect task reverse-DAG blast radius and upstream blockers.
  - Added an inline **Change-Impact Analysis** panel and per-task **Impact** inspector button inside `/projects/[id]/tasks` showing severity badges (`high`/`medium`/`low`), upstream blockers, and multi-hop downstream dependents.
  - Extended `phase7-impact-and-verify.integration.test.ts` to verify live MCP `mintaai_analyze_impact` invocation.
- **Post-MVP Backup Integrity Verification & Task Change-Impact Analyzer (`CP-0013`):**
  - Added `verifySqliteFileIntegrity` in `@mintaai/database` and `BackupService.verifyBackup` in `@mintaai/core` running `PRAGMA integrity_check` and returning core table counts while strictly rejecting traversal filenames.
  - Added `POST /api/backups/verify` and one-click **Verify** integrity check badges in `/settings` (`BackupPanel`).
  - Added `TaskService.analyzeTaskImpact` (multi-hop reverse-DAG BFS blast radius + upstream blocker report) and `GET /api/tasks/[taskId]/impact`.
  - Added `phase7-impact-and-verify.integration.test.ts` (46 total passing Vitest tests, 59 Next.js routes, 0 warnings).
- **Post-MVP `AGENTS.md` Generator & Atomic Workspace Exporter (`CP-0012`):**
  - Added `AgentRuntimeService.generateAgentsMd` and `exportAgentsMdToWorkspace` in `@mintaai/core` synthesizing verified project memories, enabled skills, recommended next task, and Zed MCP config into a repo-ready `AGENTS.md` (with atomic temp+rename write strictly inside the canonical workspace boundary).
  - Added `GET`/`POST /api/projects/[id]/agents-md` REST endpoints and integrated the `AGENTS.md` Generator & Exporter panel into `/agents` (MCP Bridge tab).
  - Added `phase7-agents-md.integration.test.ts` (44 total passing Vitest tests, 57 Next.js routes, 0 warnings).
- **Post-MVP Control-Plane Dashboard & Live Global Search (`CP-0011`):**
  - Added `/api/search` endpoint searching across projects, tasks, Obsidian SQLite FTS5 knowledge notes, and persistent memories.
  - Upgraded `Ctrl+K` Command Palette (`CommandPalette`) with debounced live search across routes, projects, tasks, and knowledge/memory items with grouped keyboard navigation.
  - Upgraded Workspace Overview (`/`) with cross-module KPIs (Active Projects, Open/In-Progress/Blocked Tasks, Vault Notes & Verified Memories, Active Agent Sessions & WAL Backups), per-project open task badges, and a Recent Checkpoints panel.
- **Phase 7 Stabilization & Release Readiness (`P7-001..P7-003`, `CP-0009..CP-0010`):**
  - Online WAL-consistent SQLite Backup (`VACUUM INTO`) and secret-redacted JSON Workspace Snapshot Export (`BackupService`, `/api/backups`, `/api/backups/export`, and Backup Panel in `/settings`).
  - Full 43-test monorepo verification (`@mintaai/shared` 23/23, `@mintaai/database` 7/7, `@mintaai/core` 13/13), shell-free security audit (0 unsafe `execSync`/`shell: true` calls), 55-route production build, and 18/18 SSR route E2E checks.
  - Updated `README.md` with Quick Start commands, Zed MCP configuration, and complete Phase 0–7 roadmap status.
- **Phase 6 Persistent Workflow, Checkpoints & Integrations Hub (`P6-001..P6-006`, `CP-0008`):**
  - Persistent Workflow Runs (`workflow_runs`) and Checkpoint Ledger (`checkpoints`) with automatic local Git HEAD/branch inspection via shell-free `execFile`.
  - Live Integrations Hub (`/integrations` & `/api/integrations/status`) inspecting SQLite WAL, Zed MCP, AI providers, Obsidian vaults, and local Git workspaces.
  - Activated `/projects/[id]/workflow` — 100% of navigation routes are now live (18/18 SSR routes verified 200 OK, 53 total Next.js routes).
- **Phase 5 Zed, MCP Server, Skills & Multi-Agent Runtime (`P5-001..P5-006`, `CP-0007`):**
  - Agent Sessions (`agent_sessions`), Skills Registry (`skills` with atomic `.agents/skills/<slug>/SKILL.md` workspace export), and Verification Evidence Ledger (`verification_evidence`).
  - Live MCP JSON-RPC 2.0 HTTP endpoint (`/api/mcp`) exposing 6 tools (`mintaai_list_projects`, `mintaai_get_next_task`, `mintaai_claim_task`, `mintaai_search_knowledge`, `mintaai_record_memory`, `mintaai_record_evidence`).
  - Zed Handover Packet generator (`/api/projects/[id]/zed/handover`) and live UI at `/agents` and `/projects/[id]/evidence`.
- **Phase 4 Task & Roadmap Management (`P4-001..P4-006`, `CP-0006`):**
  - Milestones, Tasks (7 statuses, 4 priorities, acceptance criteria), and DAG Task Dependencies (`milestones`, `tasks`, `task_dependencies`) with deterministic cycle detection & 409 rejection.
  - Single-owner task claim/release locking, blocked-dependency guard, and deterministic next-task recommendation engine (`/api/projects/[id]/tasks/next`).
  - Project Tasks Board & Backlog UI (`/projects/[id]/tasks`) with Recommended Next Task banner, milestone filtering, and dependency management.
- **Phase 3 Obsidian Integration & Knowledge FTS5 (`P3-001..P3-006`, `CP-0005`):**
  - Obsidian Vault Integration & FTS5 Index (Module E): vault mapping, safe sync strictly skipping `.obsidian`/`.git`/`.env`/sensitive paths, YAML frontmatter/tag/wikilink parser, SQLite FTS5 instant search with `obsidian://` deep links, and atomic temp+rename Markdown note creation.
  - Persistent Memory Ledger (Module F): 9 structured memory categories with provenance and verification status (`unverified`, `agent_reported`, `verified`, `human_confirmed`), REST API (`/api/memory/**`), Knowledge Hub (`/knowledge`), and project-scoped `/projects/[id]/memory`.
- **Phase 2 AI Planning (`P2-001..P2-006`, `CP-0004`):**
  - AI Provider Management (Module N): OpenAI-compatible adapter, provider CRUD in Settings, connection testing (`/v1/models`), and strict API key masking/redaction.
  - Specification Manager (Module C): 14 structured document types, versioning, approval workflow protecting approved specs from silent overwrite, safe local Markdown export, and project-scoped UI (`/projects/[id]/requirements`, `/architecture`, `/ui-ux`, `/roadmap`, `/decisions`).
  - AI Product Planner & Chat Workspace (Modules B & O): `/planner` with preview-first draft generation + human approval and persistent project-aware chat threads across 7 modes.
- **Phase 1 Core Application (`P1-001..P1-007`, `CP-0003`):**
  - `pnpm` monorepo workspace with `@mintaai/shared`, `@mintaai/database`, `@mintaai/core`, and `@mintaai/web`.
  - Canonical path boundary validator, sensitive path exclusions (`.env`, `.git`, `.obsidian`, private keys), and Git remote URL credential sanitizer in `@mintaai/shared`.
  - Local SQLite persistence via Drizzle ORM + `@libsql/client` (`WAL`, `foreign_keys = ON`, `busy_timeout = 5000`) with idempotent `ensureSchema` and repositories for projects, project repositories, activity logs, and application settings in `@mintaai/database`.
  - Domain services (`ProjectService`, `ActivityService`, `SettingsService`) and safe shell-free `execFile` Git repository detector in `@mintaai/core`.
  - Hallmark-compliant Catppuccin Mocha web application in `@mintaai/web` with collapsible sidebar, `Ctrl+K` command palette, Overview dashboard, Projects CRUD + local Git repository association, Activity timeline, Settings persistence, honest Phase 2–6 planned views, and full REST API endpoints.
- **Phase 0 Initialization (`INIT-001..INIT-006`, `CP-0001..CP-0002`):**
  - Repository initialization, product specs, architecture, data model, ADRs, Hallmark `DESIGN.md`, `SECURITY.md`, `README.md`, `AGENTS.md`, and development tracking docs.

---
id: dev-checkpoints
title: MintaAI Git Checkpoints
type: checkpoints
status: active
updated: 2026-12-11T07:45:00Z
---

# MintaAI — Checkpoints

```yaml
checkpoint_id: CP-0001
phase: phase-0
task_id: INIT-001
agent: lead-agent
branch: main
baseline_commit: null
commit_sha: 78535b6be3f9aba21f230704f25cd6997a5e5dea
remote_sync: pending_approval # main requires user approval before initial push
status: verified
verification:
  lint: not-applicable
  typecheck: not-applicable
  unit_tests: not-applicable
  integration_tests: not-applicable
  e2e_tests: not-applicable
  build: not-applicable
  hallmark_audit: not-applicable
summary:
  - Initialized local Git repository with main branch and origin remote
  - Added .gitignore excluding secrets, runtime DBs, build outputs, and local state
  - Committed baseline MASTER_PROMPT.md
files_changed:
  - .gitignore
  - MASTER_PROMPT.md
decisions:
  - Created develop branch from main for Phase 0/1 integration checkpoints
blockers: []
next_task: INIT-002
```

```yaml
checkpoint_id: CP-0002
phase: phase-0
task_id: INIT-002..INIT-006
agent: lead-agent (coordinating SA-01, SA-02, SA-04, SA-09, SA-10)
branch: develop
baseline_commit: 78535b6be3f9aba21f230704f25cd6997a5e5dea
status: verified
verification:
  lint: not-applicable
  typecheck: not-applicable
  unit_tests: not-applicable
  integration_tests: not-applicable
  e2e_tests: not-applicable
  build: not-applicable
  hallmark_audit: not-applicable
summary:
  - Established product specs (VISION, PRD, REQUIREMENTS)
  - Established architecture, Phase 1 data model, and ADR-001..ADR-003
  - Established Hallmark v2.0.0 App Screen DESIGN.md (Catppuccin Mocha)
  - Established SECURITY.md and Phase 1 test strategy
  - Established README.md, AGENTS.md, CHANGELOG.md, and docs/development/*
files_changed:
  - AGENTS.md
  - CHANGELOG.md
  - DESIGN.md
  - README.md
  - docs/product/VISION.md
  - docs/product/PRD.md
  - docs/product/REQUIREMENTS.md
  - docs/architecture/ARCHITECTURE.md
  - docs/architecture/DATA-MODEL.md
  - docs/decisions/ADR-001-modular-monolith.md
  - docs/decisions/ADR-002-data-ownership.md
  - docs/decisions/ADR-003-sqlite-and-toolchain.md
  - docs/security/SECURITY.md
  - docs/development/*
decisions:
  - Lean 4-package Phase 1 monorepo (no empty placeholder packages)
blockers: []
next_task: P1-001
```

```yaml
checkpoint_id: CP-0003
phase: phase-1
task_id: P1-001..P1-007
agent: lead-agent
branch: develop
baseline_commit: 7fc8c9c
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (13/13 @mintaai/shared)
  integration_tests: passed (7/7 @mintaai/database, 4/4 @mintaai/core)
  e2e_tests: passed (live HTTP smoke test across API + 9 SSR routes)
  build: passed (Next.js 16.5.1 Turbopack, 18 routes, 0 warnings)
summary:
  - Completed Phase 1 monorepo implementation (@mintaai/shared, @mintaai/database, @mintaai/core, @mintaai/web)
  - Added canonical path security validator, sensitive-path exclusions, and Git remote URL credential sanitization
  - Added Drizzle ORM + @libsql/client SQLite persistence with WAL, foreign keys ON, and idempotent schema bootstrap
  - Added ProjectService, ActivityService, SettingsService, and shell-free execFile Git repo detector
  - Added Catppuccin Mocha App Shell, collapsible sidebar, Ctrl+K command palette, full Phase 1 API routes, and Overview/Projects/Project Detail/Activity/Settings + honest Phase 2-6 planned pages
decisions:
  - Extensionless relative imports across workspace packages for Turbopack + Vitest + tsc compatibility
  - pnpm-workspace.yaml strictDepBuilds: false for pnpm v12 compatibility on Windows
blockers: []
next_task: Phase 2 planning
```

```yaml
checkpoint_id: CP-0004
phase: phase-2
task_id: P2-001..P2-006
agent: lead-agent
branch: develop
baseline_commit: 53b206d
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (16/16 @mintaai/shared)
  integration_tests: passed (7/7 @mintaai/database, 7/7 @mintaai/core)
  e2e_tests: passed (live Phase 2 HTTP smoke test with mock OpenAI server across API + 5 SSR routes)
  build: passed (Next.js 16.5.1 Turbopack, 28 routes, 0 warnings)
summary:
  - Implemented Module N (AI Provider Management) with OpenAI-compatible adapter, connection testing, and strict API key redaction
  - Implemented Module C (Specification Manager) with 14 doc types, versioning, approval protection against silent overwrites, and safe local Markdown export
  - Implemented Module O (AI Chat Workspace) with persistent project-aware threads, 7 modes, and context source attribution
  - Implemented Module B (AI Product Planner) with preview-first draft generation and human-in-the-loop approval
decisions:
  - Approved specifications cannot be silently overwritten; updates require explicit createNewVersion: true
blockers: []
next_task: Phase 3 — Obsidian Integration & Knowledge FTS5
```

```yaml
checkpoint_id: CP-0005
phase: phase-3
task_id: P3-001..P3-006
agent: lead-agent
branch: develop
baseline_commit: 6c3467a
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (18/18 @mintaai/shared)
  integration_tests: passed (7/7 @mintaai/database, 9/9 @mintaai/core)
  e2e_tests: passed (live Phase 3 HTTP smoke test: vault configure/sync excluding .obsidian/.env, FTS5 search + obsidian:// URI, atomic note create, memory CRUD, SSR 200 on /knowledge & /projects/[id]/memory)
  build: passed (Next.js 16.5.1 Turbopack, 34 routes, 0 warnings)
summary:
  - Implemented Module E (Obsidian Integration & Knowledge Hub) with canonical path-validated vault mapping, sensitive-path-excluding sync, YAML frontmatter/tag/wikilink parser, SQLite FTS5 index, and atomic temp+rename note writing
  - Implemented Module F (Persistent Memory) with 9 structured categories, provenance tracking, verification status lifecycle, and project-scoped UI
decisions:
  - Markdown files in the Obsidian vault remain the source of truth; SQLite knowledge_notes + knowledge_notes_fts is a derived rebuildable index
blockers: []
next_task: Phase 4 — Task & Roadmap Management (Module D)
```

```yaml
checkpoint_id: CP-0006
phase: phase-4
task_id: P4-001..P4-006
agent: lead-agent
branch: develop
baseline_commit: 6fd5415
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (20/20 @mintaai/shared)
  integration_tests: passed (7/7 @mintaai/database, 10/10 @mintaai/core)
  e2e_tests: passed (live Phase 4 HTTP smoke test: milestone/task CRUD, DAG cycle 409 rejection, single-owner claim conflict 409, deterministic next-task recommendation, SSR 200 on /projects/[id]/tasks)
  build: passed (Next.js 16.5.1 Turbopack, 41 routes, 0 warnings)
summary:
  - Implemented Module D (Task & Roadmap Management) with milestones, 7 task statuses, 4 priorities, acceptance criteria, DAG dependency cycle rejection, single-owner claim/release locks, and deterministic next-task recommendation
  - Activated /projects/[id]/tasks with Kanban Board & Backlog views, milestone filtering, and one-click claim on recommended task
decisions:
  - Dependency cycles and multi-owner claim collisions return HTTP 409 with structured CoreServiceError codes (DEPENDENCY_CYCLE / CONFLICT)
blockers: []
next_task: Phase 5 — Zed, MCP Server, Skills & Multi-Agent Runtime
```

```yaml
checkpoint_id: CP-0007
phase: phase-5
task_id: P5-001..P5-006
agent: lead-agent
branch: develop
baseline_commit: d81badf
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (22/22 @mintaai/shared)
  integration_tests: passed (7/7 @mintaai/database, 11/11 @mintaai/core)
  e2e_tests: passed (live Phase 5 HTTP smoke test: agent sessions, skill register + .agents/skills export, evidence ledger, Zed handover packet, MCP JSON-RPC 2.0 6 tools, SSR 200 on /agents & /projects/[id]/evidence)
  build: passed (Next.js 16.5.1 Turbopack, 49 routes, 0 warnings)
summary:
  - Implemented Agent Sessions lifecycle, Reusable Skills Registry with atomic .agents/skills/<slug>/SKILL.md export, Verification Evidence Ledger, and Zed Handover Packet generator
  - Implemented live MCP JSON-RPC 2.0 HTTP endpoint (/api/mcp) exposing 6 MintaAI tools
  - Activated /agents and /projects/[id]/evidence UI routes
decisions:
  - MCP endpoint adheres to JSON-RPC 2.0 (initialize, tools/list, tools/call) on localhost-only Next.js API route
blockers: []
next_task: Phase 6 — Persistent Workflow, Checkpoints & Integrations Hub
```

```yaml
checkpoint_id: CP-0008
phase: phase-6
task_id: P6-001..P6-006
agent: lead-agent
branch: develop
baseline_commit: 46d5aa1
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (23/23 @mintaai/shared)
  integration_tests: passed (7/7 @mintaai/database, 12/12 @mintaai/core)
  e2e_tests: passed (live Phase 6 HTTP smoke test: workflow runs, checkpoints, 5 live integration diagnostics, and 18/18 top-level + project SSR routes returning HTTP 200 OK)
  build: passed (Next.js 16.5.1 Turbopack, 53 routes, 0 warnings)
summary:
  - Implemented persistent workflow runs (workflow_runs) and verified Git checkpoint ledger (checkpoints) with safe shell-free git HEAD/branch inspection
  - Activated /projects/[id]/workflow and /integrations with live diagnostics for SQLite WAL, Zed MCP, AI providers, Obsidian vaults, and local Git workspaces
  - 100% of sidebar and project navigation routes are now live with zero placeholder pages remaining
decisions:
  - Integrations diagnostics query live runtime state (PRAGMA journal_mode, DB counts) with zero fabricated status values
blockers: []
next_task: Phase 7 — Stabilization, Full Audit & Release Readiness
```

```yaml
checkpoint_id: CP-0009
phase: phase-7
task_id: P7-001..P7-002
agent: lead-agent
branch: develop
baseline_commit: e8e02f6
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (23/23 @mintaai/shared)
  integration_tests: passed (7/7 @mintaai/database, 12/12 @mintaai/core)
  e2e_tests: passed (18/18 SSR routes 200 OK + Phase 1-6 live API smoke tests)
  build: passed (Next.js 16.5.1 Turbopack, 53 routes, 0 warnings)
  security_audit: passed (0 unsafe shell calls in apps/web/src and packages)
summary:
  - Completed full 42-test monorepo verification and security hygiene audit
  - Updated README.md with Quick Start, Zed MCP settings.json configuration, and complete Phase 0-7 status
  - Updated PROGRESS.md, HANDOVER.md, CHANGELOG.md, and .mintaai/state.json for release readiness
decisions:
  - Held merge to main pending explicit user approval per repository Git policy
blockers: []
next_task: User review & merge approval (develop -> main)
```

```yaml
checkpoint_id: CP-0011..CP-0069
phase: post-mvp-polish
task_id: P7-003..P7-008
agent: lead-agent
branch: develop
baseline_commit: 85fe489
commit_sha: 5f390d16da4888cb84867ea3e2a14af9876d2d6c
remote_sync: synced (origin/develop)
status: verified
verification:
  lint: passed
  typecheck: passed
  unit_tests: passed (30/30 @mintaai/shared)
  integration_tests: passed (12/12 @mintaai/database, 21/21 @mintaai/core)
  e2e_tests: passed (21/21 SSR routes, REST APIs, 8 MCP tools, 16-command CLI)
  build: passed (Next.js 16.5.1 Turbopack, 61 routes, 0 warnings)
summary:
  - Consolidated Post-MVP Polish wave (59 checkpoints: CP-0011..CP-0069, final state sync 5f390d1)
  - Delivered Ctrl+K global search, AGENTS.md exporter, backup integrity verification, reverse-DAG change-impact analyzer, 1-click Markdown/CSV exports, FTS5 hostile-input hardening, 16-command headless CLI, and 21-route smoke suite
decisions:
  - Retained develop as active integration branch pending explicit merge approval for main
blockers: []
next_task: CD-001 (Cross-Device Linux Resume)
```

```yaml
checkpoint_id: CP-0070
phase: cross-device-hardening
task_id: CD-001..CD-006
agent: lead-agent (coordinating SA-02..SA-10 via sub_1..sub_9)
branch: develop
baseline_commit: 5f390d16da4888cb84867ea3e2a14af9876d2d6c
commit_sha: e523b7a
remote_sync: blocked (gh HTTP 401 Bad credentials; requires gh auth login -h github.com)
status: verified
verification:
  lint: passed (0 errors across 4 packages)
  typecheck: passed (0 errors across 4 packages)
  unit_tests: passed (34/34 @mintaai/shared, 80/80 @mintaai/web)
  integration_tests: passed (17/17 @mintaai/database, 26/26 @mintaai/core)
  e2e_tests: passed (21/21 SSR routes, CSRF Origin 403, CSP header, WAL backup+verify+restore, 13 MCP tools + notifications/initialized 202, 16-command CLI)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  hallmark_audit: passed (all --color-* tokens defined, @theme inline wired, 0 tracked-caps, 0 eyebrows, ARIA labels & focus-visible rings verified)
summary:
  - Bootstrapped on Fedora 45 Linux x86_64 (Zed bundled Node v24.22.1, frozen lockfile pnpm@12.28.0) and ran 4-agent parallel baseline audit
  - Hardened cross-platform path security (NTFS trailing dot/space, reserved devices, isSafeExternalUri), file:/// DB URLs, safeGitHeadInfo, scanRoot containment, and YAML frontmatter CRLF stripping
  - Implemented local-only Host/Origin CSRF proxy (apps/web/src/proxy.ts), strict Content-Security-Policy, and 80-test @mintaai/web Vitest suite (fixing root pnpm test CI -> 157/157 total tests)
  - Remediated all 1,066 undefined CSS vars, 33 tracked-caps, 2 eyebrows, shadow/backdrop violations, ARIA gaps, and 4 Windows path placeholders
  - Expanded live MCP JSON-RPC 2.0 server from 8 to 13 tools + notifications/initialized (202) + configurable MINTAAI_URL
  - Implemented safe verified WAL backup restore (PRAGMA integrity_check, automatic safety backup, resetServices, POST /api/backups/restore, inline 2-step BackupPanel UI)
  - Created .env.example, .nvmrc, and 5 project-local skills/mintaai-*/SKILL.md
decisions:
  - Kept Obsidian vault unconfigured on this Linux device (not installed; zero fabricated vault data)
  - Kept global ~/.agents/skills untouched; authored project-local skills under MintaAI/skills/
blockers:
  - gh auth status returns HTTP 401 (Bad credentials) for azharaul; push to origin/develop held until re-auth
next_task: CD-007 (Continuity Docs Sync — CP-0071)
```

```yaml
checkpoint_id: CP-0071
phase: cross-device-continuity-sync
task_id: CD-007
agent: lead-agent / SA-10
branch: develop
baseline_commit: e523b7a
commit_sha: 010e416
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
summary:
  - Synchronized ROADMAP.md, TASKS.md, PROGRESS.md, HANDOVER.md, CHECKPOINTS.md, AGENT-REGISTRY.md, AGENT-ACTIVITY.md, CHANGELOG.md, README.md, and .mintaai/state.json with CP-0070 baseline
next_task: P8-001 & P8-002 (CLI & MCP Expansion — CP-0072)
```

```yaml
checkpoint_id: CP-0072
phase: phase-8-mcp-cli-expansion
task_id: P8-001, P8-002 (part 1)
agent: lead-agent (SA-05, SA-08, SA-09)
branch: develop
baseline_commit: 010e416
commit_sha: f43e6ce
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
verification:
  lint: passed (0 errors across 4 packages)
  typecheck: passed (0 errors across 4 packages)
  tests: passed (157/157 across 26 files)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, 16 MCP tools, 19 CLI commands including backup-restore guard)
summary:
  - Expanded live MCP JSON-RPC 2.0 server from 13 -> 16 tools (mintaai_list_checkpoints, mintaai_record_checkpoint, mintaai_list_memories)
  - Expanded Headless CLI from 16 -> 19 commands (backups, backup-restore <file> --confirm, skills [projectId])
  - Updated sidebar, OperatorReferencePanel, MCP Playground, integration tests, and smoke-e2e.mjs
next_task: P8-002 completion & P8-003 (20-tool MCP + API Route Tests — CP-0073)
```

```yaml
checkpoint_id: CP-0073
phase: phase-8-mcp-api-tests
task_id: P8-002 (completion), P8-003
agent: lead-agent (SA-05, SA-08, SA-09)
branch: develop
baseline_commit: f43e6ce
commit_sha: ae556d8
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
verification:
  lint: passed (0 errors across 4 packages)
  typecheck: passed (0 errors across 4 packages)
  tests: passed (160/160 across 27 files: shared 34, database 17, core 26, web 83)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 20 MCP tools, 19 CLI commands)
summary:
  - Expanded live MCP JSON-RPC 2.0 server from 16 -> 20 tools (mintaai_create_memory, mintaai_list_workflows, mintaai_create_workflow, mintaai_update_workflow)
  - Added live Next.js Route Handler integration test suite (apps/web/src/__tests__/api-routes.test.ts) covering /api/health, /api/mcp, /api/backups, and /api/backups/restore
  - Updated sidebar (20 MCP), OperatorReferencePanel, MCP Playground templates, core tests, and smoke-e2e.mjs
next_task: Continuity Sync (CP-0074) -> P8-004 (Headless CLI Unit Tests & Expanded API Route Tests)
```

```yaml
checkpoint_id: CP-0074
phase: phase-8-continuity-sync
task_id: P8-001..P8-003 (docs sync)
agent: lead-agent (SA-10)
branch: develop
baseline_commit: ae556d8
commit_sha: e7a6754
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
summary:
  - Synchronized TASKS.md, ROADMAP.md, PROGRESS.md, HANDOVER.md, CHECKPOINTS.md, AGENT-ACTIVITY.md, CHANGELOG.md, README.md, and .mintaai/state.json with CP-0072..CP-0073
next_task: P8-004 (Headless CLI Subprocess Tests & Expanded API Route Tests — CP-0075)
```

```yaml
checkpoint_id: CP-0075
phase: phase-8-cli-api-tests
task_id: P8-004
agent: lead-agent (SA-05, SA-09)
branch: develop
baseline_commit: e7a6754
commit_sha: e8de2c7
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
verification:
  lint: passed (0 errors across 4 packages)
  typecheck: passed (0 errors across 4 packages)
  tests: passed (166/166 across 28 files: shared 34, database 17, core 26, web 89)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
summary:
  - Fixed GET /api/projects to accept includeArchived=1 alongside includeArchived=true
  - Added full subprocess Headless CLI test suite (apps/web/src/__tests__/headless-cli.test.ts)
  - Expanded apps/web/src/__tests__/api-routes.test.ts from 3 to 5 live SQLite integration tests
next_task: P8-005 (24-Tool Live MCP & 20-Command Headless CLI — CP-0076)
```

```yaml
checkpoint_id: CP-0076
phase: phase-8-mcp-24-cli-20
task_id: P8-005
agent: lead-agent (SA-03, SA-05, SA-08, SA-09)
branch: develop
baseline_commit: e8de2c7
commit_sha: d75cb3a
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
verification:
  lint: passed (0 errors across 4 packages)
  typecheck: passed (0 errors across 4 packages)
  tests: passed (166/166 across 28 files: shared 34, database 17, core 26, web 89)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 24 MCP tools, 20 CLI commands)
summary:
  - Expanded live MCP JSON-RPC 2.0 server from 20 -> 24 tools (mintaai_create_task, mintaai_release_task, mintaai_list_evidence, mintaai_list_skills)
  - Expanded Headless CLI (scripts/mintaai-cli.mjs) from 19 -> 20 commands (workflows <projectId>)
  - Updated Sidebar (24 MCP), OperatorReferencePanel, MCP Playground templates, 5 Vitest suites, and smoke-e2e.mjs
next_task: Continuity Sync (CP-0077) -> P8-006 (Extended API Route Integration Tests & Hallmark Workflow/Integrations Audit)
```

```yaml
checkpoint_id: CP-0077
phase: phase-8-continuity-sync
task_id: P8-004..P8-005 (docs sync)
agent: lead-agent (SA-10)
branch: develop
baseline_commit: d75cb3a
commit_sha: c3959f6
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
summary:
  - Synchronized TASKS.md, ROADMAP.md, PROGRESS.md, HANDOVER.md, CHECKPOINTS.md, AGENT-ACTIVITY.md, CHANGELOG.md, README.md, and .mintaai/state.json with CP-0075..CP-0076
next_task: P8-006 (Dynamic /integrations MCP Count, /workflow Accessibility & Expanded API Route Tests — CP-0078)
```

```yaml
checkpoint_id: CP-0078
phase: phase-8-ui-a11y-api-tests
task_id: P8-006
agent: lead-agent (SA-03, SA-09)
branch: develop
baseline_commit: c3959f6
commit_sha: 9c55f82
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
verification:
  lint: passed (0 errors across 4 packages)
  typecheck: passed (0 errors across 4 packages)
  tests: passed (169/169 across 28 files: shared 34, database 17, core 26, web 92)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 24 MCP tools, 20 CLI commands)
summary:
  - Fixed hardcoded 8 MCP count & static Zed MCP config snippet on /integrations using dynamic @mintaai/core MCP_TOOLS.length & endpointOrPath
  - Added visible role="alert" error banner and descriptive aria-label attributes across /projects/[id]/workflow
  - Expanded apps/web/src/__tests__/api-routes.test.ts to 8 tests (specifications CRUD/approve, evidence, AGENTS.md preview/export, OWASP CSV escaping, task claim/release, DAG cycle 409, impact analysis)
next_task: P8-007 (Dynamic /agents MCP URL & Extended API Route Suite — CP-0079)
```

```yaml
checkpoint_id: CP-0079
phase: phase-8-extended-api-routes
task_id: P8-007
agent: lead-agent (SA-03, SA-09)
branch: develop
baseline_commit: 9c55f82
commit_sha: 13a8057
remote_sync: blocked (gh HTTP 401 Bad credentials)
status: verified
verification:
  lint: passed (0 errors across 4 packages)
  typecheck: passed (0 errors across 4 packages)
  tests: passed (173/173 across 29 files: shared 34, database 17, core 26, web 96)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 24 MCP tools, 20 CLI commands)
summary:
  - Wired dynamic getMcpEndpointUrl() from @mintaai/core into /agents (AgentsHubClient) and normalized clientType badge to capitalize
  - Added apps/web/src/__tests__/api-routes-extended.test.ts covering /api/memory CRUD, /api/agents/sessions, /api/projects/[id]/milestones, /api/projects/[id]/context, /api/projects/[id]/zed/handover, /api/integrations/status (MINTAAI_URL), /api/settings, /api/backups/verify (incl. traversal 400), and /api/backups/export
next_task: Continuity Sync (CP-0080) -> P8-008 (AI Providers, Chat, Vault/Knowledge & Skills Export Route Tests + Remaining UI Audit)
```

```yaml
checkpoint_id: CP-0080
date: 2026-12-11
branch: develop
commit: 985d3a8
phase: phase-8-mcp-cli-api-hardening
status: verified
summary:
  - Synchronized all 9 continuity docs (.mintaai/state.json, CHANGELOG.md, README.md, TASKS.md, ROADMAP.md, PROGRESS.md, HANDOVER.md, CHECKPOINTS.md, AGENT-ACTIVITY.md) with CP-0078..CP-0079
next_task: P8-008 (Vault Subfolder Fix, Evidence UI Hardening & Provider/Vault/Skills Route Tests)
```

```yaml
checkpoint_id: CP-0081
date: 2026-12-11
branch: develop
commit: ef01e3c
phase: phase-8-mcp-cli-api-hardening
status: verified
verification:
  lint: passed (0 errors)
  typecheck: passed (0 errors)
  tests: passed (177/177 across 30 files: shared 34, database 17, core 26, web 100)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 24 MCP tools, 20 CLI commands)
summary:
  - Fixed KnowledgeService.createNoteInVault so newly configured projectSubfolder paths inside validated vaultRootPath are created safely before target containment validation
  - Hardened ProjectEvidenceClient with Catppuccin Red role="alert" error banner, 5 aria-label attributes, updated 62-route placeholder, and Hallmark capitalize badges
  - Added apps/web/src/__tests__/api-routes-providers-vault.test.ts (providers + API key redaction, chat threads, workflows, git inspect, vault configure/sync/notes + hostile FTS5, skills export/delete)
next_task: P8-009 (Remaining Hallmark Uppercase Badge Cleanup & Repository/Task/Restore/Search Route Tests)
```

```yaml
checkpoint_id: CP-0082
date: 2026-12-11
branch: develop
commit: 0a72a84
phase: phase-8-mcp-cli-api-hardening
status: verified
verification:
  lint: passed (0 errors)
  typecheck: passed (0 errors)
  tests: passed (181/181 across 31 files: shared 34, database 17, core 26, web 104)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 24 MCP tools, 20 CLI commands)
summary:
  - Eliminated all remaining CSS uppercase pill badges across project-tasks-client.tsx and project-workflow-client.tsx (0 remaining across apps/web/src/components/)
  - Added apps/web/src/__tests__/api-routes-repositories-restore-search.test.ts covering repository associations, single task CRUD/404, WAL backup restore confirmation/traversal/rollback+audit, and multi-entity global search + hostile FTS5
next_task: P8-010 (100% API Route Test Coverage: Provider Test, AI Planner Generate/Approve & Chat Messages)
```

```yaml
checkpoint_id: CP-0083
date: 2026-12-11
branch: develop
commit: 16bf93f
phase: phase-8-mcp-cli-api-hardening
status: verified
verification:
  lint: passed (0 errors)
  typecheck: passed (0 errors)
  tests: passed (184/184 across 32 files: shared 34, database 17, core 26, web 107; 52/52 API routes tested)
summary:
  - Added apps/web/src/__tests__/api-routes-ai-planner-chat.test.ts testing /api/providers/[id]/test, /api/planner/generate, /api/planner/approve (with Markdown workspace export), and /api/chat/threads/[threadId]/messages (GET/POST/404) against an isolated loopback OpenAI-compatible mock server
  - Achieved 100% (52/52) Next.js API Route Handler integration test coverage across apps/web
next_task: Continuity Sync (CP-0084)
```

```yaml
checkpoint_id: CP-0084
date: 2026-12-11
branch: develop
commit: 467f85e
phase: phase-8-mcp-cli-api-hardening
status: verified
summary:
  - Synchronized all 9 continuity docs with CP-0081..CP-0083
next_task: P8-011 (Workspace Accessibility & Explicit API Error Surfacing)
```

```yaml
checkpoint_id: CP-0085
date: 2026-12-11
branch: develop
commit: 378b720
phase: phase-8-mcp-cli-api-hardening
status: verified
verification:
  lint: passed (0 errors)
  typecheck: passed (0 errors)
  tests: passed (184/184 across 32 files)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 24 MCP tools, 20 CLI commands)
summary:
  - Added role="alert"/role="status" banners, descriptive form aria-label attributes, and explicit API error surfacing across ProjectMemoryClient, KnowledgeWorkspaceClient, AgentsHubClient, ProjectTasksClient, IntegrationsClient, and ActivityClient
next_task: P8-012 (22-Command Headless CLI & Quick-Copy/Backup Alert Roles)
```

```yaml
checkpoint_id: CP-0086
date: 2026-12-11
branch: develop
commit: ff1056c
phase: phase-8-mcp-cli-api-hardening
status: verified
verification:
  lint: passed (0 errors)
  typecheck: passed (0 errors)
  tests: passed (184/184 across 32 files)
  build: passed (Next.js 16.5.1 Turbopack, 62 routes + Proxy middleware, 0 warnings)
  smoke: passed (21/21 SSR routes, CSRF 403, CSP, WAL backup/verify/restore/export, 24 MCP tools, 22 CLI commands)
summary:
  - Expanded Headless CLI (scripts/mintaai-cli.mjs) to 22 commands with memories [projectId] [category] and sessions [projectId] [status], updated OperatorReferencePanel, headless-cli.test.ts, and smoke-e2e.mjs
  - Hardened ProjectContextQuickCopy (res.ok guard + inline alert) and BackupPanel (role=alert/status)
next_task: Final Continuity Sync (CP-0087) -> Cross-Device Recovery Handover
```

```yaml
checkpoint_id: CP-0087
date: 2026-12-11
branch: develop
commit: 6717a31
phase: phase-8-mcp-cli-api-hardening
remote_sync: synced (origin/develop)
status: verified
summary:
  - Synchronized all 9 continuity docs with CP-0085..CP-0086 and pushed develop to origin/develop
next_task: Remove GitHub Actions CI workflow per user request (CP-0088)
```

```yaml
checkpoint_id: CP-0088
date: 2026-12-11
branch: develop
phase: phase-8-housekeeping
task_id: CD-008, CD-009
remote_sync: synced (origin/develop)
status: verified
summary:
  - Removed .github/workflows/ci.yml per explicit user preference (local 5-gate verification only)
  - Marked CD-008 complete after user pushed develop (6717a31) to origin/develop
  - Cleaned up stale duplicate P8-008 backlog entry and synced README.md + continuity docs
next_task: REL-001 (User review & approval for main / v0.1.0 release)
```

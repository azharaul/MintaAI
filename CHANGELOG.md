# Changelog

All notable changes to MintaAI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) once versioned releases begin.

## [Unreleased]

## [1.0.1] - 2026-12-13

### Changed

- **README Modernization & Full Release Parity (PR #2, PR #5):** Replaced the verbose status block in `README.md` with release/stack badges, a concise value proposition, and scannable **Key Features** fully aligned with all `v1.0.0` capabilities (including automatic `AGENTS.md` export in AI Planner Studio, server-side `HTTP 409` archived thread protection and zero orphaned messages on provider errors in Free Chat, required Local Project Folder workflow, and 100% consistent English web UI).
- **Complete English User Guide & Onboarding Accuracy (PR #3, PR #4):** Translated [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md) completely into English, clarified in Section 7B that `AGENTS.md` is auto-exported by default during AI Planner's `Approve & Setup Workspace` step, and aligned all sidebar navigation labels (`AI Planner`, `Knowledge`, `Agents`, `Activity`).

## [1.0.0] - 2026-12-12

### Added

- **Split-Pane Free Chat Workspace, Folder Picker CRUD, English UI Standardization & Security Hardening (`develop`):**
  - **Split-Pane Free Chat Workspace (`/planner`):** Added a dedicated split-pane chat experience (`apps/web/src/components/planner/free-chat-workspace.tsx`) with Active/Archived thread tabs, project vs. all-threads scope toggle, thread search, three-dots popover menu (Rename, Archive/Restore, Delete), inline **Edit** & Regenerate prompt rewriting (`PATCH /api/chat/threads/[threadId]/messages/[messageId]`), thread lifecycle API (`PATCH`/`DELETE /api/chat/threads/[threadId]`), safe Markdown preview (`SafeMarkdownPreview`), and transcript Copy/Download.
  - **In-App Local Folder Picker CRUD & Required Project Folder:** Added folder creation, rename, and safe deletion (`POST`/`PATCH`/`DELETE /api/system/browse-dirs`) directly inside `FolderPickerInput`, and required `Local Project Folder` when creating new projects in `/projects`.
  - **Specs Consolidation, Grill-Me Normalization & English UI Standardization:** Consolidated `Specs` & `UI/UX` into one unified project section, strengthened `normalizeGrillMeQuestions` for snake_case/alias LLM outputs, standardized all web UI copy to consistent English, and added [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md) and MIT [`LICENSE`](LICENSE).
  - **Security & Data-Integrity Hardening (`8fbf2ac`):** Hardened `/api/system/browse-dirs` with `fs.realpath()` checks and OS system subtree protection (`C:\Windows\*`, `/etc/*`, `/usr/*`, etc.), enforced server-side `409 CONFLICT` read-only protection on archived chat threads, ensured AI provider failures never leave orphaned user messages in SQLite, added deterministic `rowid ASC` tie-breaking on chat message queries, guarded `FreeChatWorkspace` against mid-flight thread-switch race conditions, and ignored `.obsidian/` in `.gitignore` (**71 routes, 195/195 passing Vitest tests across 32 files**).

### Removed

- **GitHub Actions CI Workflow (`CP-0088`):**
  - Removed `.github/workflows/ci.yml` per explicit user decision to run all 5 verification gates (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm smoke`) locally without GitHub Actions CI triggers on push.

### Added

- **Phase 8 — 22-Command Headless CLI & Workspace Accessibility/Error-Handling Completion (`CP-0085..CP-0087`):**
  - **Workspace Accessibility & Explicit Error Surfacing (`CP-0085` `378b720`, `CP-0086` `ff1056c`):** Added `role="alert"` / `role="status"` feedback banners, descriptive `aria-label` attributes on all remaining session/skill/memory form inputs and filters, and explicit `!res.ok` error surfacing across `ProjectMemoryClient`, `KnowledgeWorkspaceClient`, `AgentsHubClient`, `ProjectTasksClient`, `IntegrationsClient`, `ActivityClient`, `ProjectContextQuickCopy` (preventing error JSON from being copied to clipboard), and `BackupPanel`.
  - **22-Command Headless Local CLI (`CP-0086`, `ff1056c`):** Added `memories [projectId] [category]` and `sessions [projectId] [status]` subcommands to `scripts/mintaai-cli.mjs`, surfaced both in `/settings` `OperatorReferencePanel`, expanded `headless-cli.test.ts`, and verified live against the smoke server in `scripts/smoke-e2e.mjs`.
- **Phase 8 — Vault Subfolder Fix, Hallmark Badge Cleanup & 100% (52/52) Next.js API Route Handler Test Coverage (`CP-0081..CP-0084`):**
  - **Vault Subfolder Creation Bugfix (`CP-0081`, `ef01e3c`):** Fixed `KnowledgeService.createNoteInVault` (`packages/core/src/knowledge.service.ts`) so newly configured `projectSubfolder` paths inside a validated `vaultRootPath` are safely created before validating target note containment, preventing HTTP 400 errors on first-note creation.
  - **Hallmark v2.0.0 & Accessibility Completion (`CP-0081` `ef01e3c`, `CP-0082` `0a72a84`):** Hardened `project-evidence-client.tsx` with a Catppuccin Red `role="alert"` error banner, descriptive `aria-label` attributes on all 5 form/filter inputs, and updated `62 routes` placeholder; eliminated all remaining CSS `uppercase` badge classes across `project-evidence-client.tsx`, `project-tasks-client.tsx`, and `project-workflow-client.tsx` (zero CSS `uppercase` pill badges remain across `apps/web/src/components/`).
  - **100% API Route Handler Integration Coverage (`CP-0081..CP-0083`):** Added `api-routes-providers-vault.test.ts` (4 tests: provider CRUD + API key redaction, chat threads, workflow updates, git inspect, vault configure/sync/notes + hostile FTS5, skills export/delete), `api-routes-repositories-restore-search.test.ts` (4 tests: repository association/primary/removal, single task GET/PATCH/DELETE/404, WAL backup restore guard/traversal/audit rollback, global multi-entity search + hostile FTS5), and `api-routes-ai-planner-chat.test.ts` (3 tests against a loopback OpenAI-compatible mock server: `/api/providers/[id]/test`, `/api/planner/generate` + `/api/planner/approve` Markdown export, and `/api/chat/threads/[threadId]/messages` GET/POST/404), bringing monorepo Vitest coverage to **184/184 tests across 32 files**.
- **Phase 8 — Dynamic MCP UI Binding, Workflow Accessibility & Full API Route Integration Coverage (`CP-0078..CP-0080`):**
  - **Dynamic Integrations & Agents MCP Endpoint Binding (`CP-0078` `9c55f82`, `CP-0079` `13a8057`):** Fixed hardcoded `8` in `/integrations` `Live MCP Tools` KPI card (now dynamically hydrated from `@mintaai/core` `MCP_TOOLS.length` + `/api/health` telemetry), made **Copy Zed MCP Config** and `/agents` `POST <mcpEndpointUrl>` dynamically reflect `MINTAAI_URL`, and normalized status/client pills to Hallmark-compliant `capitalize`.
  - **Workflow Accessibility & Error Feedback (`CP-0078`, `9c55f82`):** Added visible `role="alert"` error banner for failed workflow/checkpoint API calls, added descriptive `aria-label` attributes to all workflow/checkpoint inputs and selectors, and updated default phase values to `phase-8`.
  - **Comprehensive Next.js API Route Handler Suites (`CP-0078..CP-0079`):** Expanded `apps/web/src/__tests__/api-routes.test.ts` (5 -> 8 tests covering specifications CRUD/approval, verification evidence, `AGENTS.md` preview/export, OWASP CSV formula-injection neutralization, task claim/release ownership, DAG cycle `409`, and impact analysis) and added `apps/web/src/__tests__/api-routes-extended.test.ts` (4 tests covering `/api/memory`, `/api/agents/sessions`, `/api/projects/[id]/milestones`, `/api/projects/[id]/context`, `/api/projects/[id]/zed/handover`, `/api/integrations/status`, `/api/settings`, `/api/backups/verify`, and `/api/backups/export`), bringing total Vitest coverage to **173/173 tests across 29 files**.
- **Phase 8 — 24-Tool MCP Lifecycle Server, 20-Command Headless CLI & CLI/API Test Expansion (`CP-0075..CP-0077`):**
  - **24-Tool Live MCP JSON-RPC 2.0 Server (`CP-0076`, `d75cb3a`):** Added 4 new live MCP tools (`mintaai_create_task`, `mintaai_release_task` with owner conflict enforcement, `mintaai_list_evidence`, and `mintaai_list_skills`), updated sidebar badge (`24 MCP`), `/settings` `OperatorReferencePanel`, Agents Hub MCP Playground templates/selector, core integration tests, API route discovery tests, and live 24-tool E2E smoke assertions.
  - **20-Command Headless CLI (`CP-0075..CP-0076`):** Added `workflows <projectId>` subcommand (`GET /api/projects/:id/workflows`) to `scripts/mintaai-cli.mjs`, fixed `GET /api/projects` query parsing to accept `includeArchived=1` alongside `includeArchived=true`, and added full subprocess integration tests in `apps/web/src/__tests__/headless-cli.test.ts` (ephemeral `127.0.0.1` mock server verifying all 20 commands, safety guards, and error paths).
  - **Expanded Next.js API Route Handler Suite (`CP-0075`, `e8de2c7`):** Expanded `apps/web/src/__tests__/api-routes.test.ts` to cover live SQLite CRUD on `/api/projects`, `/api/projects/[id]`, `/api/projects/[id]/tasks` (+ status filter validation), `/api/projects/[id]/tasks/next`, `/api/projects/[id]/checkpoints`, `/api/projects/[id]/workflows`, `/api/skills`, and `/api/search`, bringing total Vitest coverage to **166/166 tests across 28 files**.
- **Phase 8 — 20-Tool MCP Lifecycle Server, 19-Command Headless CLI & Route Handler Integration Tests (`CP-0072..CP-0074`):**
  - **20-Tool Live MCP JSON-RPC 2.0 Server:** Added 7 new live MCP tools across `CP-0072` (`f43e6ce`) and `CP-0073` (`ae556d8`): `mintaai_list_checkpoints`, `mintaai_record_checkpoint`, `mintaai_list_memories`, `mintaai_create_memory`, `mintaai_list_workflows`, `mintaai_create_workflow`, and `mintaai_update_workflow`, with updated sidebar badge (`20 MCP`), `/settings` reference, MCP Playground templates, core integration tests, and live 20-tool E2E smoke assertions.
  - **19-Command Headless CLI:** Added `backups`, `backup-restore <file> --confirm` (with explicit confirmation guard), and `skills [projectId]` to `scripts/mintaai-cli.mjs`, updated `/settings` `OperatorReferencePanel`, and verified live in `scripts/smoke-e2e.mjs`.
  - **Next.js API Route Handler Integration Suite:** Added `apps/web/src/__tests__/api-routes.test.ts` testing live `/api/health`, `/api/mcp` (`GET` discovery, `notifications/initialized` `202`, malformed JSON `-32700`), `/api/backups`, and `/api/backups/restore` (`confirm: true` guard, path traversal `400`, verified restore with automatic safety backup), bringing total Vitest coverage to **160/160 tests across 27 files**.
- **Cross-Device Linux Hardening, Hallmark UI Remediation, 13-Tool MCP, Verified WAL Backup Restore & Project-Local Skills (`CP-0070` / `CP-0071`):**
  - **Local API Security & CSP:** Added local-only Host/Origin CSRF & DNS-rebinding guard (`apps/web/src/lib/server/http.ts`, Next.js 16 `apps/web/src/proxy.ts`), strict `Content-Security-Policy` in `apps/web/next.config.ts`, and 80 unit tests in `apps/web/src/__tests__/security-guard.test.ts` (restoring green root `pnpm test` CI -> **157/157 tests across 26 files**).
  - **Cross-Platform Security Hardening:** Hardened `packages/shared/src/path-security.ts` (NTFS trailing dot/space, drive-relative & Windows reserved device rejection, `isSafeExternalUri`), cross-platform `file:///` SQLite URL resolution in `packages/database/src/client.ts`, `safeGitHeadInfo` env/exec hardening, `scanRoot` symlink containment, and YAML frontmatter CRLF stripping (`knowledge.service.ts`, `specification.service.ts`).
  - **Hallmark v2.0.0 Catppuccin Mocha UI Remediation:** Defined all `--color-*` & `--text-overlay` semantic aliases in `tokens.css`, wired Tailwind v4 `@theme inline` fonts in `globals.css`, removed 33 tracked-caps and 2 eyebrow violations, replaced raw shadows/overlays/transitions, added missing `aria-label` attributes & skip-to-content link, replaced 4 hardcoded Windows placeholders with portable paths, and guarded `obsidian://` deep links.
  - **13-Tool MCP Lifecycle Upgrade:** Expanded live JSON-RPC 2.0 MCP server from 8 -> **13 tools** (`mintaai_get_project`, `mintaai_list_tasks`, `mintaai_update_task_status`, `mintaai_list_specifications`, `mintaai_get_handover_packet`), added `notifications/initialized` HTTP `202` handling, made MCP URLs configurable via `MINTAAI_URL`, wired dynamic `MCP_TOOLS.length` in `/api/health`, and updated sidebar, settings reference, and MCP Playground UI.
  - **Safe Verified WAL Backup Restore:** Added `BackupService.restoreBackup()` (canonical containment, pre-swap `PRAGMA integrity_check`, automatic safety backup, `resetServices()` handle release, atomic swap + stale `-wal`/`-shm` cleanup), `POST /api/backups/restore` (requiring `confirm: true`), and 2-step inline Restore confirmation in `BackupPanel`.
  - **Cross-Device Config, Project-Local Skills & Continuity Sync:** Added `.env.example`, `.nvmrc` (`22`), 5 project-local `skills/mintaai-*/SKILL.md`, expanded `scripts/smoke-e2e.mjs` (13 MCP, CSP, CSRF `403`, backup restore guard/apply), and synchronized all `docs/development/*` & `.mintaai/state.json`.
- **Post-MVP Headless CLI `specs` & `tasks` Subcommands (16 CLI Commands) & Live Smoke Coverage (`CP-0069`):**
  - Added `specs <projectId> [docType]` and `tasks <projectId> [status]` subcommands to `scripts/mintaai-cli.mjs` (16 CLI commands total).
  - Surfaced both commands with 1-click Copy in `/settings` `OperatorReferencePanel` (`apps/web/src/app/settings/operator-reference-panel.tsx`), added live CLI assertions in `scripts/smoke-e2e.mjs`, and synced `README.md`.
- **Post-MVP Real SQLite FTS5 Hostile-Input Integration & Shared ID Unit Tests (`CP-0068`):**
  - Added end-to-end FTS5 security integration tests in `packages/core/src/__tests__/phase7-fts5-security.integration.test.ts` verifying against a real SQLite FTS5 index that operator injections (`OR`, `NOT`, `NEAR/3`), unbalanced quotes, brackets/braces/backslashes, control bytes (`\u0000`–`\u001f`, `\u007f`), and 40-token flood queries never throw SQLite syntax errors while preserving accurate matching.
  - Added Crockford Base32 ULID & UTC timestamp unit tests in `packages/shared/src/__tests__/ids.test.ts`, bringing the monorepo Vitest suite to **63/63 passing** across 23 test files (`@mintaai/shared` 30/30, `@mintaai/database` 12/12, `@mintaai/core` 21/21).
- **Post-MVP Knowledge Hub, Project Memory & Spec Bundle Markdown Exports (`CP-0067`):**
  - Added 1-click **Export MD** (`handleExportKnowledgeMarkdown`) in `/knowledge` (`apps/web/src/components/knowledge/knowledge-workspace-client.tsx`) downloading a complete Knowledge & Memory Brief (Obsidian vault mapping, KPIs, persistent memories, and indexed notes directory).
  - Added 1-click **Export MD** (`handleExportMarkdown`) alongside Copy Markdown and Export JSON in `/projects/[id]/memory` (`apps/web/src/components/knowledge/project-memory-client.tsx`).
  - Added 1-click **Export Bundle MD** (`handleDownloadBundleMarkdown`) in `/projects/[id]/specs` (`apps/web/src/components/specs/project-specs-client.tsx`) downloading all visible versioned specification documents as a single Markdown bundle.
- **Post-MVP SQLite FTS5 Query Hardening & Unit Test Suite (`CP-0066`):**
  - Hardened and exported `buildSafeFtsQuery` in `@mintaai/database` (`packages/database/src/repositories/knowledge.repo.ts`) to strip control bytes (`\u0000-\u001f`, `\u007f`), braces/brackets/backslashes, and FTS5 operators while capping query fan-out at 16 tokens.
  - Added 5 unit tests in `packages/database/src/__tests__/fts-query.test.ts` bringing the monorepo Vitest suite to **58/58 passing** (`@mintaai/shared` 27/27, `@mintaai/database` 12/12, `@mintaai/core` 19/19).
- **Post-MVP Evidence & Workflow Ledger Markdown Report Exports (`CP-0065`):**
  - Added 1-click **Export MD** in `/projects/[id]/evidence` (`apps/web/src/components/agents/project-evidence-client.tsx`) generating a PR-ready Verification Evidence Markdown table with KPI summary, status, kind, command, and summary.
  - Added 1-click **Export MD** in `/projects/[id]/workflow` (`apps/web/src/components/workflow/project-workflow-client.tsx`) generating a release-notes-ready Checkpoint table & Workflow Runs Markdown ledger.
- **Post-MVP Tasks & Roadmap Markdown Checklist Export (`CP-0064`):**
  - Added 1-click **MD** export button in `/projects/[id]/tasks` (`apps/web/src/components/tasks/project-tasks-client.tsx`) downloading the filtered task graph as a clean Markdown checklist (`- [x]` / `- [ ]`) with task codes, priority/status tags, claim owners, and DAG blocker codes.
- **Post-MVP Live MCP Ping Latency Probe & SQLite Entity Telemetry Strip in `/integrations` (`CP-0063`):**
  - Added a 1-click **Ping MCP** liveness probe button (`POST /api/mcp` with `method: "ping"`) displaying live round-trip latency (`MCP Pong (Xms)`) inside `/integrations` (`apps/web/src/components/integrations/integrations-client.tsx`).
  - Added a live **SQLite WAL Telemetry** strip hydrated from `/api/health` (and refreshed alongside `/api/integrations/status`) showing uptime and real-time counts across Projects, Tasks, Specs, Notes, Memories, Evidence, Checkpoints, and Skills.
- **Post-MVP Full Control-Plane `/api/health` Entity Telemetry & Live `GET /api/mcp` Discovery Smoke Check (`CP-0062`):**
  - Expanded `GET /api/health` (`apps/web/src/app/api/health/route.ts`) counts to report all core control-plane entities (`projects`, `tasks`, `specifications`, `knowledgeNotes`, `memories`, `evidenceRuns`, `checkpoints`, `skills`, `mcpTools: 8`) alongside SQLite `journalMode` and `uptimeSeconds`.
  - Added live assertions in `scripts/smoke-e2e.mjs` (`npx pnpm smoke`) verifying the expanded `/api/health` telemetry counts and `GET /api/mcp` server discovery (`server === "mintaai-mcp"`, 8 tools).
- **Post-MVP AI Provider Quick Presets & Non-Destructive Enable/Disable Toggle (`CP-0061`):**
  - Added 1-click AI Provider Quick Presets (**Ollama Local**, **LM Studio Local**, **OpenRouter**, **OpenAI**, **Gemini Compat**) in `/settings` (`apps/web/src/app/settings/settings-client.tsx`) pre-filling provider kind, endpoint base URL, and suggested default model without hardcoding secrets.
  - Added non-destructive **Enable / Disable** toggle (`PATCH /api/providers/[id]` with `isEnabled`) and `Disabled` status badge on each configured AI provider card.
- **Post-MVP Milestone Full-Monorepo Security & Test Audit (`CP-0060`):**
  - Executed fresh full-monorepo verification across all 4 packages: **53/53 Vitest tests** (`@mintaai/shared` 27/27, `@mintaai/database` 7/7, `@mintaai/core` 19/19), **0** unsafe shell-invocation matches (`execSync`, `shell: true`, `child_process.exec`) in `apps/` and `packages/`, **0** ESLint/TypeScript/build warnings across **61 Next.js routes**, and **21/21** live HTTP E2E smoke checks.
  - Synced `README.md`, `docs/development/PROGRESS.md`, and `docs/development/HANDOVER.md` with the verified `CP-0060` baseline.
- **Post-MVP `Ctrl+K` Command Palette Quick Actions (`CP-0059`):**
  - Added a `Quick Actions` command group in `CommandPalette` (`apps/web/src/components/shell/command-palette.tsx`) supporting direct keyboard execution of **Create New Project**, **Create SQLite WAL Backup** (`POST /api/backups`), **Download Activity Audit CSV**, and **Download Redacted JSON Snapshot**.
- **Post-MVP `G + Key` Chord Quick-Jump Navigation in AppShell & Shortcuts Modal (`CP-0058`):**
  - Added Linear/Vim-style `g` two-key chord quick-jump navigation in `AppShell` (`apps/web/src/components/shell/app-shell.tsx`) across all 8 workspace sections (`G O` Overview, `G P` Projects, `G L` Planner, `G K` Knowledge, `G A` Agents, `G T` Activity, `G I` Integrations, `G S` Settings) with editable-element guarding and 900ms chord timeout.
  - Surfaced each `G <key>` chord badge directly on Quick Jump Route pills in `ShortcutsModal` (`apps/web/src/components/shell/shortcuts-modal.tsx`).
- **Post-MVP Interactive Operator CLI Reference Panel & Projects Hub Export/Copy (`CP-0057`):**
  - Replaced the static CLI block in `/settings` with an interactive `OperatorReferencePanel` (`apps/web/src/app/settings/operator-reference-panel.tsx`) featuring 1-click Copy on all 14 Headless Local CLI commands (including `snapshot` & `mcp-call`), Show All toggle, and 1-click Copy on local API endpoints (`/api/mcp`, `/api/health`, `/api/activity/export?format=csv`, `/api/backups/export`).
  - Upgraded `/projects` (`apps/web/src/app/projects/projects-client.tsx`) with 1-click **Export JSON** for the filtered projects catalog and 1-click **Copy ID** on each project card.
- **Post-MVP Headless CLI `snapshot` Subcommand & Live MCP `ping` + Snapshot Smoke Checks (`CP-0056`):**
  - Added `snapshot` subcommand to `scripts/mintaai-cli.mjs` (14 CLI commands total) streaming the secret-redacted workspace JSON snapshot from `/api/backups/export` to stdout.
  - Expanded `scripts/smoke-e2e.mjs` (`npx pnpm smoke`) to verify live `GET /api/backups/export` secret-redacted JSON snapshot output and live MCP JSON-RPC 2.0 `ping` liveness.
- **Post-MVP Overview Control-Plane Quick Backup & Markdown Summary Export (`CP-0055`):**
  - Added `OverviewQuickActions` (`apps/web/src/components/overview/overview-quick-actions.tsx`) to the Workspace Overview (`/`) header with 1-click **Quick Backup** (triggers `POST /api/backups` online WAL `VACUUM INTO` snapshot with inline confirmation) and 1-click **Export MD** (downloads a Markdown executive summary of all Control-Plane KPIs and per-project task/note stats).
  - Synced `README.md`, `docs/development/PROGRESS.md`, and `docs/development/HANDOVER.md` with the verified **53/53 Vitest tests** and `CP-0055` baseline.
- **Post-MVP MCP `ping` Protocol Support & MCP/Integrations Integration Test Suite (`CP-0054`):**
  - Added standard MCP JSON-RPC 2.0 `ping` liveness handler (`method === "ping"` -> `{}`) in `AgentRuntimeService.handleMcpRequest` (`packages/core/src/agent-runtime.service.ts`).
  - Added `packages/core/src/__tests__/phase7-mcp-and-integrations.integration.test.ts` verifying `initialize`, `ping`, `-32600` invalid envelope, `-32601` unknown method, `-32000` unknown tool, and `WorkflowService.getIntegrationsOverview()` live status transitions, bringing the monorepo Vitest suite to **53/53 passing**.
- **Post-MVP Project Detail Header & Repository 1-Click Quick-Copy Actions (`CP-0053`):**
  - Enhanced `ProjectDetailClient` (`apps/web/src/app/projects/[id]/project-detail-client.tsx`) with 1-click **Copy ID**, **Copy CLI Cmd** (`npx pnpm cli context <id>`), and **Copy Path** (when `localWorkspacePath` is set) actions in the project header, plus a 1-click **Copy Path** action on every associated repository card.
- **Post-MVP HTTP Security Headers Hardening & Live Smoke Assertion (`CP-0052`):**
  - Hardened `apps/web/next.config.ts` with `poweredByHeader: false` and strict HTTP security headers across `/:path*` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`).
  - Added live HTTP security header assertions to `scripts/smoke-e2e.mjs` (`npx pnpm smoke`).
- **Post-MVP Project Detail 1-Click Context Quick-Copy Bar (`CP-0051`):**
  - Added `ProjectContextQuickCopy` (`apps/web/src/app/projects/[id]/project-context-quick-copy.tsx`) inside `/projects/[id]` (`Agent Context & Skills` card) for 1-click clipboard copy of **AGENTS.md**, **Context JSON**, and **Zed Handover MD** directly from the project overview.
- **Post-MVP App Router Skeleton Loader & Milestone Full Verification Audit (`CP-0050`):**
  - Added Catppuccin Mocha `apps/web/src/app/loading.tsx` App Router skeleton shimmer for smooth route transitions.
  - Completed fresh full-monorepo verification audit (**51/51** Vitest tests, **0** lint/typecheck/build warnings, **0** shell-invocation security hits in `apps/` & `packages/`, **21/21** live HTTP E2E SSR routes + enriched REST APIs + live `/api/backups` & verify + 8-tool MCP + Headless CLI).
- **Post-MVP Custom 404/Error Recovery Views & Sidebar Runtime Status Pill (`CP-0049`):**
  - Added Catppuccin Mocha `apps/web/src/app/not-found.tsx` (custom 404 with quick return to Overview & Projects) and `apps/web/src/app/error.tsx` (client Error Boundary with 1-click **Try Again** recovery).
  - Added a compact local-first runtime status pill (`127.0.0.1 · WAL · 8 MCP` linking to `/integrations`) in the `Sidebar` footer (`apps/web/src/components/shell/sidebar.tsx`).
- **Post-MVP Live HTTP Backup, Integrity & Telemetry Smoke Expansion (`CP-0048`):**
  - Expanded `scripts/smoke-e2e.mjs` (`npx pnpm smoke`) with isolated `MINTAAI_BACKUP_DIR` to verify enriched `GET /api/health` (`journalMode: "wal"`, `mcpTools: 8`, live project count), `GET /api/integrations/status`, and live `POST /api/backups` (`VACUUM INTO`) + `POST /api/backups/verify` (`PRAGMA integrity_check === "ok"`) end-to-end.
- **Post-MVP Enriched `/api/health` Runtime Telemetry & Global Search Specifications + Task Code Support (`CP-0047`):**
  - Enriched `GET /api/health` (`apps/web/src/app/api/health/route.ts`) with live SQLite `journalMode` (`PRAGMA journal_mode`), `uptimeSeconds`, and entity counts (`projects`, `tasks`, `memories`, `mcpTools: 8`).
  - Expanded `GET /api/search` and `Ctrl+K` `CommandPalette` (`apps/web/src/components/shell/command-palette.tsx`) to search Specifications (PRD/ADR/Architecture docs under a new `Specifications` result group) and match task codes (`TASK-XXXX`) directly.
- **Post-MVP Knowledge Hub KPI Strip & Knowledge Bundle JSON Export (`CP-0046`):**
  - Upgraded `/knowledge` (`KnowledgeWorkspaceClient`) with a 4-card Knowledge Hub KPI Strip (`Obsidian Vault`, `Indexed Notes (FTS5)`, `Persistent Memories`, `Trusted Memory Rate`) and 1-click **Export JSON** downloading the project's vault mapping, notes catalog, and persistent memories.
- **Post-MVP Shared OWASP CSV Utility + Unit Tests & Batch Backup Verification (`CP-0045`):**
  - Extracted `escapeCsvCell` (RFC-4180 + OWASP CSV formula-injection mitigation) into `@mintaai/shared` (`packages/shared/src/csv.ts`) with 4 unit tests in `packages/shared/src/__tests__/csv.test.ts` (bringing monorepo Vitest suite to **51/51 passing**) and wired `/api/activity/export` to use it.
  - Upgraded `/settings` `BackupPanel` (`apps/web/src/app/settings/backup-panel.tsx`) with a total backup count & storage size badge, 1-click **Verify All** batch `PRAGMA integrity_check`, and **Show all / Show fewer** pagination toggle.
- **Post-MVP Activity Audit Telemetry KPI Strip & 1-Click Clear Filters (`CP-0044`):**
  - Upgraded `/activity` (`ActivityClient`) with an interactive 4-card Audit Telemetry KPI Strip (`Total Events`, `User Actions`, `Agent Actions`, `System Events`) where clicking any card filters the timeline by actor, plus a live filtered count bar with 1-click **Clear filters**.
- **Post-MVP CSV Formula-Injection Hardening & CLI `mcp-call` Subcommand (`CP-0043`):**
  - Hardened `/api/activity/export` (`csvCell`) against spreadsheet formula injection (OWASP CSV Injection mitigation prefixing leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`) before RFC-4180 quoting.
  - Extended Headless Local CLI (`scripts/mintaai-cli.mjs`) with `mcp-call <toolName> [jsonArgs]` (13 total CLI commands) and added live CLI `mcp-call mintaai_get_project_context` verification to `scripts/smoke-e2e.mjs`.
- **Post-MVP Settings Shortcuts Reference & README Sync (`CP-0042`):**
  - Added `Ctrl + B` (Toggle Sidebar Collapse) and `?` (Keyboard Shortcuts & Quick Jump) to `/settings` Operator Shortcuts & Local CLI Reference, and synced `README.md` with the latest verified baseline (**47/47 Vitest tests**, **21/21 live smoke checks**, GitHub Actions CI, `CP-0001..CP-0042`).
- **Post-MVP Global `?` Keyboard Shortcuts Help Modal & Quick Jump Routes (`CP-0041`):**
  - Added `ShortcutsModal` (`apps/web/src/components/shell/shortcuts-modal.tsx`) and wired `?` keyboard toggle + top-bar keyboard icon trigger inside `AppShell` (`apps/web/src/components/shell/app-shell.tsx`), surfacing all operator shortcuts (`Ctrl+K`, `Ctrl+B`, `?`, `Esc`) and 1-click Quick Jump Routes.
- **Post-MVP Interactive Integrations Health Dashboard, Live Refresh & Zed MCP Copy (`CP-0040`):**
  - Upgraded `/integrations` (`IntegrationsClient`) with a 4-card Runtime Health KPI Strip (`Healthy / Configured`, `Needs Attention`, `Live MCP Tools (8)`, `SQLite WAL Backups`), live `/api/integrations/status` refresh without page reload, status filter pills (`All`, `Healthy`, `Needs Attention`), 1-click **Copy Zed MCP Config**, and **Export JSON** diagnostics download.
- **Post-MVP Project Context Packet & MCP Tool Registry Integration Test (`CP-0039`):**
  - Added `packages/core/src/__tests__/phase7-context-packet.integration.test.ts` verifying `AgentRuntimeService.getProjectContextPacket` (trusted memory + enabled skill filtering, next task recommendation, in-progress tasks) and live MCP JSON-RPC `tools/list` (all 8 tools) + `tools/call` for `mintaai_get_project_context` (including unknown-project error handling), bringing the Vitest suite to **47/47 passing**.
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

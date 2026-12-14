---
id: dev-progress
title: MintaAI Development Progress
type: progress
status: active
updated: 2026-12-14T01:05:00Z
---

# MintaAI — Development Progress

- **Current Release:** **`v1.0.1` (Published Latest on `main`)** — Shipped `v1.0.0` (PR #1, `75ad93e`) with Split-Pane Free Chat Workspace, Local Folder Picker CRUD, Specs consolidation, English UI standardization, and security hardening (`8fbf2ac`), followed by `v1.0.1` (PR #2–#6, `10faab0`) with modernized `README.md`, complete English `docs/USER-GUIDE.md`, and versioned `CHANGELOG.md`.
- **Default Production Branch (`main`):** `10faab0` (tag `v1.0.1`, default branch on GitHub).
- **Active Integration Branch:** `develop` (synced with `main`).
- **Verified Baseline (`v1.0.1`):** `71` Next.js 16.5.1 routes (`61` API + `10` pages), `195/195` Vitest tests across `32` files, `24` live MCP tools, `22` Headless CLI commands, `6` project-local Agent Skills (`skills/mintaai-*`), and `19` SQLite tables + `knowledge_notes_fts` (FTS5).

## Completed Milestones

- [x] **Phase 0 (`CP-0001..CP-0002`):** Specs, architecture, ADRs, Hallmark `DESIGN.md`, `SECURITY.md`, tracking docs.
- [x] **Phase 1 (`CP-0003`, `53b206d`):** 4-package `pnpm` monorepo, Catppuccin Mocha App Shell, SQLite WAL + Drizzle, Project Hub, Git detector, Activity timeline, Settings.
- [x] **Phase 2 (`CP-0004`, `6c3467a`):** OpenAI-compatible AI Providers, 14-type Specification Manager, AI Product Planner, and Chat Workspace.
- [x] **Phase 3 (`CP-0005`, `6fd5415`):** Obsidian Vault sync (excluding `.obsidian`/`.git`/`.env`), SQLite FTS5 search + `obsidian://` deep links, atomic note writing, 9-category Persistent Memory.
- [x] **Phase 4 (`CP-0006`, `d81badf`):** Milestones, Tasks, DAG dependency cycle rejection (`409`), single-owner claim/release locks, deterministic next-task recommendation, Board/Backlog UI.
- [x] **Phase 5 (`CP-0007`, `46d5aa1`):** Live MCP JSON-RPC 2.0 server (`/api/mcp`), Agent Sessions, Skills Registry + `.agents/skills/<slug>/SKILL.md` export, Verification Evidence Ledger, Zed Handover Packet generator.
- [x] **Phase 6 (`CP-0008`, `e8e02f6`):** Persistent Workflow Runs, Git Checkpoint Ledger, Live Integrations Hub (`/integrations`, `/projects/[id]/workflow`).
- [x] **Phase 7 (`CP-0009..CP-0010`, `4c5a6c0`, `85fe489`):** Online WAL-safe SQLite Backup (`VACUUM INTO`), secret-redacted JSON snapshot export, full security audit, and release docs.
- [x] **Post-MVP Polish (`CP-0011..CP-0069`):**
  - `CP-0011` (`55994ae`): Upgraded Control-Plane Overview KPIs (`/`) & Live `Ctrl+K` Global Search (`/api/search`).
  - `CP-0012` (`7f675f5`): Project `AGENTS.md` Generator & Atomic Workspace Exporter (`/api/projects/[id]/agents-md`).
  - `CP-0013` (`235dc88`): SQLite Backup Integrity Verification (`PRAGMA integrity_check`, `/api/backups/verify`) & DAG Task Change-Impact Analyzer (`/api/tasks/[taskId]/impact`).
  - `CP-0014` (`147ab02`): 7th live MCP tool (`mintaai_analyze_impact`) & Task Change-Impact UI panel in `/projects/[id]/tasks`.
  - `CP-0015` (`40ca46e`): Zero-dependency Headless Local CLI (`scripts/mintaai-cli.mjs`, `npx pnpm cli`) & README sync.
  - `CP-0016` (`82a1d39`): Full 46/46 monorepo Vitest suite verification & tracking docs sync.
  - `CP-0017` (`9cf7e87`): 8th live MCP tool (`mintaai_get_project_context`), `/api/projects/[id]/context`, and 4-stat Task Velocity strip.
  - `CP-0018` (`e5e1ef8`): Live 4-card Control-Plane Summary Strip on `/projects/[id]` + full live HTTP E2E verification.
  - `CP-0019` (`af24d2a`): Activity audit trail text/actor filtering & RFC-4180 CSV/JSON export (`/api/activity/export`).
  - `CP-0020` (`ac17039`): Operator Shortcuts & Local CLI Reference card in `/settings`, fresh shell-free security audit, and release docs sync.
  - `CP-0021` (`2eb333e`): Integrations diagnostics alignment reporting all 8 live MCP tools and direct `/settings` & `/agents` links.
  - `CP-0022` (`6910da3`): Knowledge Hub SSR `?q=<query>` deep-link hydration and auto-focus Search tab from `Ctrl+K` Global Search.
  - `CP-0023` (`25b5c38`): Verification Evidence 4-card Health KPI Strip, status/kind/text filters, JSON export, and Zed MCP config copy button.
  - `CP-0024` (`408ecb6`): Project Detail SSR Obsidian Vault sync & Verification Ledger status strip with 1-click section jump links.
  - `CP-0025` (`d73786e`): Fresh 46/46 monorepo Vitest verification & tracking docs sync.
  - `CP-0026` (`9f30d49`): Workflow & Checkpoint 4-card KPI strip, run/checkpoint filters, 1-click SHA copy, and Ledger JSON export.
  - `CP-0027` (`f339830`): Project Memory 4-card Trust KPI strip, category/verification filters, Copy Markdown, and Export JSON.
  - `CP-0028` (`c9de840`): Specifications live search, status filter pills, 1-click Copy Markdown, and per-spec `.md` download.
  - `CP-0029` (`742dbfb`): Projects Hub live search and 1-click module jump links (`Tasks`, `Specs`, `Vault`, `Memory`, `Evidence`, `Workflow`) on project cards.
  - `CP-0030` (`e4d4583`): Interactive MCP Tool Playground (`tools/call`) for all 8 live MCP tools + 1-click Copy JSON & Copy `AGENTS.md` in `/agents`.
  - `CP-0031` (`11d4b65`): Extended Headless Local CLI (`scripts/mintaai-cli.mjs`) with `handover`, `evidence`, and `checkpoints` subcommands.
  - `CP-0032` (`0c5e475`): Updated `README.md` implemented stack/metrics & `/settings` Operator CLI Reference card.
  - `CP-0033` (`6ced331`): Upgraded `/planner` with Draft Copy/Download `.md`, Chat Thread search, and Conversation Transcript Markdown export.
  - `CP-0034` (`7e8774b`): Added automated `npx pnpm smoke` live HTTP E2E verifier (`scripts/smoke-e2e.mjs`) and fixed `/projects/[id]/specs` & `/projects/[id]/vault` route handling.
  - `CP-0035` (`a4eedd9`): Expanded `npx pnpm smoke` to verify all 21 SSR routes, REST APIs, 8-tool MCP JSON-RPC, and live `mintaai-cli.mjs` commands end-to-end.
  - `CP-0036` (`270feac`): Added GitHub Actions CI workflow (`.github/workflows/ci.yml`) executing lint, typecheck, Vitest, build, and live smoke checks on `develop` and `main`.
  - `CP-0037` (`94d1c2d`): Upgraded `/agents` with live search & status filter pills for Agent Sessions plus skill search and 1-click Copy `SKILL.md`.
  - `CP-0038` (`acd2cf0`): Upgraded `/projects/[id]/tasks` with live search, priority filter, Blocked-Only DAG toggle, and filtered Task Graph JSON export.
  - `CP-0039` (`f68ff09`): Added `phase7-context-packet.integration.test.ts` verifying `getProjectContextPacket` filtering and all 8 MCP tools (`tools/list` + `tools/call`), bringing Vitest suite to **47/47 passing**.
  - `CP-0040` (`fa807cd`): Upgraded `/integrations` (`IntegrationsClient`) with 4-card Runtime Health KPI Strip, live `/api/integrations/status` refresh, status filters, 1-click Copy Zed MCP Config, and Export Diagnostics JSON.
  - `CP-0041` (`742bb9b`): Added `?` Keyboard Shortcuts Help Modal & Quick Jump Routes in `AppShell`.
  - `CP-0042` (`9277fd8`): Updated `/settings` Operator Shortcuts card (`Ctrl+B`, `?`) and synced `README.md` with latest verified baseline (`47/47` tests, `21/21` smoke checks, CI).
  - `CP-0043` (`9c4f32b`): Hardened `/api/activity/export` CSV cells against OWASP formula injection, added `mcp-call <toolName> [jsonArgs]` to `scripts/mintaai-cli.mjs` (13 CLI commands), and verified live CLI `mcp-call` in `scripts/smoke-e2e.mjs`.
  - `CP-0044` (`b71b45a`): Upgraded `/activity` (`ActivityClient`) with an interactive 4-card Audit Telemetry KPI Strip (`Total`, `User`, `Agent`, `System`) and 1-click **Clear filters**.
  - `CP-0045` (`15cab6d`): Extracted `escapeCsvCell` into `@mintaai/shared` with 4 unit tests (**51/51 passing**), and added storage summary badge, **Verify All** batch integrity check, and Show All toggle in `/settings` `BackupPanel`.
  - `CP-0046` (`50b557a`): Upgraded `/knowledge` (`KnowledgeWorkspaceClient`) with a 4-card Knowledge Hub KPI Strip and 1-click **Export JSON** bundle download.
  - `CP-0047` (`2a04579`): Enriched `GET /api/health` with live SQLite `journalMode`, `uptimeSeconds`, and entity counts; expanded `GET /api/search` & `Ctrl+K` `CommandPalette` to search Specifications and task codes (`TASK-XXXX`).
  - `CP-0048` (`a071b62`): Expanded `scripts/smoke-e2e.mjs` with isolated `MINTAAI_BACKUP_DIR` to verify live `/api/health` WAL telemetry, `/api/integrations/status`, and `POST /api/backups` + `POST /api/backups/verify` end-to-end.
  - `CP-0049` (`0d6c728`): Added Catppuccin Mocha `not-found.tsx` & `error.tsx` recovery views and a live `127.0.0.1 · WAL · 8 MCP` runtime pill in the `Sidebar` footer.
  - `CP-0050` (`54a89d7`): Added Catppuccin Mocha `loading.tsx` route skeleton and completed fresh full-monorepo audit (**51/51** Vitest tests, **0** lint/typecheck/build warnings, **0** shell security hits, **21/21** live HTTP E2E smoke checks).
  - `CP-0051` (`44570fb`): Added 1-click **Copy AGENTS.md**, **Context JSON**, and **Handover MD** quick-copy bar (`ProjectContextQuickCopy`) on `/projects/[id]`.
  - `CP-0052` (`a8e6be4`): Hardened `apps/web/next.config.ts` with `poweredByHeader: false` + 6 strict HTTP security headers (`nosniff`, `DENY`, `no-referrer`, `Permissions-Policy`, `COOP`, `CORP`) and verified live in `scripts/smoke-e2e.mjs`.
  - `CP-0053` (`8642fd2`): Enhanced `/projects/[id]` (`ProjectDetailClient`) with 1-click **Copy ID**, **Copy CLI Cmd**, and **Copy Path** buttons in the header plus 1-click **Copy Path** on every associated repository card.
  - `CP-0054` (`86a0a32`): Added MCP JSON-RPC 2.0 `ping` handler in `AgentRuntimeService` and added `phase7-mcp-and-integrations.integration.test.ts` verifying MCP edge cases (`initialize`, `ping`, `-32600`, `-32601`, `-32000`) & `WorkflowService.getIntegrationsOverview()` (**53/53 Vitest tests passing**).
  - `CP-0055` (`06a5fbb`): Added `OverviewQuickActions` on `/` (`Quick Backup` via `POST /api/backups` + `Export MD` workspace summary download) and synced `README.md`.
  - `CP-0056` (`7b01be0`): Added `snapshot` subcommand to `scripts/mintaai-cli.mjs` (14 CLI commands) and added live `/api/backups/export` + MCP `ping` assertions to `scripts/smoke-e2e.mjs`.
  - `CP-0057` (`a2a2652`): Replaced static `/settings` CLI block with interactive `OperatorReferencePanel` (1-click Copy on all 14 CLI commands + API endpoints) and added **Export JSON** + per-card **Copy ID** to `/projects`.
  - `CP-0058` (`faadb7d`): Added `G + Key` two-key chord quick-jump navigation (`G O`, `G P`, `G L`, `G K`, `G A`, `G T`, `G I`, `G S`) in `AppShell` and displayed chord badges in `ShortcutsModal`.
  - `CP-0059` (`c086207`): Added `Quick Actions` group in `Ctrl+K` `CommandPalette` (Create New Project, Create SQLite WAL Backup, Download Activity CSV, Download Redacted JSON Snapshot).
  - `CP-0060` (`42e7e8c`): Completed fresh milestone full-monorepo audit (**53/53** Vitest tests, **0** unsafe shell-invocation hits, **0** lint/typecheck/build warnings, **21/21** live smoke checks) and synced `README.md`.
  - `CP-0061` (`a9e98e1`): Added 1-click AI Provider Quick Presets (Ollama, LM Studio, OpenRouter, OpenAI, Gemini Compat) and non-destructive **Enable / Disable** provider toggles in `/settings` (`SettingsClient`).
  - `CP-0062` (`ffdccfa`): Expanded `GET /api/health` counts (`specifications`, `knowledgeNotes`, `evidenceRuns`, `checkpoints`, `skills`) and verified both expanded `/api/health` telemetry and `GET /api/mcp` discovery in `scripts/smoke-e2e.mjs`.
  - `CP-0063` (`e75362f`): Added 1-click **Ping MCP** latency probe (`POST /api/mcp` `ping`) and live SQLite WAL entity telemetry strip in `/integrations` (`IntegrationsClient`).
  - `CP-0064` (`ccec2ba`): Added 1-click **MD** Markdown checklist export (with task codes, priorities, claim owners, and DAG blockers) to `/projects/[id]/tasks` (`ProjectTasksClient`).
  - `CP-0065` (`5885dc6`): Added 1-click **Export MD** Markdown report exports to `/projects/[id]/evidence` (`ProjectEvidenceClient`) and `/projects/[id]/workflow` (`ProjectWorkflowClient`).
  - `CP-0066` (`8466313`): Hardened & exported `buildSafeFtsQuery` in `@mintaai/database` (control-byte stripping, FTS5 syntax stripping, 16-token fan-out cap) with 5 unit tests (`fts-query.test.ts`, bringing Vitest suite to **58/58 passing**).
  - `CP-0067` (`4f9bef5`): Completed 1-click Markdown export parity across `/knowledge` (`Export MD` Knowledge & Memory Brief), `/projects/[id]/memory` (`Export MD`), and `/projects/[id]/specs` (`Export Bundle MD`).
  - `CP-0068` (`fa529c9`): Added end-to-end real SQLite FTS5 hostile-input security integration tests (`phase7-fts5-security.integration.test.ts`) and shared ULID/timestamp unit tests (`ids.test.ts`), bringing Vitest suite to **63/63 passing** across 23 test files.
  - `CP-0069` (`8952292`): Added `specs <projectId> [docType]` and `tasks <projectId> [status]` subcommands to `scripts/mintaai-cli.mjs` (16 CLI commands total), updated `/settings` `OperatorReferencePanel`, verified live in `scripts/smoke-e2e.mjs`, and synced `README.md`.
- [x] **Cross-Device Linux Resume & Hardening (`CP-0070..CP-0071`):**
  - `CP-0070` (`e523b7a`): Resumed on Fedora 45 Linux (`x86_64`), hardened cross-platform path/DB/Git/frontmatter security, added local-only Host/Origin CSRF proxy (`apps/web/src/proxy.ts`) + strict `Content-Security-Policy` + 80 `@mintaai/web` Vitest tests (fixing root `pnpm test` CI -> **157/157 tests across 26 files**), remediated all 1,066 undefined Hallmark CSS variables / 33 tracked-caps / eyebrows / ARIA / Windows placeholders, upgraded MCP JSON-RPC 2.0 from 8 -> **13 live tools** + `notifications/initialized` (`202`) + configurable `MINTAAI_URL`, implemented verified human-in-the-loop WAL Backup Restore (`POST /api/backups/restore` + pre-restore safety backup + `resetServices` + UI), added `.env.example`, `.nvmrc`, and 5 project-local `skills/mintaai-*/SKILL.md`, and verified 62-route build + 21/21 SSR + CSRF/CSP/13-MCP/restore/CLI smoke.
  - `CP-0071` (`010e416`): Synchronized `ROADMAP.md`, `TASKS.md`, `PROGRESS.md`, `HANDOVER.md`, `CHECKPOINTS.md`, `AGENT-REGISTRY.md`, `AGENT-ACTIVITY.md`, `CHANGELOG.md`, `README.md`, and `.mintaai/state.json`.
- [x] **Phase 8 — Post-v0.1 MCP, CLI & API Route Test Expansion (`CP-0072..CP-0087`):**
  - `CP-0072` (`f43e6ce`): Expanded live MCP JSON-RPC 2.0 server from 13 -> **16 tools** (`mintaai_list_checkpoints`, `mintaai_record_checkpoint`, `mintaai_list_memories`) and Headless CLI from 16 -> **19 commands** (`backups`, `backup-restore <file> --confirm`, `skills [projectId]`), updated UI & smoke suite.
  - `CP-0073` (`ae556d8`): Expanded live MCP JSON-RPC 2.0 server from 16 -> **20 tools** (`mintaai_create_memory`, `mintaai_list_workflows`, `mintaai_create_workflow`, `mintaai_update_workflow`), added live Next.js Route Handler integration tests (`apps/web/src/__tests__/api-routes.test.ts` — 160/160 Vitest across 27 files), updated sidebar/settings/playground UI & 20-tool E2E smoke.
  - `CP-0074` (`e7a6754`): Synchronized continuity docs (`TASKS.md`, `ROADMAP.md`, `PROGRESS.md`, `HANDOVER.md`, `CHECKPOINTS.md`, `AGENT-ACTIVITY.md`, `CHANGELOG.md`, `README.md`, `.mintaai/state.json`) with `CP-0072..CP-0073`.
  - `CP-0075` (`e8de2c7`): Fixed `GET /api/projects` to accept `includeArchived=1`, added full subprocess Headless CLI suite (`apps/web/src/__tests__/headless-cli.test.ts`), and expanded `api-routes.test.ts` (5 live SQLite integration tests — **166/166 Vitest across 28 files**).
  - `CP-0076` (`d75cb3a`): Expanded live MCP JSON-RPC 2.0 server from 20 -> **24 tools** (`mintaai_create_task`, `mintaai_release_task`, `mintaai_list_evidence`, `mintaai_list_skills`), expanded Headless CLI from 19 -> **20 commands** (`workflows <projectId>`), updated Sidebar (`24 MCP`), Operator Reference Panel, MCP Playground, 5 Vitest suites, and E2E smoke.
  - `CP-0077` (`c3959f6`): Synchronized all 9 continuity docs with `CP-0075..CP-0076`.
  - `CP-0078` (`9c55f82`): Fixed hardcoded `8` MCP count & static Zed MCP URL on `/integrations`, added `role="alert"` error banners and `aria-label` accessibility on `/projects/[id]/workflow`, and expanded `api-routes.test.ts` to 8 tests (specs, approval, evidence, `AGENTS.md`, OWASP CSV escaping, task claim/release, DAG cycle `409`, impact — **169/169 Vitest across 28 files**).
  - `CP-0079` (`13a8057`): Wired dynamic `getMcpEndpointUrl()` into `/agents` (`AgentsHubClient`), normalized Hallmark `capitalize` badge styling, and added `apps/web/src/__tests__/api-routes-extended.test.ts` covering `/api/memory`, `/api/agents/sessions`, `/api/projects/[id]/milestones`, `/api/projects/[id]/context`, `/api/projects/[id]/zed/handover`, `/api/integrations/status`, `/api/settings`, `/api/backups/verify`, and `/api/backups/export` (**173/173 Vitest across 29 files**).
  - `CP-0080` (`985d3a8`): Synchronized all 9 continuity docs with `CP-0078..CP-0079`.
  - `CP-0081` (`ef01e3c`): Fixed `KnowledgeService.createNoteInVault` subfolder creation inside validated `vaultRootPath`, hardened `ProjectEvidenceClient` with `role="alert"` error banner, 5 `aria-label` attributes, `62 routes` placeholder & `capitalize` badges, and added `api-routes-providers-vault.test.ts` (**177/177 Vitest across 30 files**).
  - `CP-0082` (`0a72a84`): Eliminated remaining CSS `uppercase` pill badges across `project-tasks-client.tsx` & `project-workflow-client.tsx` (zero CSS `uppercase` pill badges left in `apps/web/src/components/`), and added `api-routes-repositories-restore-search.test.ts` (**181/181 Vitest across 31 files**).
  - `CP-0083` (`16bf93f`): Completed **100% (52/52) Next.js API route handler integration coverage** by adding `api-routes-ai-planner-chat.test.ts` testing `/api/providers/[id]/test`, `/api/planner/generate`, `/api/planner/approve`, and `/api/chat/threads/[threadId]/messages` against an isolated loopback OpenAI-compatible mock server (**184/184 Vitest across 32 files**).
  - `CP-0084` (`467f85e`): Synchronized all 9 continuity docs with `CP-0081..CP-0083`.
  - `CP-0085` (`378b720`): Added `role="alert"`/`role="status"` banners, form `aria-label` attributes, and explicit API error surfacing across 6 workspace clients (`ProjectMemoryClient`, `KnowledgeWorkspaceClient`, `AgentsHubClient`, `ProjectTasksClient`, `IntegrationsClient`, `ActivityClient`).
  - `CP-0086` (`ff1056c`): Expanded Headless CLI to **22 commands** (`memories [projectId] [category]`, `sessions [projectId] [status]`), hardened `ProjectContextQuickCopy` & `BackupPanel` alert roles, updated `OperatorReferencePanel`, `headless-cli.test.ts`, and live `smoke-e2e.mjs`.
  - `CP-0087` (`6717a31`): Final continuity docs sync across all 9 files for `CP-0085..CP-0086` (pushed to `origin/develop`).
  - `CP-0088`: Removed `.github/workflows/ci.yml` per user request (local-only verification gates), marked `CD-008` complete, and cleaned up stale duplicate `P8-008` backlog entry.

## Next Action

- Await explicit user approval to create/merge `main` from `develop` and tag `v0.1.0` (`REL-001`), or execute any follow-up enhancements requested after UAT.

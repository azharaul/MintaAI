# MintaAI

> **Build with context.**

**Current Status:** Phases 0–8 + Unified Grill-Me AI Planner Studio, Split-Pane Free Chat Workspace, In-App Folder Picker CRUD, Consolidated Specs & UI/UX Studio, Workspace Bootstrapper, English UI Standardization & Security Hardening Complete & Verified on `develop`. Full local-first monorepo with Next.js 16.5.1 (71 routes: 61 API routes + 10 app pages + local-only CSRF/Host Proxy), SQLite WAL + FTS5, OpenAI-compatible AI Planner & Grill-Me Discovery Studio (multi-file spec bundle review, conversational AI revisions, end-to-end Cancel + Prompt Rollback HTTP `499`, and 1-click Workspace Bootstrapper), Full Split-Pane Free Chat Workspace (Active/Archived threads, Rename/Archive/Delete menu, Edit & Regenerate history pruning, Safe Markdown preview), Obsidian Vault auto-creation & sync, DAG Task Management & Change-Impact Analyzer, live 24-tool MCP JSON-RPC 2.0 server (`notifications/initialized` `202`, configurable `MINTAAI_URL`), 6 Project-Local Agent Skills (`skills/mintaai-*`), Project `AGENTS.md` Generator, Verification Evidence, Persistent Workflows, In-App Local Folder Picker with CRUD & `realpath` protection, Online WAL Backup + Integrity Verification + Verified Restore (`POST /api/backups/restore`), Activity CSV/JSON Export, Live `Ctrl+K` Command Palette, `G + Key` Quick-Jump Navigation, `?` Keyboard Shortcuts Modal, Interactive Integrations Health Dashboard, Strict CSP & HTTP Security Headers, hardened Path/UNC/NTFS-ADS/Symlink & Cloud-Metadata SSRF guards, `.env.example` / `.nvmrc`, Vitest Suite (195/195 tests across 32 files), Live 21-Route E2E Smoke Suite (`pnpm smoke`), and 22-Command Headless Local CLI (`pnpm cli`).

## Quick Start

> 📖 **Panduan Penggunaan Lengkap (Bahasa Indonesia):** Lihat [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md) untuk tutorial langkah demi langkah mulai dari instalasi, setup AI Provider, AI Planner Studio (Grill-Me), manajemen task DAG, integrasi Zed MCP (24 tools), backup/restore, hingga referensi CLI & shortcuts.

```bash
# Install dependencies
npx pnpm install

# Run development server (localhost only: http://127.0.0.1:3000)
npx pnpm dev

# Quality & Verification Suite
npx pnpm lint
npx pnpm typecheck
npx pnpm test
npx pnpm build
npx pnpm smoke

# Headless Local CLI (while server is running on http://127.0.0.1:3000)
npx pnpm cli --help
npx pnpm cli health
npx pnpm cli mcp-tools
npx pnpm cli backup
```

### Connecting Zed via MCP

Add MintaAI's live JSON-RPC 2.0 MCP endpoint to your Zed `settings.json`:

```json
{
  "context_servers": {
    "mintaai": {
      "url": "http://127.0.0.1:3000/api/mcp"
    }
  }
}
```

## Overview

MintaAI is a local-first personal AI development workspace that connects spec-driven product planning, project and task management, persistent knowledge management, context engineering, and AI coding agent orchestration.

Designed as a single-user development control center (desktop-first local web application, Windows primary with Linux/macOS support where practical), MintaAI keeps project specifications, architectural decisions, tasks, verification evidence, and reusable technical knowledge organized locally and accessible to compatible coding agents through standard protocols.

## Problem Statement

AI-assisted software development frequently suffers from fragmented context:

- Requirements, architecture decisions, and task status drift across chat transcripts, ad-hoc notes, and code comments.
- Switching sessions or coding agents causes context loss and repeated rediscovery of project rules and history.
- Agents lack deterministic, verifiable workflows for claiming tasks, validating acceptance criteria, and recording testing evidence.
- Cloud-only AI tools risk vendor lock-in and unnecessary exposure of local repositories or personal knowledge.

MintaAI addresses these gaps by providing a structured, local-first control plane that preserves durable project context across sessions, tools, and AI models.

## Product Vision

MintaAI acts as the central control plane for personal AI-assisted software development. Rather than replacing coding editors or building a proprietary coding agent runtime during the MVP, MintaAI coordinates existing tools and supplies them with a persistent, structured source of project context.

MintaAI is **Zed-first, but agent-agnostic and model-agnostic**—prioritizing native Zed Agent workflows without locking the user into any single coding agent or AI provider.

## Core Principles

- **Personal-first:** Built strictly for single-user personal workflows—no billing, multi-tenancy, team administration, or marketing bloat.
- **Local-first:** All project data is stored locally by default (SQLite + human-readable Markdown/YAML) with offline capability for non-inference features and no silent uploads.
- **Agent-agnostic:** Integrates with coding agents through standard interfaces (MCP, Agent Skills, CLI/local API) rather than undocumented editor internals.
- **Model-agnostic:** Supports configurable AI providers and custom OpenAI-compatible endpoints without hardcoded providers or models.
- **Spec-driven Development:** Implementation follows approved requirements, architecture decisions, tasks, and explicit acceptance criteria.
- **Human-in-the-loop:** High-impact decisions, document approvals, and destructive actions remain under explicit user control.
- **Extensible Architecture:** Clean extension points for future orchestration without premature complexity.
- **Simplicity:** Modular monolith architecture in a shared TypeScript codebase.

## Ecosystem Distinction

MintaAI is designed to work alongside specialized tools rather than replace them:

| Tool / Layer           | Role in the Ecosystem                       | Relationship to MintaAI                                                                                                                                                                            |
| ---------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MintaAI**            | Development Control Center                  | Owns structured project state, specs, tasks, workflow state, verification evidence, and context assembly.                                                                                          |
| **Obsidian**           | Knowledge Management & Second Brain         | Stores portable Markdown/YAML notes and long-term project knowledge; MintaAI synchronizes and indexes permitted vault folders safely.                                                              |
| **Zed**                | Primary Coding & Implementation Environment | Executes code edits, terminal commands, and agent sessions; connects to MintaAI via MCP and Agent Skills.                                                                                          |
| **Superpowers**        | Software Engineering Methodology            | Provides structured engineering workflows (planning, TDD, debugging, review, verification). Used as a development methodology and optional compatibility layer—not a mandatory runtime dependency. |
| **MCP & Agent Skills** | Integration & Workflow Protocol             | Standard transport (MCP) and agent instructions (`AGENTS.md`, Skills) that bridge MintaAI with Zed and other compatible coding agents.                                                             |
| **Git**                | Source Code Version Control                 | Authoritative history for source code and verified development checkpoints.                                                                                                                        |

## System Architecture

MintaAI separates control-plane state, human-readable knowledge, and agent execution:

```mermaid
flowchart TD
    U["User"] --> UI["Presentation Layer (Dashboard, AI Planner, Specs, Task Board)"]
    UI --> CE["Core Engine (Project, Spec, Context, Memory, Workflow, Verification, Integration)"]
    CE --> DB[("Local SQLite Database (Structured State & FTS5)")]
    CE --> OV[("Obsidian Vault (Markdown & YAML)")]
    DB --> IL["Integration Layer (MCP Server, Agent Skills, CLI, Local API)"]
    OV --> IL
    IL --> ZA["Zed Agent (Primary)"]
    IL --> OA["Other Compatible Agents (Codex, Claude Code, Gemini CLI, OpenCode)"]
```

## Technology Stack

| Layer                           | Implemented Technology                                                                                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend & Full-Stack Framework | Next.js 16.5.1 (Turbopack), React 19, TypeScript 5                                                                                                                                      |
| Styling & UI                    | Tailwind CSS v4, Lucide icons, Catppuccin Mocha Hallmark tokens                                                                                                                         |
| Backend Architecture            | Node.js / Next.js Route Handlers (4-package `pnpm` monorepo)                                                                                                                            |
| Persistence & Search            | SQLite (WAL mode via `@libsql/client`), Drizzle ORM, SQLite FTS5                                                                                                                        |
| Validation                      | Zod                                                                                                                                                                                     |
| AI Integration                  | OpenAI-compatible provider adapters (Ollama, LM Studio, OpenRouter, OpenAI)                                                                                                             |
| Markdown & Knowledge            | Safe Obsidian vault scanner, YAML frontmatter/wikilink parser                                                                                                                           |
| Agent & Tooling Interfaces      | Live MCP JSON-RPC 2.0 server (24 tools), 6 project-local `skills/mintaai-*`, `AGENTS.md` exporter, zero-dependency CLI (`npx pnpm cli`, 22 commands), shell-free `execFile` Git adapter |
| Testing & Tooling               | Vitest (195 unit/integration tests across 32 files), ESLint, TypeScript, pnpm, Live HTTP E2E Smoke Suite (`pnpm smoke`)                                                                 |

## Development Roadmap

### Implemented & Verified (`main` & `develop`)

- **Phase 0 — Discovery & Initialization (`CP-0001..CP-0002`):** Specs, architecture, ADRs, Hallmark `DESIGN.md`, `SECURITY.md`, and tracking.
- **Phase 1 — Core Application (`CP-0003`):** 4-package `pnpm` monorepo (`@mintaai/shared`, `@mintaai/database`, `@mintaai/core`, `@mintaai/web`), Catppuccin Mocha App Shell, SQLite WAL + Drizzle, Project Hub, Git detector, Activity timeline, Settings.
- **Phase 2 — AI Planning (`CP-0004`):** OpenAI-compatible AI Providers with secret redaction, 14-type Specification Manager with approval protection, AI Product Planner, and project-aware Chat Workspace (`/planner`).
- **Phase 3 — Obsidian Integration & Knowledge FTS5 (`CP-0005`):** Safe vault sync (excluding `.obsidian`/`.git`/`.env`), YAML frontmatter/tag/wikilink parser, SQLite FTS5 instant search with `obsidian://` deep links, atomic note writing, and 9-category Persistent Memory (`/knowledge`, `/projects/[id]/memory`).
- **Phase 4 — Task & Roadmap Management (`CP-0006`):** Milestones, Tasks (7 statuses, 4 priorities, acceptance criteria), DAG dependency cycle rejection (`409`), single-owner claim/release locks, and deterministic next-task recommendation (`/projects/[id]/tasks`).
- **Phase 5 — Zed, MCP & Skills (`CP-0007`):** Live MCP JSON-RPC 2.0 endpoint (`/api/mcp`, expanded to 8 tools), Agent Sessions, Skills Registry with atomic `.agents/skills/<slug>/SKILL.md` export, Verification Evidence Ledger, and Zed Handover Packet generator (`/agents`, `/projects/[id]/evidence`).
- **Phase 6 — Persistent Workflow & Integrations (`CP-0008`):** Workflow runs, Git checkpoint ledger, and Live Integrations Hub (`/projects/[id]/workflow`, `/integrations`).
- **Phase 7 — Stabilization, Backups & Audit (`CP-0009..CP-0010`):** Online WAL-safe SQLite backups (`VACUUM INTO`), secret-redacted JSON snapshot export, shell-free security audit, and release docs.
- **Post-MVP Control-Plane Polish (`CP-0011..CP-0069`):** Live `Ctrl+K` Command Palette (Global Search across Projects, Tasks + task codes, Specifications, Notes, and Memories + direct Quick Actions for New Project, WAL Backup, Activity CSV, and Redacted JSON Snapshot), `G + Key` chord quick-jump navigation (`G O`, `G P`, `G L`, `G K`, `G A`, `G T`, `G I`, `G S`), `?` Keyboard Shortcuts & Quick Jump modal, AI Provider quick presets + non-destructive Enable/Disable toggles & interactive `/settings` Operator CLI Reference panel with 1-click Copy on all 16 CLI commands, Catppuccin `not-found.tsx` / `error.tsx` / `loading.tsx` boundaries, `AGENTS.md` atomic exporter, 1-click Overview WAL Quick Backup & Markdown Summary export, complete 1-click Markdown export parity across Tasks, Specs Bundles, Knowledge Hub, Project Memory, Evidence, and Workflow ledgers, 1-click Project Context / ID / CLI / Path copy actions & Projects JSON catalog export, hardened SQLite FTS5 query builder (`buildSafeFtsQuery`) with end-to-end hostile-input integration tests, strict HTTP security headers (`nosniff`, `DENY`, `no-referrer`, `Permissions-Policy`, `COOP`, `CORP`), SQLite `PRAGMA integrity_check` single & batch backup verification, DAG change-impact analysis (`mintaai_analyze_impact`), consolidated Project Context Packet (`mintaai_get_project_context`), MCP `ping` liveness support + live `/integrations` MCP latency probe & SQLite entity telemetry strip + interactive MCP `tools/call` Playground, enriched `/api/health` full-entity WAL telemetry, KPI/filter/export upgrades across Tasks, Specs, Planner, Knowledge, Memory, Evidence, Workflow, Activity (with OWASP CSV formula-injection defense), Agents, and Projects, automated 21-route + live backup/snapshot/MCP/CLI HTTP E2E smoke suite (`npx pnpm smoke`), and the 22-command Headless Local CLI (`npx pnpm cli`).
- **AI Planner Studio, UI/UX Workspace, Lifecycle & Security Hardening (`develop` → `main`):**
  - **Unified Grill-Me AI Planner & Multi-File Bundle Studio (`/planner`):** Guided multi-round discovery (`skills/mintaai-grill-me`), multi-document spec bundle generation (`PRD`, `Requirements`, `Architecture`, `UI/UX`, `Tech Spec`, `Roadmap`), conversational AI bundle revisions, atomic Approval & Save with automatic Obsidian Vault creation/re-creation + Project Memory capture, and 1-click **Workspace Bootstrapper** (generates Milestones, DAG Tasks, Workflow Run, and Evidence Checklist from approved specs).
  - **End-to-End Request Cancellation & Prompt Rollback:** True server-side `AbortSignal` propagation across all `/api/planner/*` routes returning HTTP `499` (`REQUEST_ABORTED`) with zero partial database writes, paired with UI Cancel and automatic prompt restoration.
  - **Dedicated UI/UX Spec Workspace & Local Folder Picker CRUD:** Consolidated `Specs & UI/UX` workspace, in-app cross-platform folder browser with full folder creation, rename, and deletion (`/api/system/browse-dirs`, `/api/system/pick-folder`), required `Local Project Folder` on new project creation in `/projects`, and **Permanent Project Delete** (`DELETE /api/projects/[id]?permanent=true`, cleaning FTS5 index and cascading SQLite rows without deleting user files on disk).
  - **Split-Pane Free Chat Workspace & Chat Integrity:** Dedicated `/planner` Free Chat split-pane with Active/Archived tabs, project vs. all-threads scope, search, three-dots action menu (Rename, Archive/Restore, Delete), inline **Edit** & Regenerate with deterministic history pruning (`rowid ASC`), safe Markdown preview, copy/export transcript, server-side `409` protection on archived threads, zero orphaned user messages on provider failures, and race-safe thread switching.
  - **English UI Standardization & Security Audit Hardening:** Standardized 100% of web UI copy to consistent English, hardened `browse-dirs` with `fs.realpath()` and OS system subtree protection (`C:\Windows\*`, `/etc/*`, `/usr/*`, etc.), blocked leading-whitespace and mixed-slash (`/\`, `\/`) UNC/drive-relative path bypasses and NTFS Alternate Data Streams (`:`), hardened Cloud Metadata SSRF filtering (trailing FQDN dots, IPv4-mapped IPv6, AWS IPv6 IMDS `fd00:ec2::254`, IPv6 link-local `fe80::/10`, Alibaba metadata `100.100.100.200`) enforced both at provider persistence and outbound fetch time, separated `/api/mcp` JSON parse errors (`-32700` / `400`) from internal execution errors (`-32603` / `500`), and added strict JSON object guards on `/api/system/pick-folder`.
- **Current Verified Baseline:** **71 Next.js 16.5.1 Turbopack routes** (61 API routes + 10 app pages + Proxy middleware), **24 live MCP tools**, **6 project-local skills**, **22 Headless CLI commands**, **195/195 passing Vitest tests across 32 files**, **21/21 live HTTP E2E smoke checks**, **0 ESLint/TypeScript errors**.

### Future Phases (Post-MVP, Planned Extension Points Only)

Potential post-MVP capabilities include automated agent runners, multi-agent orchestration, Git worktree management, semantic retrieval, knowledge graph visualization, an Obsidian companion plugin, and desktop packaging.

## Security and Privacy Principles

Security and privacy are foundational constraints from Phase 0 onward:

- **Localhost-only by default:** No public exposure through tunnels or network forwarding without explicit user authorization.
- **Project-scoped filesystem access:** Canonical path validation, path traversal prevention, and symlink/Windows junction boundary checks.
- **Data ownership & transparency:** No silent uploads of source code or vault notes; clear disclosure of data sent when external AI providers are configured; automatic exclusion of `.env` files, credentials, and private keys from indexing.
- **Untrusted input handling:** External websites, AI outputs, MCP payloads, retrieved notes, and repository contents are treated as untrusted inputs with strict validation, safe Markdown rendering, and prompt-injection defenses.
- **Credential & log hygiene:** Secure credential storage, API key redaction, sensitive log redaction, and explicit user approval for destructive actions.

## License

MIT — see [`LICENSE`](LICENSE) for details.

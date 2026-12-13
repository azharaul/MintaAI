# MintaAI

> **Build with context.**

[![Release](https://img.shields.io/badge/release-v1.0.1-89b4fa?style=flat-square)](https://github.com/azharaul/MintaAI/releases/tag/v1.0.1)
[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-1e1e2e?style=flat-square)](https://nextjs.org/)
[![SQLite](https://img.shields.io/badge/SQLite-WAL%20%2B%20FTS5-a6e3a1?style=flat-square)](https://www.sqlite.org/)
[![MCP](https://img.shields.io/badge/MCP-24%20Tools-cba6f7?style=flat-square)](https://modelcontextprotocol.io/)
[![Tests](https://img.shields.io/badge/Vitest-195%20passing-a6e3a1?style=flat-square)](#quick-start)
[![License: MIT](https://img.shields.io/badge/License-MIT-f9e2af?style=flat-square)](LICENSE)

**MintaAI** is a local-first personal AI development workspace and control plane that keeps your product specifications, architectural decisions, DAG tasks, Obsidian knowledge, and coding-agent context organized in one place.

**Zed-first, agent-agnostic, and model-agnostic** — connect any OpenAI-compatible AI provider (Ollama, LM Studio, OpenRouter, OpenAI) and expose durable project context to Zed or any MCP-compatible coding agent via a live JSON-RPC 2.0 server.

## Key Features

- **AI Planner Studio (`/planner`):** Multi-round Grill-Me discovery, multi-file spec bundle generation (`PRD`, `Requirements`, `Architecture`, `UI/UX`, `Tech Spec`, `Roadmap`), conversational AI revisions, end-to-end Cancel + Prompt Rollback (`HTTP 499`), automatic Obsidian Vault & `AGENTS.md` export, and 1-click Workspace Bootstrapper.
- **Split-Pane Free Chat Workspace:** Dedicated project-aware or global chat threads with Active/Archived tabs (server-enforced `HTTP 409` read-only protection on archived threads), search, Rename/Archive/Delete menu, inline **Edit & Regenerate** with deterministic history pruning, zero orphaned user messages on provider errors, safe Markdown preview, and transcript copy/export.
- **Specifications & Local Folder Picker CRUD:** 14-type versioned specification manager with approval protection and rendered Markdown preview, plus a required **Local Project Folder** workflow backed by an in-app cross-platform folder picker with create, rename, and safe delete (`fs.realpath` & OS subtree protection).
- **Obsidian Vault Sync & Persistent Memory:** Safe vault scanning (excluding `.obsidian`/`.git`/`.env`), YAML frontmatter & wikilink parsing, hardened SQLite FTS5 instant search with `obsidian://` deep links, and 9-category Persistent Memory.
- **Task DAG, Workflows & Verification Evidence:** Milestones, tasks with acceptance criteria, dependency cycle rejection (`409`), single-owner claim/release locks, transitive change-impact analysis, Git checkpoint ledgers, and verification evidence tracking.
- **Live 24-Tool MCP Server & 22-Command CLI:** Local JSON-RPC 2.0 MCP endpoint (`/api/mcp`), 6 project-local Agent Skills (`skills/mintaai-*`), `AGENTS.md` generator, Zed Handover packets, and a zero-dependency headless CLI (`npx pnpm cli`).
- **Local-First Reliability & Security:** 100% consistent English web UI, online SQLite WAL backups (`VACUUM INTO`) with integrity verification & verified restore, strict CSP & HTTP security headers, loopback-only Host/Origin CSRF guard, Cloud Metadata SSRF filtering, and `Ctrl+K` Command Palette + `G + Key` navigation.

## Quick Start

> 📖 **Complete User Guide:** See [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md) for a step-by-step walkthrough covering installation, AI Provider setup, AI Planner Studio (Grill-Me), Free Chat, DAG task management, Zed MCP integration (24 tools), backup/restore, CLI reference, and keyboard shortcuts.

```bash
# Install dependencies (Node.js >= 22, pnpm 12+)
npx pnpm install

# Run development server (localhost only: http://127.0.0.1:3000)
npx pnpm dev

# Quality & Verification Suite
npx pnpm typecheck
npx pnpm lint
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

## System Architecture

MintaAI separates structured control-plane state, portable human-readable knowledge, and coding-agent execution:

```mermaid
flowchart TD
    U["User"] --> UI["Presentation Layer (Dashboard, AI Planner, Free Chat, Specs, Task Board)"]
    UI --> CE["Core Engine (Project, Spec, Context, Memory, Workflow, Verification, Integration)"]
    CE --> DB[("Local SQLite Database (WAL Mode & FTS5)")]
    CE --> OV[("Obsidian Vault (Markdown & YAML)")]
    DB --> IL["Integration Layer (MCP Server, Agent Skills, CLI, Local API)"]
    OV --> IL
    IL --> ZA["Zed Agent (Primary)"]
    IL --> OA["Other Compatible Agents (Codex, Claude Code, Gemini CLI, OpenCode)"]
```

## Ecosystem Distinction

MintaAI works alongside specialized developer tools rather than replacing them:

| Tool / Layer           | Role in the Ecosystem                       | Relationship to MintaAI                                                                                   |
| ---------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **MintaAI**            | Development Control Center                  | Owns structured project state, specs, tasks, workflow state, verification evidence, and context assembly. |
| **Obsidian**           | Knowledge Management & Second Brain         | Stores portable Markdown/YAML notes and long-term project knowledge synchronized safely by MintaAI.       |
| **Zed**                | Primary Coding & Implementation Environment | Executes code edits, terminal commands, and agent sessions; connects to MintaAI via MCP & Agent Skills.   |
| **MCP & Agent Skills** | Integration & Workflow Protocol             | Standard transport (`/api/mcp`) and instructions (`AGENTS.md`, `skills/mintaai-*`) for compatible agents. |
| **Git**                | Source Code Version Control                 | Authoritative history for source code and verified development checkpoints.                               |

## Technology Stack

| Layer                           | Technology                                                                                                                               |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend & Full-Stack Framework | Next.js 16.5.1 (Turbopack, 71 routes: 61 API + 10 pages), React 19, TypeScript 5                                                         |
| Styling & UI                    | Tailwind CSS v4, Lucide icons, Catppuccin Mocha design tokens                                                                            |
| Architecture                    | 4-package `pnpm` monorepo (`@mintaai/shared`, `@mintaai/database`, `@mintaai/core`, `@mintaai/web`)                                      |
| Persistence & Search            | SQLite (WAL mode via `@libsql/client`), Drizzle ORM, SQLite FTS5                                                                         |
| Validation                      | Zod                                                                                                                                      |
| AI Integration                  | OpenAI-compatible provider adapters (Ollama, LM Studio, OpenRouter, OpenAI, custom endpoints)                                            |
| Agent & Tooling Interfaces      | Live MCP JSON-RPC 2.0 server (24 tools), 6 project-local skills, `AGENTS.md` exporter, 22-command CLI, shell-free `execFile` Git adapter |
| Testing & Tooling               | Vitest (195 unit/integration tests across 32 files), ESLint, TypeScript, Live HTTP E2E Smoke Suite (`pnpm smoke`)                        |

## Core Principles

- **Personal-first:** Built strictly for single-user personal workflows — no billing, multi-tenancy, or marketing bloat.
- **Local-first:** All project data stays local by default (SQLite + portable Markdown/YAML) with offline capability for non-inference features.
- **Agent-agnostic & Model-agnostic:** Standard MCP, `AGENTS.md`, Skills, and OpenAI-compatible provider adapters with zero vendor lock-in.
- **Spec-driven & Human-in-the-loop:** Implementation follows approved specs, ADRs, tasks, and acceptance criteria, with explicit confirmation for destructive actions.

## Security & Privacy

- **Localhost-only by default:** Enforces loopback-only `Host` / `Origin` / `Sec-Fetch-Site` CSRF validation and strict CSP + HTTP security headers.
- **Filesystem safety:** Canonical path validation, `fs.realpath()` symlink/junction boundary checks, UNC/NTFS-ADS rejection, and OS system subtree protection.
- **SSRF & credential hygiene:** Blocks link-local/cloud metadata endpoints at both provider configuration and outbound fetch time, redacts API keys in responses/errors, and excludes `.env`/secrets from vault indexing.
- **Untrusted input defense:** Treats AI outputs, external notes, and MCP payloads as untrusted inputs with strict Zod validation, safe Markdown rendering, and hardened FTS5 query sanitization.

## Changelog & Roadmap

- See [`CHANGELOG.md`](CHANGELOG.md) for the complete milestone and security hardening history (`v1.0.1`).
- **Planned Future Extensions (`v1.1+`):** Streaming chat completions (SSE), automated browser E2E test suite, Git worktree management, semantic retrieval, knowledge graph visualization, and desktop packaging.

## License

MIT — see [`LICENSE`](LICENSE) for details.

# MintaAI

> **Build with context.**

**Current Status:** Phase 0 — Discovery and Project Initialization. Application code, runtime commands, screenshots, and integrations are not yet implemented and will be documented here as each phase is verified.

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

| Tool / Layer | Role in the Ecosystem | Relationship to MintaAI |
| --- | --- | --- |
| **MintaAI** | Development Control Center | Owns structured project state, specs, tasks, workflow state, verification evidence, and context assembly. |
| **Obsidian** | Knowledge Management & Second Brain | Stores portable Markdown/YAML notes and long-term project knowledge; MintaAI synchronizes and indexes permitted vault folders safely. |
| **Zed** | Primary Coding & Implementation Environment | Executes code edits, terminal commands, and agent sessions; connects to MintaAI via MCP and Agent Skills. |
| **Superpowers** | Software Engineering Methodology | Provides structured engineering workflows (planning, TDD, debugging, review, verification). Used as a development methodology and optional compatibility layer—not a mandatory runtime dependency. |
| **MCP & Agent Skills** | Integration & Workflow Protocol | Standard transport (MCP) and agent instructions (`AGENTS.md`, Skills) that bridge MintaAI with Zed and other compatible coding agents. |
| **Git** | Source Code Version Control | Authoritative history for source code and verified development checkpoints. |

## System Architecture (Planned)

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

## Planned Technology Stack

The following baseline stack is planned for implementation (not yet scaffolded in Phase 0):

| Layer | Planned Technology |
| --- | --- |
| Frontend & Full-Stack Framework | Next.js, TypeScript |
| Styling & UI | Tailwind CSS, shadcn/ui, Lucide, Catppuccin Mocha theme |
| Backend Architecture | Node.js / Next.js Server (Modular Monolith) |
| Persistence & Search | SQLite, Drizzle ORM, SQLite FTS5 |
| Validation | Zod |
| AI Integration | Vercel AI SDK / custom OpenAI-compatible provider adapters |
| Markdown & Knowledge | `remark` / `unified`, YAML parser, Chokidar |
| UI Interactions & Diagrams | `dnd-kit` (Kanban), Mermaid |
| Agent & Tooling Interfaces | Official MCP TypeScript SDK, Commander.js, safe Git CLI adapter |
| Testing & Tooling | Vitest (unit/integration), Playwright (E2E), pnpm |

## Development Roadmap

### Implemented / Active

- **Phase 0 — Discovery and Project Initialization *(In Progress)*:** Repository initialization, product and architecture specifications, security baseline, development tracking documents, and root documentation (`README.md`, `AGENTS.md`, `CHANGELOG.md`).

### Planned MVP Phases

- **Phase 1 — Core Application *(Planned)*:** Application scaffold, Catppuccin Mocha design system (`DESIGN.md`), SQLite + Drizzle migrations, project management, repository mapping, dashboard, and settings.
- **Phase 2 — AI Planning *(Planned)*:** Configurable AI providers (including custom OpenAI-compatible endpoints), AI chat workspace, product discovery, PRD/architecture/task draft generation, and local Markdown document workspace.
- **Phase 3 — Obsidian Integration *(Planned)*:** Safe vault connection, configurable folder mappings, YAML frontmatter & wikilink handling, file watching, conflict detection, and SQLite FTS5 knowledge search.
- **Phase 4 — Project and Task Management *(Planned)*:** Backlog, Kanban board, milestones, roadmap, dependency cycle validation, acceptance criteria, traceability, and deterministic task state transitions.
- **Phase 5 — Zed, MCP, and Skills *(Planned)*:** Local MCP server, core project/task/knowledge tools, Zed configuration and `AGENTS.md` generators, custom Agent Skills, and optional Superpowers compatibility.
- **Phase 6 — Verification and Persistent Workflow *(Planned)*:** Workflow state machine, verified vs. agent-reported testing evidence, human approval gates, Git integration, session handovers, persistent project memory, and change impact analysis.
- **Phase 7 — Stabilization *(Planned)*:** Backup/restore, migration safety, accessibility and security review, Windows/cross-platform verification, installation docs, and end-to-end testing.

### Future Phases (Post-MVP, Planned Extension Points Only)

Potential post-MVP capabilities include automated agent runners, multi-agent orchestration, Git worktree management, semantic retrieval, knowledge graph visualization, an Obsidian companion plugin, and desktop packaging.

## Security and Privacy Principles

Security and privacy are foundational constraints from Phase 0 onward:

- **Localhost-only by default:** No public exposure through tunnels or network forwarding without explicit user authorization.
- **Project-scoped filesystem access:** Canonical path validation, path traversal prevention, and symlink/Windows junction boundary checks.
- **Data ownership & transparency:** No silent uploads of source code or vault notes; clear disclosure of data sent when external AI providers are configured; automatic exclusion of `.env` files, credentials, and private keys from indexing.
- **Untrusted input handling:** External websites, AI outputs, MCP payloads, retrieved notes, and repository contents are treated as untrusted inputs with strict validation, safe Markdown rendering, and prompt-injection defenses.
- **Credential & log hygiene:** Secure credential storage, API key redaction, sensitive log redaction, and explicit user approval for destructive actions.

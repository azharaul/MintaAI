---
id: doc-product-prd
title: MintaAI Product Requirements Document (PRD)
type: prd
status: approved-baseline
version: 1.0.0
owner: SA-01
task_id: INIT-002
updated: 2026-12-10
tags:
  - mintaai
  - product
  - prd
  - phase-0
---

# MintaAI — Product Requirements Document (PRD)

Related documents: [[VISION]] · [[REQUIREMENTS]] · [[ARCHITECTURE]] · [[DATA-MODEL]] · [[ROADMAP]] · [[TASKS]] · [[SECURITY]]

---

## 1. Problem Statement

Personal AI-assisted software development suffers from chronic context fragmentation:

- Product ideas, PRDs, architecture decisions, and task plans live scattered across ephemeral chats, ad-hoc notes, and editor tabs.
- Coding agents lose project context, acceptance criteria, and prior architectural decisions across sessions or when switching between models/tools.
- Agents frequently self-report tasks as "done" without verifiable test evidence, structured state transitions, or human approval checkpoints.
- Valuable troubleshooting lessons and verified technical solutions disappear inside old chat histories instead of compounding into reusable knowledge.

MintaAI solves this by acting as a **local-first development control plane** that unifies planning, specifications, tasks, Obsidian-backed knowledge, context packaging, deterministic workflows, and evidence-based verification for Zed Agent and other MCP-compatible coding agents.

---

## 2. Target User & Operating Context

- **Target User:** Single personal developer managing multiple personal software projects (both greenfield and existing repositories).
- **Primary Environment:** Windows desktop (Linux and macOS secondary where practical), running MintaAI locally on `localhost` without cloud infrastructure.
- **Core Toolchain:** Zed Editor (primary coding agent environment), Obsidian (primary human-readable knowledge vault), Git (source version control), optional Superpowers methodology, and user-configured AI providers (cloud APIs, OpenAI-compatible routers, or local models like Ollama/LM Studio).

---

## 3. Core Product Objectives

MintaAI enables the developer to:
1. Manage multiple software projects, local Git repositories, and Obsidian vault mappings from one workspace.
2. Turn rough ideas into validated PRDs, technical specs, architecture designs, roadmaps, and tasks through an interactive, human-approved AI planning flow.
3. Maintain authoritative, portable Markdown documentation synchronized safely with Obsidian alongside SQLite-backed operational task state.
4. Assemble bounded, task-aware context packages (requirements, ADRs, constraints, memory, handovers) without dumping entire vaults or repositories.
5. Let Zed Agent and other MCP-compatible agents query project context, claim tasks, report progress, submit evidence, and create session handovers via typed, permission-checked MCP tools.
6. Enforce deterministic workflow transitions, distinguish agent-reported claims from independently verified evidence, and track requirement-to-test change impact.

---

## 4. Functional Scope — Modules A–P Mapped to Phases 1–7

MintaAI is structured into 16 functional modules delivered incrementally across 7 MVP implementation phases (following Phase 0 discovery and initialization):

| Module | Name | Target Phase(s) | Core Capabilities & Scope Boundaries |
| --- | --- | --- | --- |
| **A** | **Project Hub** | Phase 1 (Obsidian/Zed launchers in Phase 3 & 5) | Multi-project CRUD, archiving, existing repo import (never auto-restructure), repo & vault association, status/milestone/task/activity overview, launch in Zed/Obsidian. |
| **B** | **AI Product Planner** | Phase 2 (task persistence in Phase 4) | Interactive discovery workflow (Idea -> Clarify -> Scope -> Requirements -> Alternatives -> Draft -> Human Approval); generates validated PRDs, specs, architecture, DB/API/UI plans, roadmaps, and draft tasks; never silently replaces approved specs. |
| **C** | **Specification Manager** | Phase 2 (Obsidian sync in Phase 3) | Manages 14 structured document types (Vision, PRD, FR/NFR, Architecture, Tech Spec, DB, API, UI/UX, User Flows, Roadmap, Testing, Security, Deployment) with version, draft/approval status, traceability links, Markdown preview, search, and Obsidian links. |
| **D** | **Task & Roadmap Management** | Phase 4 | Backlog, Kanban, list view, milestones, roadmap timeline, priorities (`Critical`/`High`/`Medium`/`Low`), statuses (`Backlog`..`Cancelled`), DAG dependencies (no cycles), single-owner claims, blocked-task detection, deterministic next-task recommendation, acceptance criteria. |
| **E** | **Obsidian Integration** | Phase 3 | Vault selection, configurable folder mappings, optional default template scaffolding, YAML frontmatter & wikilink parsing, external edit watcher, atomic writes, conflict-safe reconciliation (Obsidian authoritative for docs; SQLite authoritative for task state); excludes `.obsidian` and unrelated private notes. |
| **F** | **Knowledge & Persistent Memory** | Phase 3 (promotion & handovers in Phase 6) | 9 memory categories with provenance and verification status (unverified AI claims never treated as facts); SQLite FTS5 full-text search, metadata & wikilink retrieval (no vector DB in MVP); user-approved knowledge promotion to global Obsidian knowledge. |
| **G** | **Context Engine** | Phase 5 (enhanced in Phase 6) | Task-aware, project-isolated context assembly with relevance ranking, token budgeting, deduplication, source attribution, revision awareness, and untrusted-data prompt-injection isolation. |
| **H** | **Zed Integration** | Phase 5 | Documented Zed interfaces only (MCP, Agent Skills, `AGENTS.md`, CLI, launcher); setup screen with config detection, safe preview/merge (never overwrites Zed settings), opt-in Skill installation, and connectivity verification. |
| **I** | **MCP Server** | Phase 5 (Phase 6 tools added when services exist) | Official TypeScript SDK MCP server sharing authoritative SQLite/workspace state; typed/validated Project, Specification, Task, Knowledge, Verification, and Session tools; loopback-only default; transactional task claims; no unrestricted FS/shell access. |
| **J** | **Custom Agent Skills** | Phase 5 | 9 MintaAI `SKILL.md` skills (`mintaai-project-context` through `mintaai-superpowers-bridge`) following the Agent Skills spec; avoids duplicating Superpowers skills; Superpowers remains optional. |
| **K** | **Workflow Engine** | Phase 4 (basic transitions) & Phase 6 (full state machine) | Programmatic, deterministic workflow state machine from `Requirement Approved` to `Next Task` with state validation, approval checkpoints, blocked/failure states, bounded retries, audit history, and restart resumption. |
| **L** | **Verification & Evidence** | Phase 6 | Evidence-based completion (unit/integration/E2E, typecheck, lint, build, screenshots, logs, diffs, reviews, manual notes); explicitly separates agent-reported, system-executed, and human-confirmed evidence; restricted local runner for user-approved project commands with revision invalidation. |
| **M** | **Git Integration** | Phase 6 | Safe, project-scoped local Git inspection: repo detection, branch, status, changed files, task-to-branch/commit association, diff references, uncommitted change detection; strictly prohibits destructive Git actions. |
| **N** | **AI Provider Management** | Phase 2 | Model-agnostic adapter layer starting with OpenAI-compatible adapter in Phase 2, expanding to OpenAI, Anthropic, Gemini, OpenRouter, Ollama, LM Studio, and custom routers (e.g., 9Router without hard dependency); per-operation model selection, streaming, structured outputs, connection test, OS-backed credential storage, strict redaction. |
| **O** | **AI Chat Workspace** | Phase 2 | Project-aware persistent conversations with modes (`General`, `Brainstorm`, `Plan`, `Research`, `Architecture`, `Requirements`, `Review`), streaming, document attachment, context-source attribution, and diff preview before applying confirmed spec/task changes. |
| **P** | **Change Impact Analysis** | Phase 6 | Explicit traceability graph (`Requirement -> ADR -> Tech Spec -> Task -> Implementation -> Test Evidence`) identifying affected specs, tasks, decisions, tests, and stale acceptance criteria when an approved requirement changes, presented for user review. |

### Phase Summary & Cross-Cutting Milestones

- **Phase 1 — Core Application:** App scaffold, Catppuccin Mocha design system, shell/navigation, SQLite + migrations, Project Hub (Module A), repo mapping, dashboard, settings, basic activity log.
- **Phase 2 — AI Planning:** AI Provider Management (Module N), AI Chat Workspace (Module O), AI Product Planner (Module B), Specification Manager (Module C) using a project-scoped local Markdown workspace (no Obsidian vault required yet) and validated draft task previews.
- **Phase 3 — Obsidian Integration:** Obsidian Vault connection, conflict-safe import/sync (Module E), SQLite FTS5 indexing, and Persistent Memory foundation (Module F).
- **Phase 4 — Project & Task Management:** Task & Roadmap Management (Module D) plus deterministic task transitions, claim ownership, and acceptance-criteria validation (Module K baseline).
- **Phase 5 — Zed, MCP, & Skills:** Context Engine (Module G), Zed Integration (Module H), MCP Server core Project/Spec/Task/Knowledge tools (Module I), and Custom Agent Skills (Module J).
- **Phase 6 — Verification & Persistent Workflow:** Full Workflow Engine (Module K), Verification & Evidence (Module L), Git Integration (Module M), Session Handover & Knowledge Promotion (Modules F & I completion), and Change Impact Analysis (Module P).
- **Phase 7 — Stabilization:** Backup & restore, migration safety, performance, accessibility, security review, error recovery, Windows/cross-platform verification, E2E testing, and user/developer documentation.

---

## 5. Future Scope (Post-MVP Extension Points)

Designed for via clean interfaces, but explicitly deferred until after Phase 7 stabilization:
- Automatic agent execution, agent-specific runners, multi-agent orchestration, parallel task scheduling, and agent recovery/failover.
- Git worktree management and independent AI code reviewers.
- Semantic/embedding-based knowledge retrieval, knowledge graph visualization, and an Obsidian companion plugin.
- Visual workflow editor, desktop installer packaging, and explicitly secured remote access.

---

## 6. MVP Definition of Done

The MintaAI MVP is complete only when the following 22-step end-to-end workflow is demonstrated with real integrations wherever credentials and local applications are available:

1. User launches MintaAI locally.
2. User creates a new project.
3. User associates a local Git repository.
4. User configures an AI provider.
5. User discusses a software idea with AI.
6. MintaAI generates a structured PRD.
7. User approves the requirements.
8. MintaAI generates a roadmap and development tasks.
9. Approved documents are stored in the selected Obsidian Vault.
10. User opens and edits project documentation in Obsidian.
11. MintaAI safely detects the documentation changes.
12. User opens the repository in Zed.
13. Zed Agent connects to MintaAI through MCP.
14. Zed Agent retrieves an available task.
15. Zed Agent retrieves relevant requirements and project context.
16. Zed Agent claims and implements the task.
17. Zed Agent submits progress and testing evidence.
18. MintaAI displays the updated task status.
19. Required verification and human approval are performed.
20. The task is completed.
21. Project memory and handover information are updated.
22. Another session resumes cleanly using persisted project context.

> **Verification Gate:** Mock providers and protocol-level MCP tests validate automated CI, but do not substitute for real AI provider or native Zed verification. Any unavailable manual integration checks must be explicitly recorded as `pending`, and the full MVP cannot be declared complete until mandatory real-integration criteria are satisfied.

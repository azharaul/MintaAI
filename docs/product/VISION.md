---
id: doc-product-vision
title: MintaAI Product Vision
type: vision
status: approved-baseline
version: 1.0.0
owner: SA-01
task_id: INIT-002
updated: 2026-12-10
tags:
  - mintaai
  - product
  - vision
  - phase-0
---

# MintaAI — Product Vision

> **Tagline:** *Build with context.*
> **Category:** Personal AI Development Workspace (Local-first AI Software Development Orchestration Harness)

Related documents: [[PRD]] · [[REQUIREMENTS]] · [[ARCHITECTURE]] · [[DATA-MODEL]] · [[ROADMAP]] · [[SECURITY]]

---

## 1. Vision Statement

MintaAI is a local-first personal AI development workspace that connects product planning, project management, knowledge management, context engineering, persistent memory, and AI coding agents into a single coherent control plane.

Rather than replacing existing coding editors or knowledge tools, MintaAI coordinates them and provides a structured, persistent source of project context so a solo developer can move from raw idea to verified implementation—and resume work across sessions or coding agents—without losing architectural intent, task state, or technical lessons learned.

MintaAI is **Zed-first, yet agent-agnostic and model-agnostic**: it prioritizes seamless integration with Zed Editor while remaining decoupled from any single coding agent or AI provider.

---

## 2. Ecosystem Roles

MintaAI operates as the control plane inside a composable personal development ecosystem:

| Component | Role in Ecosystem | Authority & Responsibility |
| --- | --- | --- |
| **MintaAI** | Development Control Center | Central workspace for multi-project hub, AI planning, task/roadmap tracking, context assembly, workflow enforcement, verification evidence, and agent coordination. |
| **Obsidian** | Knowledge Management & Second Brain | Human-readable Markdown/YAML vault for approved specs, PRDs, ADRs, project memory, session handovers, and reusable global knowledge. |
| **Zed** | Primary Coding & Implementation Environment | Primary editor and native coding agent execution environment, connected to MintaAI via documented interfaces (MCP, Agent Skills, `AGENTS.md`, CLI). |
| **Superpowers** | Software Engineering Methodology (Optional) | Optional engineering workflow skills (brainstorming, planning, TDD, debugging, code review, verification). MintaAI integrates when present and remains fully functional without it. |
| **MCP (Model Context Protocol)** | Integration & Communication Protocol | Typed, project-scoped bridge exposing read and mutation tools to Zed Agent and other compatible coding agents. |
| **Agent Skills** | Workflow Instructions & Development Rules | Reusable `SKILL.md` modules defining MintaAI-specific context retrieval, task workflow, memory, evidence reporting, and handover rules. |
| **Git** | Source Code Version Control | Authoritative record of source code, branches, diffs, and commit history associated with MintaAI tasks and verification evidence. |

---

## 3. Data Ownership & Source of Truth

MintaAI enforces strict, non-competing data ownership boundaries:

1. **Obsidian Vault (Markdown / YAML):** Authoritative for project documentation, approved product/technical requirements, architectural decision records (ADRs), project memory, and reusable global knowledge.
2. **Local SQLite Database:** Authoritative for operational task state, task claims, workflow execution state, application settings, verification/execution records, and audit logs.
3. **Git Repository:** Authoritative for source code, branches, diffs, and commit history.
4. **Derived Data:** Full-text search indexes (SQLite FTS5), context packages, and generated summaries are derived artifacts that can be rebuilt from authoritative sources.

**Reconciliation & Portability Rules:**
- Before Phase 3 Obsidian integration is connected, Phase 2 uses a project-scoped local Markdown workspace following the same ownership model, then supports conflict-safe migration into a vault.
- Task Markdown files in Obsidian are human-readable projections; if operational metadata is edited externally in Obsidian, MintaAI detects the change and presents an explicit reconciliation flow instead of silently overwriting.
- Obsidian does not need to remain open for filesystem-based integration, and unrelated private vault folders or `.obsidian` internals are excluded by default.

---

## 4. Product Principles

- **Personal-first:** Built strictly for a single personal developer (Windows primary; Linux and macOS secondary where practical) without commercial SaaS bloat.
- **Local-first:** All project data is stored locally by default; core non-AI workflows work offline; source code, documents, and vault contents are never silently uploaded.
- **Agent-agnostic (Zed-first):** Prioritize Zed via documented public interfaces (MCP, Skills, `AGENTS.md`, CLI) without relying on undocumented editor internals; keep Codex, Claude Code, Gemini CLI, OpenCode, and other agents optional via adapters.
- **Model-agnostic:** Support configurable AI providers and custom OpenAI-compatible endpoints (including local runners like Ollama/LM Studio or routers like 9Router) with zero hardcoded model or vendor dependencies.
- **Spec-driven Development:** Implementation flows from approved requirements, architecture decisions, structured tasks, and testable acceptance criteria.
- **Human-in-the-loop:** High-impact decisions, requirement approvals, configuration edits, knowledge promotion, and destructive operations remain explicitly under user control.
- **Extensible Architecture:** Expose clean interfaces for future orchestration, semantic search, and runners without premature implementation.
- **Simplicity:** Favor a modular monolith with SQLite and deterministic retrieval over distributed services, vector databases, or premature abstraction.

---

## 5. Explicit Non-Goals

To protect focus and maintainability during the MVP, MintaAI explicitly will **not** build:

- **Commercial / Multi-user SaaS Features:** Subscription plans, payment gateways, billing systems, marketing landing pages, public marketplaces, multi-tenant architecture, team management, enterprise administration, or public project showcases.
- **Editor or Vault Replacements:** A full code editor replacing Zed or a complex note-taking suite replacing Obsidian.
- **Proprietary Coding Agent Runtime (MVP):** Building a custom autonomous agent runtime or assuming MCP can remotely control Zed's internal agent threads.
- **Premature Autonomous Orchestration:** Autonomous parallel multi-agent execution, automatic agent runners, agent failover, or Git worktree automation prior to MVP stabilization.
- **Mandatory Vector Database (MVP):** Requiring embeddings or a vector DB during the MVP (start with SQLite FTS5 and deterministic retrieval).
- **Mandatory Vendor Dependencies:** Requiring Codex, Claude Code, Antigravity, 9Router, or any specific cloud LLM provider to operate.
- **Destructive Automation:** Automatic Git branch deletion, resets, force pushes, unauthorized commits/merges, silent overwriting of existing repos/Zed configs/approved specs, or unrestricted shell/filesystem access via MCP.

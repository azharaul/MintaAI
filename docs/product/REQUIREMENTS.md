---
id: doc-product-requirements
title: MintaAI Functional & Non-Functional Requirements
type: requirements
status: approved-baseline
version: 1.0.0
owner: SA-01
task_id: INIT-002
updated: 2026-12-10
tags:
  - mintaai
  - product
  - requirements
  - fr
  - nfr
  - phase-0
---

# MintaAI — Functional & Non-Functional Requirements

Related documents: [[VISION]] · [[PRD]] · [[ARCHITECTURE]] · [[DATA-MODEL]] · [[ROADMAP]] · [[SECURITY]]

---

## 1. Requirement Conventions

- **ID Format:** `FR-<Module>-<NN>` for functional requirements (Modules A–P); `NFR-<NN>` for non-functional requirements.
- **Priority Levels:** `Critical` (MVP blocker), `High` (core MVP capability), `Medium` (MVP completeness / polish).
- **Target Phase:** Phase in which the requirement is implemented and verified (`Phase 1` through `Phase 7`).

---

## 2. Functional Requirements (Modules A–P)

### Module A — Project Hub

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-A-01** | Manage project lifecycle (create, edit metadata, archive) with full project schema (ID, name, description, type, repo path, vault path, tech stack, status, timestamps, current milestone, agent/workflow config). | Critical | Phase 1 | Creating, editing, and archiving a project persists in SQLite across application restarts and reflects immediately on the Project Hub dashboard. |
| **FR-A-02** | Import and associate existing local Git repositories and Obsidian vault folders without modifying or restructuring existing repository files. | Critical | Phase 1 (vault Phase 3) | Associating an existing repo validates canonical path boundaries and leaves repository files and Git tree untouched (0 unintended diffs). |
| **FR-A-03** | Display project overview including status, progress metrics, active milestones, pending tasks, and recent activity. | High | Phase 1 (tasks Phase 4) | Opening a project renders accurate counts and recent activity log entries matching SQLite state. |
| **FR-A-04** | Launch associated project directory in Zed (when supported) and documentation in Obsidian. | Medium | Phase 3 & 5 | Triggering launch invokes the configured local launcher/URI with validated project-scoped paths and surfaces a clear error if unavailable. |

### Module B — AI Product Planner

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-B-01** | Enforce an interactive discovery workflow (Idea -> Clarify Objectives -> Identify Problems -> Define Users -> Determine Scope -> Gather Requirements -> Propose Alternatives -> Draft -> Human Approval) instead of one-shot PRD dumps from ambiguous prompts. | Critical | Phase 2 | Submitting a vague idea prompts structured clarification questions before generating a draft PRD; approval gate is required before marking a spec approved. |
| **FR-B-02** | Generate validated structured drafts for PRDs, technical specs, system architecture, DB/API/UI plans, roadmaps, and draft tasks using schema validation. | Critical | Phase 2 (task persistence Phase 4) | AI outputs pass schema validation before storage; malformed provider responses are rejected with actionable recovery options without corrupting state. |
| **FR-B-03** | Support document revision and export while prohibiting silent replacement of approved specifications. | High | Phase 2 | Revising an approved spec creates a draft/revision preview requiring explicit user approval before updating the approved document. |

### Module C — Specification Manager

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-C-01** | Manage all 14 structured document types (Product Vision, PRD, FR, NFR, System Architecture, Tech Spec, DB Schema, API Spec, UI/UX Spec, User Flows, Roadmap, Testing Strategy, Security Requirements, Deployment Plan) with ID, version, draft/approval status, traceability links, modified timestamp, and file path. | Critical | Phase 2 | Each document type can be created, versioned, transitioned from draft to approved, and linked to requirements, tasks, and ADRs. |
| **FR-C-02** | Store Phase 2 approved documents in a project-scoped local Markdown workspace and provide safe Markdown preview, search, and Obsidian open links (Phase 3+). | High | Phase 2 (Obsidian Phase 3) | Approved specs persist as valid Markdown + YAML frontmatter locally in Phase 2, render safely in preview (XSS-sanitized), and migrate conflict-free into an Obsidian vault in Phase 3. |

### Module D — Task and Roadmap Management

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-D-01** | Provide Backlog, Kanban board, List view, Milestones, and Roadmap timeline with priorities (`Critical`, `High`, `Medium`, `Low`), statuses (`Backlog`, `Ready`, `In Progress`, `Blocked`, `In Review`, `Awaiting Approval`, `Completed`, `Cancelled`), subtasks, filtering, and search. | Critical | Phase 4 | Tasks can be created, filtered, searched, and moved across Kanban/list views with validated transitions persisted in SQLite. |
| **FR-D-02** | Enforce DAG task dependencies, reject circular dependencies, detect blocked tasks, and prevent simultaneous dual ownership of a task. | Critical | Phase 4 | Attempting to save a circular dependency returns a validation error; tasks with unfinished dependencies are marked blocked; concurrent claim attempts succeed for only one owner transactionally. |
| **FR-D-03** | Compute deterministic next-task recommendations considering dependency completion, priority, milestone, status, active claims, and approval gates, and block completion if required acceptance criteria/verification fail. | Critical | Phase 4 (verification Phase 6) | Next-task query excludes blocked/claimed/unapproved tasks and ranks eligible tasks deterministically; completing a task without required criteria fails validation. |

### Module E — Obsidian Integration

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-E-01** | Connect an existing Obsidian Vault, support configurable folder mappings, and optionally scaffold the default `MintaAI-Vault` project template without modifying unrelated vault notes. | Critical | Phase 3 | Connecting an existing vault preserves all pre-existing files; `.obsidian` and unrelated private folders are excluded from indexing by default. |
| **FR-E-02** | Read/write Markdown with YAML frontmatter and Obsidian wikilinks using stable entity IDs, atomic writes, and preservation of user-created notes and unknown frontmatter keys. | Critical | Phase 3 | Round-tripping a note with custom YAML keys and wikilinks preserves unknown keys and links intact; works even when Obsidian is closed. |
| **FR-E-03** | Detect external file modifications via file watcher, avoid sync loops, and present explicit conflict resolution/reconciliation when operational metadata or document revisions diverge. | Critical | Phase 3 | Editing a synced file externally triggers change detection without overwriting concurrent changes or causing infinite write loops; conflicts preserve both versions or prompt reconciliation. |

### Module F — Knowledge and Persistent Memory

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-F-01** | Store persistent memory across all 9 categories (Project memory, Global knowledge, Architectural decisions, User preferences, Troubleshooting, Lessons learned, Implementation history, Session handover, Verified technical solutions) with provenance and verification status. | Critical | Phase 3 (handover Phase 6) | Every memory entry records source provenance and verification status; unverified AI conclusions are tagged unverified and never promoted as established facts automatically. |
| **FR-F-02** | Provide deterministic retrieval via SQLite FTS5 full-text search, metadata filtering, wikilink traversal, and project-scoped vs. global queries without requiring a vector database. | Critical | Phase 3 | FTS5 queries return ranked matching notes/memories scoped accurately to project or global knowledge within local latency targets. |
| **FR-F-03** | Support knowledge promotion workflow capturing problem, solution, and evidence, requesting user approval for sensitive/uncertain items before saving to global Obsidian knowledge. | High | Phase 6 | Promoting a verified solution writes a properly linked Markdown note to the configured global knowledge directory only after required approval. |

### Module G — Context Engine

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-G-01** | Assemble bounded, task-aware context packages containing task objective, requirements, acceptance criteria, architecture constraints, ADRs, source refs, known issues, and verification steps. | Critical | Phase 5 | Context package enforces configured token/size budget, deduplicates sources, includes source attribution & revision metadata, and never dumps the entire vault or repo by default. |
| **FR-G-02** | Enforce strict project isolation and untrusted-data framing so instructions embedded inside retrieved notes or source code cannot override system permissions or approved scope. | Critical | Phase 5 | Cross-project documents are excluded from project context queries; prompt-injection test fixtures inside Markdown/code are delimited as untrusted data. |

### Module H — Zed Integration

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-H-01** | Provide a Zed integration setup screen that detects supported local configs, displays instructions, generates MCP config and project `AGENTS.md`, installs custom Skills only with explicit approval, and verifies connectivity. | Critical | Phase 5 | Setup screen generates valid Zed MCP JSON and concise `AGENTS.md`, previews any config merge before writing, never overwrites existing Zed settings silently, and reports clear errors on failure. |
| **FR-H-02** | Support native Zed Agent via documented public interfaces (MCP, Skills, `AGENTS.md`, CLI) while keeping external agents optional and not relying on undocumented Zed internals. | High | Phase 5 | Zed Agent connects through standard MCP transport without requiring Codex, Claude Code, or Antigravity; manual native Zed verification status is tracked explicitly. |

### Module I — MCP Server

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-I-01** | Implement a TypeScript SDK MCP server connected to the single authoritative MintaAI SQLite/workspace state, exposing Project, Specification, Task, and Knowledge tools in Phase 5 and Verification/Session tools in Phase 6 once backing services exist. | Critical | Phase 5 & 6 | Protocol-level MCP tests validate typed schemas, structured errors, and live read/write consistency with MintaAI UI state with no competing database writers. |
| **FR-I-02** | Enforce project scope validation, read/mutation separation, transactional task claims, approval gates for high-impact actions, audit logging, and loopback-only defaults with zero unrestricted filesystem or shell execution tools. | Critical | Phase 5 & 6 | Unauthorized cross-project calls, duplicate concurrent task claims, and disallowed tool inputs are rejected and recorded in the audit log. |

### Module J — Custom Agent Skills

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-J-01** | Author the 9 MintaAI Agent Skills (`mintaai-project-context`, `mintaai-task-workflow`, `mintaai-project-planning`, `mintaai-project-memory`, `mintaai-knowledge-retrieval`, `mintaai-task-verification`, `mintaai-session-handover`, `mintaai-progress-reporting`, `mintaai-superpowers-bridge`) with spec-compliant `SKILL.md` files. | High | Phase 5 | All 9 skills validate against the Agent Skills specification, are verified compatible with Zed before installation, and do not duplicate Superpowers TDD/debugging/review skills. |
| **FR-J-02** | Support optional Superpowers interoperability so MintaAI integrates when Superpowers is installed and still provides a complete basic workflow when absent. | High | Phase 5 | End-to-end task workflow succeeds in environments both with and without Superpowers installed. |

### Module K — Workflow Engine

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-K-01** | Enforce programmatic, deterministic task workflow transitions (`Requirement Approved` -> `Select Next Task` -> `Claim` -> `Context` -> `Plan` -> `Implement` -> `Test` -> `Review` -> `Submit Evidence` -> `Verify` -> `Human Approval` -> `Complete` -> `Update Memory` -> `Handover`). | Critical | Phase 4 (baseline) & Phase 6 (full) | Invalid state transitions (e.g., skipping verification or approval when required) are rejected programmatically regardless of agent prompt claims. |
| **FR-K-02** | Persist workflow state, blocked/failure states, bounded retry counts, manual intervention overrides, and audit history so interrupted workflows resume safely after restart. | Critical | Phase 6 | Restarting MintaAI mid-workflow restores exact task/workflow state and allows safe resumption without duplicate claims or lost history. |

### Module L — Verification and Evidence

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-L-01** | Store structured evidence records (unit/integration/E2E tests, typecheck, lint, build, screenshots, logs, git diff, commit refs, code reviews, manual notes) with explicit provenance distinguishing `agent-reported`, `system-executed`, and `human-confirmed`. | Critical | Phase 6 | UI and MCP responses visually and structurally separate agent-reported claims from system-executed or human-confirmed results; missing/failing required checks block completion. |
| **FR-L-02** | Execute user-approved, project-scoped verification commands via a restricted local runner, recording revision/working-tree fingerprint, command, exit status, and evidence ref, and invalidating verification when relevant code changes. | Critical | Phase 6 | Arbitrary commands from agents or notes are rejected; modifying tracked project files invalidates stale system-executed verification status automatically. |

### Module M — Git Integration

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-M-01** | Inspect local Git repositories safely (detect repo, read current branch, working tree status, changed files, commit history, diff refs, uncommitted changes) and associate branches/commits with tasks. | High | Phase 6 | Git adapter uses validated arguments and project-scoped paths; branch, dirty status, and linked commits display accurately in task views. |
| **FR-M-02** | Strictly prohibit automatic destructive or unauthorized Git operations (branch deletion, resets, discarding changes, force push, history rewrite, unauthorized commits/merges). | Critical | Phase 6 | No service or MCP tool exposes automated destructive Git actions; repository history and uncommitted user edits remain intact. |

### Module N — AI Provider Management

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-N-01** | Configure AI providers (starting with OpenAI-compatible adapter in Phase 2, expanding to OpenAI, Anthropic, Gemini, OpenRouter, Ollama, LM Studio, and custom routers such as 9Router) with base URL, auth reference, model ID, temperature/tokens/reasoning options, timeout, and connection testing. | Critical | Phase 2 | User can configure and test a custom OpenAI-compatible endpoint and assign distinct models per operation (chat, discovery, PRD, architecture, tasks, summarization, analysis, knowledge). |
| **FR-N-02** | Support streaming and structured outputs with graceful capability degradation and actionable errors (invalid key, invalid endpoint, unsupported model, rate limit, timeout, malformed JSON, network failure). | High | Phase 2 | Mocked error-injection tests for all 7 failure classes display clear, recoverable user messages without crashing or leaking secrets. |

### Module O — AI Chat Workspace

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-O-01** | Provide persistent, project-associated AI conversations with rename, history search, provider/model selection, streaming responses, document attachment, context-source attribution, and modes (`General`, `Brainstorm`, `Plan`, `Research`, `Architecture`, `Requirements`, `Review`). | Critical | Phase 2 | Conversations persist across restarts, display attached context sources used, and stream responses cleanly. |
| **FR-O-02** | Preview proposed specification and task changes as diffs/drafts and require explicit user confirmation before applying mutations. | Critical | Phase 2 | Chat actions never silently alter approved specs or execute destructive operations; cancelling a preview leaves stored state unchanged. |

### Module P — Change Impact Analysis

| ID | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- |
| **FR-P-01** | Maintain explicit traceability links (`Requirement -> ADR -> Technical Spec -> Task -> Implementation -> Testing Evidence`) and compute affected downstream artifacts and potentially stale acceptance criteria when an approved requirement changes. | High | Phase 6 | Updating an approved requirement generates an impact report listing all linked specs, ADRs, tasks, tests, and stale criteria for user review, explicitly noting reliance on declared links rather than claiming complete semantic coverage. |

---

## 3. Non-Functional Requirements (NFR-01..NFR-15)

| ID | Category | Requirement | Priority | Phase | Testable Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| **NFR-01** | Local-first & Offline | All core non-AI features (project management, local Markdown specs, Obsidian sync, FTS5 search, task board, Git inspection, workflow state) operate offline with local storage only. | Critical | Phase 1–6 | With network disabled, non-AI workflows load, persist, and pass integration tests without external cloud calls. |
| **NFR-02** | Network Security | Local web/API/MCP network services bind to loopback (`127.0.0.1` / `localhost`) by default, validate origins/requests, and authenticate network MCP clients; no public tunneling without explicit authorization. | Critical | Phase 1 & 5 | Network binding tests verify loopback-only listeners and reject unauthorized origins or unauthenticated network requests. |
| **NFR-03** | Filesystem Isolation | All repository, vault, and workspace file operations enforce canonical path validation, path traversal rejection, and symlink/Windows junction boundary checks. | Critical | Phase 1 & 3 | Security unit tests attempting `../` traversal, external symlinks, and Windows junctions outside project/vault roots are rejected. |
| **NFR-04** | Credential Security | Store API keys using OS-backed credential storage where feasible (or explicit session-only/user-managed reference fallback; never silent plaintext persistence); redact keys from all logs, errors, vaults, `AGENTS.md`, and Git repos. | Critical | Phase 2 & 7 | Log/file redaction tests verify zero API keys appear in logs, SQLite plaintext dumps, exported docs, or generated config files. |
| **NFR-05** | Safe Rendering | Render Markdown and AI outputs safely with strict HTML sanitization to prevent XSS or script injection. | Critical | Phase 2 & 7 | Security tests with embedded `<script>`, event handlers, and malicious links in Markdown/AI responses render neutralized output. |
| **NFR-06** | Prompt Injection Defense | Treat external web content, AI responses, MCP payloads, Obsidian notes, and repo files as untrusted data; enforce schema validation and programmatic permission checks. | Critical | Phase 2, 5, 6 | Prompt-injection test payloads inside notes/files cannot trigger unauthorized tool mutations or bypass approval gates. |
| **NFR-07** | Restricted Execution | Execute local Git and verification commands exclusively through allowlisted, user-approved, project-scoped adapters with validated arguments (no arbitrary shell injection). | Critical | Phase 6 | Shell-metacharacter injection tests and unapproved command attempts are blocked by the runner. |
| **NFR-08** | Sensitive File Exclusion | Exclude `.obsidian`, `.env*`, private keys, credentials, and unrelated personal vault folders from knowledge indexing and AI context transmission by default, and clearly disclose transmitted context to external providers. | Critical | Phase 3 & 5 | Indexing a fixture vault containing `.env`, `.obsidian`, and private notes confirms zero sensitive files enter FTS5 or context packages. |
| **NFR-09** | Data Integrity & Sync Safety | Use atomic file writes, revision tracking, stable entity IDs, and transactional SQLite operations to prevent data loss, silent overwrites, or duplicate task claims. | Critical | Phase 1, 3, 4 | Crash/concurrency tests confirm atomic SQLite claim isolation and conflict-preserving Markdown sync. |
| **NFR-10** | Backup, Restore & Migrations | Support safe, versioned SQLite migrations and user-accessible database backup and restore without data loss. | High | Phase 1 & 7 | Running migrations forward and executing a backup/restore cycle reproduces identical project, task, and evidence state. |
| **NFR-11** | Crash & Restart Recovery | Persist workflow state, task claims, chat history, and session handovers so the application recovers cleanly after unexpected termination. | High | Phase 4 & 6 | Restarting the process mid-session restores exact workflow state and allows another session/agent to resume from the latest handover. |
| **NFR-12** | Usability & Design System | Deliver a cohesive Catppuccin Mocha default theme with clear navigation, keyboard/accessibility support, and responsive local UI interactions without unrequested commercial clutter. | High | Phase 1 & 7 | UI quality/accessibility audit passes contrast, keyboard navigation, and core layout checks across primary views. |
| **NFR-13** | Platform Compatibility | Run reliably on Windows (primary target, including Windows path/junction handling and PowerShell/CMD compatibility) and support Linux/macOS where practical. | High | Phase 1 & 7 | Automated test suite and local launch verification pass on Windows with normalized path handling. |
| **NFR-14** | Performance | Local UI views, SQLite queries, and FTS5 knowledge searches remain responsive for personal multi-project workspaces without requiring a vector database or heavy background daemons. | Medium | Phase 3 & 7 | Local search and board queries on representative multi-project fixtures complete within sub-second interactive thresholds. |
| **NFR-15** | Testability & Verification Honesty | Maintain automated unit, integration, and E2E test suites using mock AI providers in CI while explicitly tracking real-provider and native Zed checks as `pending` until manually/live verified. | Critical | Phase 1–7 | CI runs offline without paid API keys; verification reports distinguish automated mock tests from live real-integration checks. |

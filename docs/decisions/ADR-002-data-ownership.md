---
id: adr-002
title: ADR-002 Data Ownership and Source of Truth
status: accepted
date: 2026-12-10
phase: phase-0
tags:
  - adr
  - data-ownership
  - obsidian
  - sqlite
  - git
---

# ADR-002: Data Ownership and Source of Truth

## Status

Accepted (2026-12-10)

## Context

MintaAI coordinates information across four distinct storage systems: an Obsidian Markdown vault, a local SQLite database, local Git repositories, and full-text search indexes. Without explicit single-source-of-truth boundaries, concurrent edits from the user (in Obsidian or a code editor), MintaAI's UI, and external coding agents (via MCP) would cause split-brain state, silent overwrites, and infinite sync loops.

## Decision

Establish strict, non-overlapping ownership for every category of data:

| Data Category | Authoritative Source | Role of Other Stores |
| :--- | :--- | :--- |
| Project docs, PRDs, specs, ADRs, durable knowledge | **Obsidian Markdown files** (Phase 2: project-scoped local Markdown workspace prior to vault import) | SQLite holds sync metadata, revision hashes, and derived FTS5 index only |
| Operational task state, task claims, dependencies, workflow runs, verification records, application settings, activity logs | **Local SQLite** (`packages/database`) | Markdown task files may render a human-readable projection, never a second authoritative state |
| Source code, branches, commits, diffs | **Git repository** | SQLite stores read-only references (`git_references` in Phase 6) and repository path mappings |
| Full-text search indexes, generated summaries, context bundles | **Derived data** (SQLite FTS5 / ephemeral caches) | Fully rebuildable from authoritative sources; never treated as source of truth |

### Synchronization & Conflict Safety Rules

1. **Stable Entity IDs & Revisions:** Every synchronized Markdown document carries a stable ID in YAML frontmatter; SQLite tracks file path, revision/hash, and last-synced timestamp.
2. **Atomic Writes & External Change Detection:** Writes use temp-file-plus-rename semantics where supported. Filesystem monitoring (Phase 3) detects external Obsidian edits without requiring Obsidian to be open.
3. **No Silent Overwrites:** Conflicting edits between MintaAI and external Markdown modifications trigger explicit conflict detection and user reconciliation (preserving both versions if unresolved).
4. **Operational Projection Reconciliation:** If a user manually edits projected operational metadata (such as task status) inside Obsidian Markdown, MintaAI detects the drift and presents a reconciliation prompt rather than silently overwriting SQLite or looping.
5. **Vault Hygiene & Privacy:** Unknown user YAML frontmatter fields and user-authored notes are preserved verbatim. `.obsidian` configuration directories, secrets, and unrelated private vault folders are excluded from indexing by default.
6. **Phase 2 -> Phase 3 Transition:** Phase 2 uses a project-scoped local Markdown workspace implementing this exact document model so Phase 3 can perform a one-time, conflict-safe import/move into a connected Obsidian vault without maintaining two competing copies.

## Consequences

### Positive
- Eliminates split-brain state between Markdown documentation and operational task/workflow execution.
- Guarantees human ownership of knowledge in portable plain-text Markdown.
- Allows FTS5 search indexes to be wiped and rebuilt safely at any time.

### Negative / Trade-offs
- Requires revision tracking and a reconciliation UI path when users edit projected operational fields in Obsidian.
- Adds a lightweight local Markdown workspace abstraction in Phase 2 before full Obsidian vault integration lands in Phase 3.

## Alternatives Considered

- **SQLite-only storage for all docs and knowledge:** Rejected because it breaks Obsidian-first portability and human-owned plain-text knowledge principles.
- **Markdown-only storage for task state and workflow execution:** Rejected because concurrent agent task claims, transactional state transitions, and dependency DAG validation require ACID guarantees that flat Markdown files cannot provide safely.
- **Bidirectional last-write-wins sync for task status:** Rejected because silent overwrites violate human-in-the-loop safety and cause sync loops.

## Related Documents

- [[ARCHITECTURE]]
- [[DATA-MODEL]]
- [[ADR-001-modular-monolith]]

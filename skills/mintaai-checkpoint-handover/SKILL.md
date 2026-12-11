---
name: mintaai-checkpoint-handover
description: Maintain Git checkpoints, Conventional Commits, persistent memory, and cross-device handover packets for seamless session continuity in MintaAI.
---

# MintaAI Checkpoint & Handover

Use this skill before ending a session, handing work off across devices (Linux, macOS, Windows), or completing a verified milestone.

## Git & Checkpoint Rules

- **Branches:** `main` is stable/verified; `develop` is the default integration branch; use `feature/<task-id>-<name>`, `fix/<task-id>-<name>`, `refactor/<task-id>-<name>`, or `agent/<agent-id>/<task-id>`.
- **Atomic Conventional Commits:** Use `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, or `revert` referencing task/checkpoint IDs where applicable.
- **Secret Hygiene:** Review staged files before committing; never commit `.env`, `.env.local`, API keys, private keys, runtime SQLite databases (`data/*.db`), or personal Obsidian vault notes.
- **Never Fabricate SHAs:** Record `null` when no commit exists, avoid self-referential commit hashes inside committed checkpoint files, and distinguish local commits from remote pushes.
- **Subagent Restriction:** Subagents MUST NOT commit, push, or modify files outside their assigned `allowed_paths` unless explicitly authorized.
- **Prohibited without explicit approval:** Force pushes, destructive history rewrites, deleting existing branches, discarding unrelated work, or pushing/merging directly to `main`.

## Persistent Memory & Handover Workflow

1. **Persist durable learnings via MCP:**
   - Call `mintaai_record_memory` with `{ "projectId": "<id>", "category": "convention | decision | architecture | pitfall", "title": "...", "content": "...", "provenance": "agent:<name>" }` for durable findings that future sessions need.
2. **Generate handover packet:**
   - Call `mintaai_get_handover_packet` with `{ "projectId": "<id>" }` (or `npx pnpm cli handover <projectId>`) to produce a copy-ready Zed/agent handover bundle.
3. **Update continuity docs (Lead Agent):**
   - Update `docs/development/PROGRESS.md`, `HANDOVER.md`, and `CHECKPOINTS.md` with completed tasks, verification evidence, active blockers, and the next recommended task so any machine can resume cleanly after `git pull`.

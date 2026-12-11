---
name: mintaai-task-execution
description: Execute MintaAI tasks using deterministic DAG selection, single-owner claiming, impact analysis, and Obra Superpowers TDD discipline.
---

# MintaAI Task Execution

Use this skill when selecting, claiming, implementing, and updating tasks inside a MintaAI-managed project.

## Deterministic Task Workflow

1. **Select the next ready task:**
   - Call `mintaai_get_next_task` with `{ "projectId": "<id>" }` to get the deterministically recommended unblocked task (or `mintaai_list_tasks` to inspect the full backlog).
2. **Analyze change impact before editing:**
   - Call `mintaai_analyze_impact` with `{ "taskId": "<taskId>" }` to inspect upstream blockers, transitive downstream dependents, and blast radius.
3. **Claim single-owner lock:**
   - Call `mintaai_claim_task` with `{ "taskId": "<taskId>", "owner": "<agent-id>" }` before modifying files. Never work on an already-claimed task without explicit coordination.
4. **Implement with TDD & Scope Discipline:**
   - **With Obra Superpowers (when installed):** Follow Superpowers `test-driven-development`, `systematic-debugging`, and `requesting-code-review` workflows without duplicating their internals.
   - **Standalone fallback (when Superpowers is absent):** Write or update a failing unit/integration test reproducing the requirement or bug first, implement the minimal root-cause fix inside `allowed_paths`, and verify the test passes before refactoring.
   - Stay strictly within assigned `allowed_paths` and acceptance criteria; do not fix unrelated failures silently.
5. **Update task status:**
   - Call `mintaai_update_task_status` with `{ "taskId": "<taskId>", "status": "<status>" }` (`in_progress`, `in_review`, `blocked`, or `done`).
   - Only transition to `done` after all verification gates pass and evidence is recorded via `mintaai-verification-evidence`.

## Guardrails

- Never bypass single-owner claim locks or DAG dependency blocks.
- Keep edits atomic, typed, and aligned with existing project patterns.
- Escalate blockers or architectural changes rather than guessing.

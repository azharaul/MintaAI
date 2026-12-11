---
name: mintaai-verification-evidence
description: Enforce evidence-before-completion verification gates (lint, typecheck, test, build, smoke) and record audit evidence via MintaAI MCP.
---

# MintaAI Verification & Evidence

Use this skill before marking any task, milestone, or checkpoint complete. No task may be marked verified without real, freshly executed evidence.

## Required Verification Gates

Run the relevant workspace commands from the repository root (`MintaAI`):

1. **Lint:** `pnpm lint`
2. **Typecheck:** `pnpm typecheck`
3. **Unit & Integration Tests:** `pnpm test`
4. **Production Build:** `pnpm build`
5. **Live HTTP E2E Smoke:** `pnpm smoke` (verifies SSR routes, REST APIs, security headers, CSRF/Origin rejection, WAL backups & restore guard, 13 MCP tools, and headless CLI against an isolated SQLite DB)

## Recording Verification Evidence via MCP

After executing verification commands, record structured evidence using `mintaai_record_evidence`:

```json
{
  "projectId": "<projectId>",
  "taskId": "<taskId>",
  "kind": "unit_test | integration_test | e2e_smoke | lint | typecheck | build | hallmark_audit",
  "status": "passed | failed | skipped",
  "command": "pnpm test",
  "summary": "Concise verified pass/fail counts and key observations"
}
```

## Non-Negotiable Integrity Rules

- **Evidence before completion:** Run checks *after* the final edit, not before.
- **Zero fabrication:** Never invent test counts, exit codes, screenshots, or audit passes.
- **Honest limitations:** If a check cannot run due to a genuine environment constraint (for example, missing headless browser binaries or offline sandbox), record `skipped` or document the exact limitation transparently instead of claiming a pass.
- **No secret leakage:** Never paste `.env` contents, API keys, tokens, or machine-specific credentials into evidence summaries.

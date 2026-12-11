---
id: dev-agent-registry
title: MintaAI Agent Registry
type: agent-registry
status: active
updated: 2026-12-11T05:48:00Z
---

# MintaAI — Agent Registry

| Agent ID   | Role                            | Current Task | Status    | Branch  | Allowed Scope                                                       | Completed Tasks                       | Blockers                                   | Last Checkpoint |
| ---------- | ------------------------------- | ------------ | --------- | ------- | ------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------ | --------------- |
| Lead Agent | Technical Lead & Orchestrator   | CD-007 / Loop | Active    | develop | Repository-wide                                                     | INIT-001, P1..P7, CD-001, CD-007      | `gh` HTTP 401 auth (push blocked); no Obsidian on Linux host | CP-0071         |
| SA-01      | Product Analyst                 | —            | Completed | develop | `docs/product/*`                                                    | INIT-002                              | None                                       | CP-0002         |
| SA-02      | Software Architect              | —            | Completed | develop | `docs/architecture/*`, `docs/decisions/*`, core service audits      | INIT-003, CD-001 (`sub_3`)            | None                                       | CP-0070         |
| SA-03      | Frontend Engineer               | —            | Completed | develop | `apps/web/src/components/*`, `apps/web/src/app/*`                   | P1-005, CD-004 (`sub_7`)              | None                                       | CP-0070         |
| SA-04      | UI/UX Designer                  | —            | Completed | develop | `DESIGN.md`, `tokens.css`, `globals.css`, Hallmark UI compliance    | INIT-004, CD-001 (`sub_2`), CD-004 (`sub_7`) | None                                       | CP-0070         |
| SA-05      | Backend Engineer                | —            | Completed | develop | `packages/shared/*`, `packages/core/*`                              | P1-002, CD-002 (`sub_5`), CD-005 (`sub_8`) | None                                       | CP-0070         |
| SA-06      | Database & Persistence Engineer | —            | Completed | develop | `packages/database/*`, `packages/core/src/backup.service.ts`        | P1-003, CD-002 (`sub_5`), CD-005 (`sub_8`) | None                                       | CP-0070         |
| SA-07      | AI & Context Engineer           | —            | Completed | develop | `skills/mintaai-*`, prompt/context orchestration                    | CD-006 (`sub_9`)                      | None                                       | CP-0070         |
| SA-08      | Integration Engineer            | —            | Completed | develop | `packages/core/src/{agent-runtime,workflow}.service.ts`, MCP & Git  | P1-004, CD-001 (`sub_3`), CD-005 (`sub_8`) | None                                       | CP-0070         |
| SA-09      | QA & Security Engineer          | —            | Completed | develop | `docs/security/*`, `apps/web/src/proxy.ts`, `apps/web/src/__tests__/*` | INIT-005, CD-001 (`sub_1`), CD-003 (`sub_6`) | None                                       | CP-0070         |
| SA-10      | DevOps & Documentation Engineer | —            | Completed | develop | `README.md`, `CHANGELOG.md`, `.env.example`, `.nvmrc`, `scripts/smoke-e2e.mjs`, `docs/development/*` | INIT-006, CD-001 (`sub_4`), CD-006 (`sub_9`), CD-007 | None                                       | CP-0071         |

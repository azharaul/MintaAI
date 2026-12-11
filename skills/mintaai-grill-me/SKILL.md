---
name: mintaai-grill-me
description: Run a structured decision-tree discovery interview before writing a PRD, requirements, architecture, tech spec, or roadmap so every ambiguous branch is settled with the user first.
---

# MintaAI Grill-Me Discovery Interview

Use this skill whenever the user brings a new project idea, major feature, or vague plan and wants to turn it into rock-solid specifications (`PRD` -> `Requirements` -> `Architecture` -> `Tech Spec` -> `Roadmap`).

## Core Protocol (Inspired by `/grill-me`)

1. **Map the decision tree before writing any spec.**
   Identify every unresolved product, scope, UX, data, security, and architecture branch:
   - Target user & primary job-to-be-done
   - Must-have MVP scope vs. explicit non-goals
   - Core workflows, edge cases, and failure modes
   - Data ownership, integrations, auth/privacy, and platform constraints
   - Concrete success criteria

2. **Ask only the current frontier of answerable questions.**
   - Group 2–4 high-leverage, mutually independent questions per round.
   - Never ask downstream questions that depend on an earlier unsettled decision.
   - If a question can be answered by reading the local repository or existing MintaAI specs, inspect those first instead of asking the user.

3. **Always provide a recommended answer and quick options.**
   - For each question, explain briefly *why it matters*, give your pragmatic **recommended answer**, and offer 2–4 concise options so the user can quickly confirm or override.

4. **Converge into a settled brief & step-by-step document checklist.**
   - Track settled decisions cumulatively across rounds until shared understanding is reached (typically 1–3 rounds).
   - Once ready, feed the settled brief into MintaAI's progressive specification flow:
     1. **PRD** (`prd`)
     2. **Requirements** (`requirements`)
     3. **Architecture** (`architecture`)
     4. **Tech Spec** (`tech_spec`)
     5. **Roadmap** (`roadmap`)
   - Present each generated document for explicit human approval before saving (`POST /api/planner/approve`).

## API Entrypoint

- Interactive rounds in MintaAI Web UI use `POST /api/planner/grill-me` with `{ projectId, ideaPrompt, constraints?, targetArtifact?, history }`.
- Pass the resulting `synthesizedBrief` as `discoveryContext` to `POST /api/planner/generate` when drafting the specification.

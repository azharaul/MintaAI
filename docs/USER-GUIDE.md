# MintaAI User Guide

> **Build with context.**  
> A practical step-by-step guide to installing, configuring, and using **MintaAI** as your local-first control plane for AI-assisted software development (especially alongside **Zed** and **Obsidian**).

---

## Table of Contents

1. [What Is MintaAI & Core Workflow](#1-what-is-mintaai--core-workflow)
2. [Prerequisites & Installation](#2-prerequisites--installation)
3. [Step 1 — Configure an AI Provider (`/settings`)](#3-step-1--configure-an-ai-provider-settings)
4. [Step 2 — Create & Manage Projects (`/projects`)](#4-step-2--create--manage-projects-projects)
5. [Step 3 — Plan Projects with AI Planner Studio & Free Chat (`/planner`)](#5-step-3--plan-projects-with-ai-planner-studio--free-chat-planner)
6. [Step 4 — Manage Specs, UI/UX, Tasks DAG, Knowledge & Memory](#6-step-4--manage-specs-uiux-tasks-dag-knowledge--memory)
7. [Step 5 — Connect Zed & Coding Agents (MCP, `AGENTS.md`, Skills)](#7-step-5--connect-zed--coding-agents-mcp-agentsmd-skills)
8. [Database Backup, Restore & Data Export](#8-database-backup-restore--data-export)
9. [Quick Navigation & Keyboard Shortcuts](#9-quick-navigation--keyboard-shortcuts)
10. [Headless CLI Reference (`npx pnpm cli`)](#10-headless-cli-reference-npx-pnpm-cli)
11. [Local Security & Troubleshooting](#11-local-security--troubleshooting)

---

## 1. What Is MintaAI & Core Workflow

MintaAI is a **local-first control plane** (running on `http://127.0.0.1:3000`, backed by a local SQLite database and portable Obsidian Markdown files) that keeps your project context structured instead of scattered across transient AI chat logs.

Role of each tool in your ecosystem:

| Component              | Primary Role                                                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **MintaAI**            | Central control plane for specifications, roadmaps, DAG tasks, persistent memory, workflows, Git checkpoints, and verification evidence. |
| **Obsidian Vault**     | Portable Markdown/YAML knowledge store that stays human-readable and is automatically synced and indexed by MintaAI via SQLite FTS5.     |
| **Zed / Coding Agent** | Code editor and execution agent connected directly to MintaAI via its live **MCP Server** (24 tools), exported `AGENTS.md`, and Skills.  |
| **Git**                | Authoritative source history (inspected safely by MintaAI using shell-free `execFile` calls).                                            |

Recommended daily workflow:

1. **One-time setup:** Start the MintaAI server, add an AI Provider in `/settings`, and register the MCP server in Zed.
2. **Start a project:** Create a project in `/projects` with its local folder, then run a **Grill-Me Discovery** session in `/planner` to generate a coordinated spec bundle (`PRD`, `Requirements`, `Architecture`, `UI/UX`, `Tech Spec`, `Roadmap`).
3. **Bootstrap workspace:** Click **Approve & Setup Workspace** (automatically saves versioned specs, creates/syncs your Obsidian Vault & Project Memory, runs the **Workspace Bootstrapper** for Milestones/DAG Tasks/ADRs/Workflow/Evidence Checklist, and **auto-exports `AGENTS.md`** into your project folder).
4. **Implement in Zed:** Open your project folder in Zed — `AGENTS.md` is already in place, so your coding agent can immediately pull project context and tasks through MintaAI's MCP tools.
5. **Close sessions cleanly:** Record verification evidence, Git checkpoints, and handover packets so your next session resumes with zero lost context.

---

## 2. Prerequisites & Installation

### Prerequisites

- **Node.js** `>= 22.0.0` (matches `.nvmrc` = `22` and `package.json`)
- **pnpm** `12.x` (on Windows/Git Bash you can run `npx pnpm ...` without a global install)
- **Git** (optional, for automatic branch and commit detection)
- **Zed** or another **MCP-compatible** coding agent (optional, for coding-agent orchestration)
- **AI Provider** (local such as Ollama / LM Studio, or cloud such as OpenRouter / OpenAI / Google Gemini OpenAI-compatible endpoints)

### Install & Start the Server

Run the following commands from the `MintaAI` repository root:

```bash
# 1. Install all monorepo dependencies
npx pnpm install

# 2. (Optional) Copy the example env file if you want to customize DB path or CLI URL
cp .env.example .env

# 3. Start the local development server (localhost only: http://127.0.0.1:3000)
npx pnpm dev
```

Once running, open your browser to:

```text
http://127.0.0.1:3000
```

> **Note:** Keep the `npx pnpm dev` terminal running while using the Web UI, Headless CLI, or Zed MCP server. For production mode, run `npx pnpm build` followed by `npx pnpm --filter @mintaai/web start`.
>
> **Key Environment Variables:**
>
> - `MINTAAI_DB_PATH` — Local SQLite database file path (default: `./data/mintaai.db`).
> - `MINTAAI_BACKUP_DIR` — Local backup directory (default: `./data/backups`).
> - `MINTAAI_URL` — Base URL used by the Headless CLI and MCP endpoint metadata (default: `http://127.0.0.1:3000`).

### Quality & Verification Commands (Optional)

```bash
npx pnpm typecheck  # TypeScript check across all 4 monorepo packages
npx pnpm lint       # ESLint check
npx pnpm test       # Run the full Vitest suite (195 tests across 32 files)
npx pnpm build      # Production Next.js build (71 routes)
npx pnpm smoke      # Live HTTP E2E smoke test (requires server on 127.0.0.1:3000)
```

---

## 3. Step 1 — Configure an AI Provider (`/settings`)

AI Planner Studio and Free Chat require at least one active OpenAI-compatible AI provider.

1. Open **Settings** (`/settings`) or press `G` then `S`.
2. In **AI Providers**, click **Add Provider** or choose one of the **quick presets**:
   - **Ollama (Local):** Base URL `http://127.0.0.1:11434/v1` (API Key optional).
   - **LM Studio (Local):** Base URL `http://127.0.0.1:1234/v1` (API Key optional).
   - **OpenRouter:** Base URL `https://openrouter.ai/api/v1`.
   - **OpenAI:** Base URL `https://api.openai.com/v1`.
   - **Gemini (Compat):** Base URL `https://generativelanguage.googleapis.com/v1beta/openai`.
   - **Custom (`openai_compatible`):** Any other OpenAI-compatible gateway or local proxy.
3. Click **Test Connection** to verify the endpoint responds cleanly (`ok`).
4. Mark a provider as **Default** or toggle it enabled/disabled without deleting its configuration.

> **Security:** API keys are redacted across all UI responses, error messages, activity logs, and JSON snapshot exports. MintaAI also blocks cloud metadata endpoints (such as `169.254.169.254`, IPv6 link-local/IMDS, and `100.100.100.200`) to prevent SSRF.

---

## 4. Step 2 — Create & Manage Projects (`/projects`)

1. Open **Projects** (`/projects`) or press `G` then `P`.
2. Click **New Project** (or press `Ctrl+K` → _New Project_).
3. Fill in the project details:
   - **Project Name:** Your application or workspace name (custom slug is auto-generated and editable under _Advanced options_).
   - **Local Project Folder (required):** Enter your local directory path **or** click **Browse** to open the in-app **Local Folder Picker**. Inside the picker you can navigate drives/directories and **create, rename, or safely delete** project folders directly (protected against deleting system directories, home, or the active MintaAI app folder via `fs.realpath()` checks).
   - **Project Idea / Short Summary (optional):** Briefly describe what you want to build.
4. Choose one of the two creation actions:
   - **Create & Plan with AI (1-Step):** Saves the project and opens **AI Planner** immediately — if you entered a project idea, Round 1 discovery starts automatically without retyping.
   - **Create Project Only:** Registers the project without jumping straight into the Planner.
5. If the folder contains a `.git` repository, MintaAI automatically detects its active branch and repository status.

### Archiving vs. Permanently Deleting a Project

From the project list or project detail page, you have two lifecycle options:

- **Archive Project:** Hides the project from active views while preserving all history in SQLite (still accessible via archive filters).
- **Delete Permanently:** Permanently deletes all project records (specs, tasks, memory, sessions, evidence, workflows, and FTS5 index entries) from MintaAI's SQLite database. **Your source code files and Obsidian Vault folders on disk are never deleted.**

---

## 5. Step 3 — Plan Projects with AI Planner Studio & Free Chat (`/planner`)

**AI Planner** (`/planner`, shortcut `G` then `L`) turns raw ideas into structured, agent-ready technical specifications and includes a full split-pane Free Chat workspace.

### Guided Grill-Me Discovery to Ready Workspace

1. **Select Project & Provider:** Pick the target project and AI provider in the Planner header.
2. **Start a Grill-Me Session:** Describe your product or feature idea. The AI asks structured multi-round discovery questions to clarify scope, technical constraints, user flows, edge cases, and priorities before writing specs.
3. **Generate a Multi-File Spec Bundle:** Once key decisions are settled, generate up to 6 coordinated documents together:
   - `PRD` (Product Requirements Document)
   - `Requirements` (Functional & non-functional requirements)
   - `Architecture` (System & data architecture)
   - `UI/UX` (Screen flows, layouts, component specs, and accessibility guidelines)
   - `Tech Spec` (Concrete implementation details)
   - `Roadmap` (Phased delivery milestones)
4. **Conversational Revisions:** Request targeted changes in chat — the Planner updates only the affected spec files without starting over.
5. **Cancel + Prompt Rollback:** If an AI request takes too long or heads in the wrong direction, click **Cancel**. The request aborts end-to-end on the server (`HTTP 499`), writes zero partial records to SQLite, and restores your last prompt into the input box for editing.
6. **Approve & Setup Workspace (1-Click):** When the bundle looks right, click **Approve & Setup Workspace** (optional vault folder and export settings are available under _Advanced settings_):
   - Saves all documents as versioned specs, syncs them to your Obsidian Vault (auto-creating the vault folder if missing), and exports to `docs/mintaai/` inside your workspace.
   - Captures settled Grill-Me decisions into **Project Memory**.
   - Runs **Auto-Bootstrap Workspace** to generate Milestones & DAG Tasks (`tasks`), Architecture Decision Records (`adrs`), core memories (`memory`), initial Workflow Run (`workflow`), and Verification Checklist (`evidence_checklist`).
   - **Auto-exports `AGENTS.md`** into your local project folder by default (controlled by _Auto-export `AGENTS.md` for Zed & coding agents_ under _Advanced settings_) so your project is immediately ready to open in Zed without any manual export step.
   - If you update specs later or create a project manually, secondary **Refresh ... from Specs** / **Generate ... with AI** actions remain available in Tasks, Workflow, Memory, and Evidence.

### Split-Pane Free Chat Workspace

Switch to the **Free Chat** tab in the top-right of `/planner` for open-ended brainstorming, research, or technical review without modifying your specification documents:

- **Thread Sidebar:** Filter between **Active** and **Archived** threads, switch scope between **This project** and **All**, search threads by title/mode, and create threads in 7 modes (`plan`, `brainstorm`, `requirements`, `architecture`, `research`, `review`, `general`).
- **Three-Dots Thread Menu (`⋮`):** Rename, Archive/Restore, or Delete any thread cleanly. Archived threads are enforced read-only on both UI and server (`HTTP 409`).
- **Edit & Regenerate:** Click **Edit** on any previously sent user prompt to revise it and regenerate the AI reply, deterministically pruning downstream turns in SQLite (`rowid ASC`).
- **Safe Markdown & Transcript Export:** Assistant replies render cleanly via `SafeMarkdownPreview`, and you can copy individual messages or copy/download the full thread transcript as Markdown.

---

## 6. Step 4 — Manage Specs, UI/UX, Tasks DAG, Knowledge & Memory

Inside any project (`/projects/[id]`), the project sidebar focuses on **6 core sections** (`Overview`, `Specs`, `Tasks`, `Workflow`, `Memory`, `Evidence`):

| Section                                                               | Purpose                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Overview** (`/projects/[id]`)                                       | Project status summary, _Document Progress Checklist_ (click any completed doc to open it directly in Specs), Git info, and 1-click copy/export actions for Project ID, Context Packet, and `AGENTS.md`.                                                                                                                                                                                               |
| **Specs** (`/projects/[id]/specs`)                                    | **Unified Tabbed Specs Hub** covering all 14 specification types (`All`, `PRD`, `Requirements`, `Architecture`, `UI/UX`, `Tech Spec`, `Roadmap`, `Decisions (ADRs)`, plus custom types) with clean rendered **Markdown Preview** + **Raw MD** toggle, drag-to-resize viewer height & **Expand/Compact** toggle, delete confirmation modal, status filtering, approval lock, and 1-click bundle export. |
| **Tasks & DAG** (`tasks`)                                             | Milestones and tasks across 7 statuses (`backlog`, `ready`, `in_progress`, `in_review`, `blocked`, `done`, `cancelled`), 4 priorities (`critical`, `high`, `medium`, `low`), acceptance criteria, **DAG dependencies** (automatic cycle rejection with `409`), single-owner **claim/release locks**, deterministic **Next Task** recommendations, and **Change-Impact Analyzer**.                      |
| **Vault** (`vault` → `/knowledge`) & **Knowledge Hub** (`/knowledge`) | Safe Obsidian vault sync (automatically excludes `.obsidian`, `.git`, `.env`), YAML frontmatter/tag/wikilink parsing, instant **SQLite FTS5** search, and `obsidian://` deep links.                                                                                                                                                                                                                    |
| **Memory** (`memory`)                                                 | Structured 9-category persistent memory (`architecture_decision`, `convention`, `constraint`, `troubleshooting`, `domain_fact`, `workflow_note`, `preference`, `lesson_learned`, `handover`) with verification status and provenance.                                                                                                                                                                  |
| **Workflow & Checkpoints** (`workflow`)                               | Multi-step workflow runs (`active`, `paused`, `blocked`, `completed`, `cancelled`) and verified Git checkpoint ledgers.                                                                                                                                                                                                                                                                                |
| **Evidence** (`evidence`)                                             | Verification evidence ledger covering 8 kinds (`lint`, `typecheck`, `unit_test`, `integration_test`, `e2e_test`, `build`, `security_check`, `manual_review`) with `passed`, `failed`, or `skipped` status.                                                                                                                                                                                             |

---

## 7. Step 5 — Connect Zed & Coding Agents (MCP, `AGENTS.md`, Skills)

MintaAI is **Zed-first**, while working seamlessly with any MCP- or CLI-compatible coding agent.

### A. Configure MCP in Zed

Add the `mintaai` context server to your Zed `settings.json`:

```json
{
  "context_servers": {
    "mintaai": {
      "url": "http://127.0.0.1:3000/api/mcp"
    }
  }
}
```

Ensure the MintaAI server is running (`http://127.0.0.1:3000`), then verify the `mintaai` indicator turns green in Zed's Agent panel. You can also check live diagnostics in `/integrations` or via `npx pnpm cli mcp-tools`.

### B. `AGENTS.md` & Agent Skills (Auto-Exported by AI Planner)

- **Automatic via AI Planner (Default):** When you run **Approve & Setup Workspace** in **AI Planner** (`/planner`), MintaAI **automatically generates and writes `AGENTS.md`** into your project's root folder (`Auto-export AGENTS.md for Zed & coding agents` is enabled by default whenever a local folder is set). You do **not** need to export it manually before opening your project in Zed.
- **Manual Export / Re-Sync (Optional):** If you created a project without AI Planner, unchecked auto-export, or later added new approved specs/verified memories and want to refresh `AGENTS.md`, you can re-export anytime from your project's **Overview** page, **Agents** (`/agents`), or via CLI (`npx pnpm cli agents-md <projectId> --export`).
- **Agent Skills (Optional):** Export any of the 6 project-local skills (`mintaai-grill-me`, `mintaai-project-context`, `mintaai-task-execution`, `mintaai-verification-evidence`, `mintaai-checkpoint-handover`, `mintaai-hallmark-ui-audit`) atomically to `.agents/skills/<slug>/SKILL.md` from **Agents** (`/agents`).

### C. Complete List of 24 Live MCP Tools (`mintaai-mcp`)

Connected agents automatically discover all 24 tools at `/api/mcp`:

- **Projects, Context & Specifications (5 tools):**
  - `mintaai_list_projects` — List all registered local projects.
  - `mintaai_get_project` — Fetch detailed project metadata and summary metrics.
  - `mintaai_get_project_context` — Assemble a unified project context packet (specs, verified memories, active tasks, workflows).
  - `mintaai_list_specifications` — List versioned project specifications.
  - `mintaai_get_handover_packet` — Generate a Markdown handover packet for a fresh session.
- **Task Management & Change-Impact (7 tools):**
  - `mintaai_list_tasks` — List tasks (filterable by status/milestone).
  - `mintaai_get_next_task` — Recommend the highest-priority unblocked next task.
  - `mintaai_create_task` — Create a new task with code, priority, and acceptance criteria.
  - `mintaai_claim_task` — Acquire a single-owner lock on a task.
  - `mintaai_release_task` — Release an active task claim lock.
  - `mintaai_update_task_status` — Update task progress status.
  - `mintaai_analyze_impact` — Run reverse-DAG transitive blast-radius analysis.
- **Knowledge Vault & Memory (4 tools):**
  - `mintaai_search_knowledge` — Search indexed Obsidian notes and knowledge via SQLite FTS5.
  - `mintaai_list_memories` — List project memories.
  - `mintaai_record_memory` — Record a memory item with provenance.
  - `mintaai_create_memory` — Create a structured memory entry.
- **Workflows, Checkpoints & Verification Evidence (7 tools):**
  - `mintaai_list_workflows` / `mintaai_create_workflow` / `mintaai_update_workflow` — Manage persistent workflow runs.
  - `mintaai_list_checkpoints` / `mintaai_record_checkpoint` — List and record Git checkpoints.
  - `mintaai_list_evidence` / `mintaai_record_evidence` — List and record test/lint/build verification evidence.
- **Agent Skills (1 tool):**
  - `mintaai_list_skills` — List registered Agent Skills in the workspace/project.

### D. Ready-to-Use Opening Prompt for Zed

When starting a new coding session in Zed on a connected project:

```text
Read this project's context from MintaAI (mintaai_get_project_context) and check the next unblocked task (mintaai_get_next_task). Claim the task before editing code, run verification checks when done, then record the results with mintaai_record_evidence and update the task status.
```

---

## 8. Database Backup, Restore & Data Export

All structured MintaAI state is stored in a local SQLite database in WAL mode.

### Backup & Integrity Verification

- **Via Web UI:** Use **Quick WAL Backup** on **Overview** (`/`), or open **Settings** (`/settings`) → **Database Backups**.
- **Via CLI:**
  ```bash
  npx pnpm cli backup    # Creates a WAL-safe backup (VACUUM INTO) + PRAGMA integrity_check
  npx pnpm cli backups   # Lists available local backup files
  ```

### Safe Verified Restore

Restoring always verifies the backup file's SQLite integrity first and automatically creates a **pre-restore safety backup** of your live database before swapping files.

- **Via Web UI:** In `/settings` → choose a backup file → click **Restore** and confirm.
- **Via CLI:**
  ```bash
  npx pnpm cli backup-restore <backup-filename.db> --confirm
  ```

### Snapshots & Exports

- **Redacted JSON Snapshot:** Export all workspace records as JSON (API keys automatically redacted) from `/settings`, `Ctrl+K`, or `npx pnpm cli snapshot`.
- **Activity Log CSV/JSON:** Open `/activity` (`G` then `T`) to export activity logs safely (with OWASP CSV formula-injection protection).
- **1-Click Markdown Exports:** Available across Overview, Specs Bundles, Tasks, Knowledge Hub, Memory, Evidence, and Workflow pages.

---

## 9. Quick Navigation & Keyboard Shortcuts

Press `?` on any page to open the Keyboard Shortcuts modal.

### Global Shortcuts

| Shortcut              | Action                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `Ctrl+K` (or `Cmd+K`) | Open **Global Search & Command Palette** (search projects, tasks/codes, specs, Obsidian notes, memories, or actions) |
| `Ctrl+B` (or `Cmd+B`) | Toggle the left navigation sidebar                                                                                   |
| `?`                   | Open / close the Keyboard Shortcuts modal                                                                            |
| `Esc`                 | Close the active modal, Command Palette, or menu                                                                     |

### Quick Jump (Press `G`, then destination key)

| Key Sequence | Destination                    |
| ------------ | ------------------------------ |
| `G` then `O` | Overview (`/`)                 |
| `G` then `P` | Projects (`/projects`)         |
| `G` then `L` | AI Planner (`/planner`)        |
| `G` then `K` | Knowledge (`/knowledge`)       |
| `G` then `A` | Agents (`/agents`)             |
| `G` then `T` | Activity (`/activity`)         |
| `G` then `I` | Integrations (`/integrations`) |
| `G` then `S` | Settings (`/settings`)         |

---

## 10. Headless CLI Reference (`npx pnpm cli`)

While the local server is running (default `http://127.0.0.1:3000`, configurable via `MINTAAI_URL`), you can control MintaAI directly from the terminal with 22 built-in commands:

```bash
npx pnpm cli --help
```

| Category               | Command                            | Purpose                                               |
| ---------------------- | ---------------------------------- | ----------------------------------------------------- |
| **System & Search**    | `health`                           | Check API health, WAL mode, and integration telemetry |
|                        | `search <query>`                   | Search across projects, tasks, FTS5 notes & memories  |
| **Projects & Context** | `projects`                         | List all local projects                               |
|                        | `context <projectId>`              | Fetch unified project context packet                  |
|                        | `specs <projectId> [docType]`      | List versioned project specifications                 |
| **Tasks & Impact**     | `tasks <projectId> [status]`       | List tasks and active claim owners                    |
|                        | `next <projectId>`                 | Recommend next unblocked task                         |
|                        | `impact <taskId>`                  | Run reverse-DAG change-impact analysis                |
| **Backup & Export**    | `backup`                           | Create a WAL-safe backup + SQLite integrity check     |
|                        | `backups`                          | List local backup files                               |
|                        | `backup-restore <file> --confirm`  | Restore a verified backup (requires `--confirm`)      |
|                        | `snapshot`                         | Print secret-redacted JSON snapshot to stdout         |
| **Zed, Agents & MCP**  | `agents-md <projectId> [--export]` | Preview or export `AGENTS.md` into project workspace  |
|                        | `handover <projectId>`             | Print Markdown Zed Handover packet                    |
|                        | `sessions [projectId] [status]`    | List recorded agent sessions                          |
|                        | `skills [projectId]`               | List registered Agent Skills                          |
|                        | `mcp-tools`                        | List all 24 live MCP tools from `/api/mcp`            |
|                        | `mcp-call <toolName> [jsonArgs]`   | Invoke any MCP tool directly from the terminal        |
| **Audit & History**    | `evidence <projectId>`             | List project verification evidence                    |
|                        | `checkpoints <projectId>`          | List recorded Git checkpoints                         |
|                        | `workflows <projectId>`            | List persistent workflow runs                         |
|                        | `memories [projectId] [category]`  | List persistent project memories                      |

---

## 11. Local Security & Troubleshooting

### Built-In Security Protections

- **Localhost-Only & CSRF/Host Guard:** Enforces loopback hosts (`127.0.0.1` / `localhost` / `[::1]`) with `Origin`/`Sec-Fetch-Site` validation, strict CSP, and hardened HTTP security headers.
- **Path & Filesystem Safety:** Validates all workspace, folder picker, and vault paths (blocking path traversal, UNC/mixed-slash bypasses, control characters, NTFS Alternate Data Streams, symlink ancestors via `fs.realpath()`, and OS system subtrees). Vault sync automatically skips `.git`, `.obsidian`, and `.env`.
- **SSRF & Secret Hygiene:** Blocks cloud metadata and link-local addresses on AI provider URLs both at save time and fetch time, and redacts API keys from responses and error logs.

### Common Issues & Solutions

| Symptom                                            | Cause & Fix                                                                                                                                                                                                |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`pnpm: command not found` in Windows Git Bash**  | Run commands with `npx pnpm <command>` (e.g., `npx pnpm dev`, `npx pnpm cli health`).                                                                                                                      |
| **`mintaai` MCP server shows disconnected in Zed** | Verify `npx pnpm dev` is running on `http://127.0.0.1:3000`, check that Zed's `settings.json` URL is `http://127.0.0.1:3000/api/mcp`, test with `npx pnpm cli mcp-tools`, then restart the context server. |
| **AI Planner fails to generate or times out**      | Open `/settings` and click **Test Connection**. For Ollama/LM Studio, verify the local model server is running and the configured model is pulled.                                                         |
| **Obsidian Vault folder was deleted manually**     | Run **Approve & Save** in Planner or trigger a vault sync from the project — MintaAI safely recreates the required vault folder automatically.                                                             |
| **Port `3000` is already in use**                  | Stop the conflicting process, or start MintaAI on another port and update `MINTAAI_URL` (for CLI) plus `context_servers.mintaai.url` in Zed.                                                               |

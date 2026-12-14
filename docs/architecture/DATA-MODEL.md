---
id: arch-data-model
title: MintaAI Data Model Specification
status: accepted
phase: v1.0.1
updated: 2026-12-14
tags:
  - architecture
  - data-model
  - sqlite
  - drizzle
---

# MintaAI Data Model Specification

## 1. Schema Conventions & Integrity Rules

All operational state is stored in a normalized local SQLite database managed via **Drizzle ORM** inside `packages/database` (see [[ADR-002-data-ownership]] and [[ADR-003-sqlite-and-toolchain]]).

- **Primary Keys:** Stable opaque string IDs (`TEXT`, ULID or UUIDv7) generated in application code for time-sortable, collision-free identifiers (except key-value settings keyed by canonical `key`).
- **Timestamps:** All timestamps are stored as **UTC ISO-8601 strings** (`TEXT`, e.g. `2026-12-10T16:45:00.000Z`) and converted to the user's local timezone only in the presentation layer.
- **Referential Integrity:** `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` are enforced on every database connection.
- **Validation:** Every write payload is validated against Zod schemas in `packages/shared` prior to persistence.
- **Transactions & Migrations:** Multi-row writes run inside explicit SQLite transactions. Schema changes are versioned exclusively through Drizzle SQL migrations.
- **Complete Implemented Schema (`v1.0.1`):** All **19 normalized tables** in `packages/database/src/schema.ts` plus the derived **`knowledge_notes_fts`** SQLite FTS5 virtual table in `packages/database/src/client.ts` are active and created idempotently on startup.

---

## 2. Core Foundation Tables (`projects`, `project_repositories`, `activity_logs`, `application_settings`)

These four foundational tables support Project Hub, Repository Mapping, Settings, and the Activity Audit Trail.

```mermaid
erDiagram
    projects ||--o{ project_repositories : "has"
    projects ||--o{ activity_logs : "records"

    projects {
        text id PK
        text slug UK
        text name
        text description
        text status
        text local_workspace_path
        text created_at
        text updated_at
        text archived_at
    }

    project_repositories {
        text id PK
        text project_id FK
        text name
        text local_path
        text default_branch
        text remote_url
        integer is_primary
        text created_at
        text updated_at
    }

    activity_logs {
        text id PK
        text project_id FK
        text actor_type
        text actor_id
        text action
        text entity_type
        text entity_id
        text summary
        text metadata_json
        text created_at
    }

    application_settings {
        text key PK
        text value_json
        text scope
        text updated_at
    }
```

### 2.1 `projects`

Stores top-level personal software projects managed by MintaAI.

| Column                 | SQLite Type | Drizzle Type                                 | Constraints                                                      | Description                                                                                   |
| :--------------------- | :---------- | :------------------------------------------- | :--------------------------------------------------------------- | :-------------------------------------------------------------------------------------------- |
| `id`                   | `TEXT`      | `text('id').primaryKey()`                    | `PRIMARY KEY`                                                    | Stable ULID/UUIDv7 project identifier                                                         |
| `slug`                 | `TEXT`      | `text('slug').notNull().unique()`            | `NOT NULL`, `UNIQUE`                                             | URL-safe canonical project slug                                                               |
| `name`                 | `TEXT`      | `text('name').notNull()`                     | `NOT NULL`                                                       | Human-readable project title                                                                  |
| `description`          | `TEXT`      | `text('description')`                        | Nullable                                                         | Short project summary                                                                         |
| `status`               | `TEXT`      | `text('status').notNull().default('active')` | `NOT NULL`, `CHECK (status IN ('active', 'paused', 'archived'))` | Operational lifecycle status                                                                  |
| `local_workspace_path` | `TEXT`      | `text('local_workspace_path')`               | Nullable                                                         | Optional local Markdown workspace directory (used in Phase 2 prior to Obsidian vault binding) |
| `created_at`           | `TEXT`      | `text('created_at').notNull()`               | `NOT NULL`                                                       | UTC ISO-8601 creation timestamp                                                               |
| `updated_at`           | `TEXT`      | `text('updated_at').notNull()`               | `NOT NULL`                                                       | UTC ISO-8601 last-modified timestamp                                                          |
| `archived_at`          | `TEXT`      | `text('archived_at')`                        | Nullable                                                         | UTC ISO-8601 archive timestamp when `status = 'archived'`                                     |

**Indexes:**

- `idx_projects_status` on `(status)`
- `idx_projects_updated_at` on `(updated_at DESC)`

---

### 2.2 `project_repositories`

Maps one or more local Git repositories to a project safely without mutating repository contents.

| Column           | SQLite Type | Drizzle Type                                                                          | Constraints                                       | Description                                             |
| :--------------- | :---------- | :------------------------------------------------------------------------------------ | :------------------------------------------------ | :------------------------------------------------------ |
| `id`             | `TEXT`      | `text('id').primaryKey()`                                                             | `PRIMARY KEY`                                     | Stable ULID/UUIDv7 repository mapping ID                |
| `project_id`     | `TEXT`      | `text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' })` | `NOT NULL`, `FK -> projects.id ON DELETE CASCADE` | Owning project                                          |
| `name`           | `TEXT`      | `text('name').notNull()`                                                              | `NOT NULL`                                        | Display label for the repository                        |
| `local_path`     | `TEXT`      | `text('local_path').notNull()`                                                        | `NOT NULL`                                        | Normalized absolute local filesystem path               |
| `default_branch` | `TEXT`      | `text('default_branch').notNull().default('main')`                                    | `NOT NULL`                                        | Default Git branch name                                 |
| `remote_url`     | `TEXT`      | `text('remote_url')`                                                                  | Nullable                                          | Optional Git remote URL (sanitized, no embedded tokens) |
| `is_primary`     | `INTEGER`   | `integer('is_primary', { mode: 'boolean' }).notNull().default(false)`                 | `NOT NULL`, `CHECK (is_primary IN (0, 1))`        | Marks the primary repository for a project              |
| `created_at`     | `TEXT`      | `text('created_at').notNull()`                                                        | `NOT NULL`                                        | UTC ISO-8601 creation timestamp                         |
| `updated_at`     | `TEXT`      | `text('updated_at').notNull()`                                                        | `NOT NULL`                                        | UTC ISO-8601 last-modified timestamp                    |

**Constraints & Indexes:**

- `uq_project_repositories_project_path` `UNIQUE (project_id, local_path)` — prevents duplicate mapping of the same directory to the same project.
- `idx_project_repositories_project_id` on `(project_id)`
- `uq_project_repositories_primary` partial unique index on `(project_id) WHERE is_primary = 1` — guarantees at most one primary repository per project.

---

### 2.3 `activity_logs`

Append-only audit and activity trail for user, system, and (in later phases) coding-agent actions.

| Column          | SQLite Type | Drizzle Type                                                                 | Constraints                                                     | Description                                                                                |
| :-------------- | :---------- | :--------------------------------------------------------------------------- | :-------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| `id`            | `TEXT`      | `text('id').primaryKey()`                                                    | `PRIMARY KEY`                                                   | Stable ULID/UUIDv7 event identifier                                                        |
| `project_id`    | `TEXT`      | `text('project_id').references(() => projects.id, { onDelete: 'set null' })` | Nullable, `FK -> projects.id ON DELETE SET NULL`                | Associated project (null for global events)                                                |
| `actor_type`    | `TEXT`      | `text('actor_type').notNull()`                                               | `NOT NULL`, `CHECK (actor_type IN ('user', 'system', 'agent'))` | Originator category                                                                        |
| `actor_id`      | `TEXT`      | `text('actor_id')`                                                           | Nullable                                                        | Optional agent or subsystem identifier                                                     |
| `action`        | `TEXT`      | `text('action').notNull()`                                                   | `NOT NULL`                                                      | Dot-delimited event verb (e.g. `project.created`, `repository.linked`, `settings.updated`) |
| `entity_type`   | `TEXT`      | `text('entity_type').notNull()`                                              | `NOT NULL`                                                      | Target entity kind (e.g. `project`, `repository`, `setting`)                               |
| `entity_id`     | `TEXT`      | `text('entity_id')`                                                          | Nullable                                                        | Target entity ID or key                                                                    |
| `summary`       | `TEXT`      | `text('summary').notNull()`                                                  | `NOT NULL`                                                      | Concise human-readable description                                                         |
| `metadata_json` | `TEXT`      | `text('metadata_json')`                                                      | Nullable                                                        | Optional structured JSON context (never contains raw secrets)                              |
| `created_at`    | `TEXT`      | `text('created_at').notNull()`                                               | `NOT NULL`                                                      | UTC ISO-8601 event timestamp                                                               |

**Indexes:**

- `idx_activity_logs_project_created` on `(project_id, created_at DESC)`
- `idx_activity_logs_entity` on `(entity_type, entity_id)`
- `idx_activity_logs_created_at` on `(created_at DESC)`

---

### 2.4 `application_settings`

Stores global local application preferences (theme defaults, timezone display preference, workspace defaults).

| Column       | SQLite Type | Drizzle Type                                | Constraints                                                              | Description                                                          |
| :----------- | :---------- | :------------------------------------------ | :----------------------------------------------------------------------- | :------------------------------------------------------------------- |
| `key`        | `TEXT`      | `text('key').primaryKey()`                  | `PRIMARY KEY`                                                            | Canonical dot-delimited setting key (e.g. `ui.theme`, `ui.timezone`) |
| `value_json` | `TEXT`      | `text('value_json').notNull()`              | `NOT NULL`                                                               | JSON-encoded setting value validated by Zod                          |
| `scope`      | `TEXT`      | `text('scope').notNull().default('global')` | `NOT NULL`, `CHECK (scope IN ('global', 'ui', 'workspace', 'security'))` | Configuration group                                                  |
| `updated_at` | `TEXT`      | `text('updated_at').notNull()`              | `NOT NULL`                                                               | UTC ISO-8601 last-modified timestamp                                 |

**Indexes:**

- `idx_application_settings_scope` on `(scope)`

> **Security Note:** Provider API keys are never stored in `application_settings`. They live in `ai_providers.api_key` inside the local gitignored SQLite database and are masked/redacted across all UI/API responses, error logs, and JSON snapshot exports (see `docs/security/SECURITY.md`).

---

## 3. Implemented Domain Tables (`v1.0.1` — 19 Tables + FTS5 Virtual Table)

All domain tables below are live in `packages/database/src/schema.ts` and `packages/database/src/client.ts`:

| Domain                                 | Implemented Tables                                                                                                    | Primary Ownership & Notes                                                                                                                                              |
| :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Core Hub (4)**                       | `projects`, `project_repositories`, `activity_logs`, `application_settings`                                           | SQLite owns projects, repository links, append-only audit trail, and workspace settings                                                                                |
| **AI Providers, Specs & Chat (4)**     | `ai_providers`, `specifications`, `chat_threads`, `chat_messages`                                                     | SQLite owns provider configs (API keys masked in all outputs), 14-type versioned specs, and Active/Archived chat threads with deterministic `rowid ASC` ordering       |
| **Obsidian Vault & Memory (3 + FTS5)** | `obsidian_vault_mappings`, `knowledge_notes`, `memory_items`, **`knowledge_notes_fts`** _(SQLite FTS5 virtual table)_ | Obsidian Markdown is authoritative for vault docs; SQLite stores sync metadata, 9-category persistent memories, and the rebuildable `knowledge_notes_fts` search index |
| **Tasks & DAG (3)**                    | `milestones`, `tasks`, `task_dependencies`                                                                            | SQLite is authoritative for milestones, 7-status tasks, acceptance criteria, single-owner claim locks, and acyclic DAG dependencies (`409` cycle rejection)            |
| **Agents, Skills & Evidence (3)**      | `agent_sessions`, `skills`, `verification_evidence`                                                                   | SQLite tracks coding-agent sessions, workspace/project Agent Skills, and 8-kind verification evidence runs                                                             |
| **Workflows & Checkpoints (2)**        | `workflow_runs`, `checkpoints`                                                                                        | SQLite tracks resumable workflow runs and recorded Git development checkpoints (`CP-XXXX`)                                                                             |

## Related Documents

- [[ARCHITECTURE]]
- [[ADR-002-data-ownership]]
- [[ADR-003-sqlite-and-toolchain]]

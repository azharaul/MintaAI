import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type AppDatabase = LibSQLDatabase<typeof schema> & {
  $client: Client;
};

const SCHEMA_DDL_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
    local_workspace_path TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    archived_at TEXT
  );`,
  `CREATE INDEX IF NOT EXISTS idx_projects_status ON projects (status);`,
  `CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects (updated_at DESC);`,

  `CREATE TABLE IF NOT EXISTS project_repositories (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    local_path TEXT NOT NULL,
    default_branch TEXT NOT NULL DEFAULT 'main',
    remote_url TEXT,
    is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (project_id, local_path)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_project_repositories_project_id ON project_repositories (project_id);`,
  `CREATE UNIQUE INDEX IF NOT EXISTS uq_project_repositories_primary ON project_repositories (project_id) WHERE is_primary = 1;`,

  `CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    actor_type TEXT NOT NULL CHECK (actor_type IN ('user', 'system', 'agent')),
    actor_id TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    summary TEXT NOT NULL,
    metadata_json TEXT,
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_activity_logs_project_created ON activity_logs (project_id, created_at DESC);`,
  `CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON activity_logs (entity_type, entity_id);`,
  `CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs (created_at DESC);`,

  `CREATE TABLE IF NOT EXISTS application_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value_json TEXT NOT NULL,
    scope TEXT NOT NULL DEFAULT 'global' CHECK (scope IN ('global', 'ui', 'workspace', 'security')),
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_application_settings_scope ON application_settings (scope);`,

  `CREATE TABLE IF NOT EXISTS ai_providers (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'openai_compatible',
    base_url TEXT NOT NULL,
    api_key TEXT,
    default_model TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
    last_tested_at TEXT,
    last_test_status TEXT NOT NULL DEFAULT 'untested',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_ai_providers_is_default ON ai_providers (is_default);`,

  `CREATE TABLE IF NOT EXISTS specifications (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    doc_type TEXT NOT NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'draft',
    content_md TEXT NOT NULL,
    file_path TEXT,
    approved_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (project_id, slug, version)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_specifications_project_id ON specifications (project_id);`,
  `CREATE INDEX IF NOT EXISTS idx_specifications_project_type ON specifications (project_id, doc_type);`,

  `CREATE TABLE IF NOT EXISTS chat_threads (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    provider_id TEXT REFERENCES ai_providers(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'general',
    model_override TEXT,
    archived_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_chat_threads_project_id ON chat_threads (project_id);`,
  `CREATE INDEX IF NOT EXISTS idx_chat_threads_updated_at ON chat_threads (updated_at DESC);`,

  `CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY NOT NULL,
    thread_id TEXT NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    context_sources_json TEXT,
    model_used TEXT,
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_chat_messages_thread_created ON chat_messages (thread_id, created_at ASC);`,

  `CREATE TABLE IF NOT EXISTS obsidian_vault_mappings (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
    vault_name TEXT NOT NULL,
    vault_root_path TEXT NOT NULL,
    project_subfolder TEXT NOT NULL DEFAULT '',
    auto_index INTEGER NOT NULL DEFAULT 1 CHECK (auto_index IN (0, 1)),
    last_synced_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_vault_mappings_project_id ON obsidian_vault_mappings (project_id);`,

  `CREATE TABLE IF NOT EXISTS knowledge_notes (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    vault_mapping_id TEXT NOT NULL REFERENCES obsidian_vault_mappings(id) ON DELETE CASCADE,
    relative_path TEXT NOT NULL,
    title TEXT NOT NULL,
    frontmatter_json TEXT,
    tags_json TEXT NOT NULL DEFAULT '[]',
    wikilinks_json TEXT NOT NULL DEFAULT '[]',
    content_md TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (project_id, relative_path)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_knowledge_notes_project_id ON knowledge_notes (project_id);`,

  `CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_notes_fts USING fts5(
    note_id UNINDEXED,
    project_id UNINDEXED,
    title,
    tags,
    content_md
  );`,

  `CREATE TABLE IF NOT EXISTS memory_items (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    provenance TEXT NOT NULL DEFAULT 'user:manual',
    verification_status TEXT NOT NULL DEFAULT 'unverified',
    source_note_path TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_memory_items_project_category ON memory_items (project_id, category);`,
  `CREATE INDEX IF NOT EXISTS idx_memory_items_updated_at ON memory_items (updated_at DESC);`,

  `CREATE TABLE IF NOT EXISTS milestones (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'planned',
    sort_order INTEGER NOT NULL DEFAULT 0,
    target_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_milestones_project_order ON milestones (project_id, sort_order);`,

  `CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    milestone_id TEXT REFERENCES milestones(id) ON DELETE SET NULL,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'backlog',
    priority TEXT NOT NULL DEFAULT 'medium',
    acceptance_criteria_json TEXT NOT NULL DEFAULT '[]',
    claimed_by TEXT,
    claimed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (project_id, code)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_tasks_project_status ON tasks (project_id, status);`,
  `CREATE INDEX IF NOT EXISTS idx_tasks_milestone_id ON tasks (milestone_id);`,

  `CREATE TABLE IF NOT EXISTS task_dependencies (
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    depends_on_task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (task_id, depends_on_task_id)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_task_deps_depends_on ON task_dependencies (depends_on_task_id);`,

  `CREATE TABLE IF NOT EXISTS agent_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    agent_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'developer',
    client_type TEXT NOT NULL DEFAULT 'zed',
    status TEXT NOT NULL DEFAULT 'running',
    current_task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
    summary TEXT,
    started_at TEXT NOT NULL,
    last_heartbeat_at TEXT NOT NULL,
    ended_at TEXT
  );`,
  `CREATE INDEX IF NOT EXISTS idx_agent_sessions_project_status ON agent_sessions (project_id, status);`,
  `CREATE INDEX IF NOT EXISTS idx_agent_sessions_heartbeat ON agent_sessions (last_heartbeat_at DESC);`,

  `CREATE TABLE IF NOT EXISTS skills (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    instructions_md TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]',
    is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_skills_project_id ON skills (project_id);`,

  `CREATE TABLE IF NOT EXISTS verification_evidence (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL,
    command TEXT,
    summary TEXT NOT NULL,
    output_excerpt TEXT,
    recorded_by TEXT NOT NULL DEFAULT 'lead-agent',
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_evidence_project_created ON verification_evidence (project_id, created_at DESC);`,
  `CREATE INDEX IF NOT EXISTS idx_evidence_task_id ON verification_evidence (task_id);`,

  `CREATE TABLE IF NOT EXISTS workflow_runs (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    phase TEXT NOT NULL DEFAULT 'phase-6',
    status TEXT NOT NULL DEFAULT 'active',
    current_step TEXT,
    resume_notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_workflow_runs_project_updated ON workflow_runs (project_id, updated_at DESC);`,

  `CREATE TABLE IF NOT EXISTS checkpoints (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    workflow_run_id TEXT REFERENCES workflow_runs(id) ON DELETE SET NULL,
    code TEXT NOT NULL,
    phase TEXT NOT NULL,
    branch TEXT,
    commit_sha TEXT,
    summary TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'verified',
    created_at TEXT NOT NULL,
    UNIQUE (project_id, code)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_checkpoints_project_created ON checkpoints (project_id, created_at DESC);`,
];

export interface NormalizeDatabaseUrlOptions {
  cwd?: string;
  platform?: NodeJS.Platform;
}

interface ResolvedDatabaseTarget {
  url: string;
  fsPath: string | null;
}

const WINDOWS_DRIVE_PATH_RE = /^[A-Za-z]:[\\/]/;
const FILE_URL_WINDOWS_DRIVE_PATH_RE = /^\/[A-Za-z]:(?:\/|$)/;

function encodeFileUrlPathSegment(segment: string): string {
  return encodeURIComponent(segment)
    .replace(/%21/g, "!")
    .replace(/%24/g, "$")
    .replace(/%26/g, "&")
    .replace(/%27/g, "'")
    .replace(/%28/g, "(")
    .replace(/%29/g, ")")
    .replace(/%2A/g, "*")
    .replace(/%2B/g, "+")
    .replace(/%2C/g, ",")
    .replace(/%3A/g, ":")
    .replace(/%3B/g, ";")
    .replace(/%3D/g, "=")
    .replace(/%40/g, "@");
}

function buildFileUrlFromPath(resolvedPath: string, isWin: boolean): string {
  if (isWin) {
    if (process.platform === "win32") {
      return pathToFileURL(resolvedPath).href;
    }
    const drive = resolvedPath.slice(0, 2);
    const rest = resolvedPath.slice(2).replace(/\\/g, "/");
    const encodedRest = rest
      .split("/")
      .map((segment) => encodeFileUrlPathSegment(segment))
      .join("/");
    return `file:///${drive}${encodedRest.startsWith("/") ? encodedRest : `/${encodedRest}`}`;
  }

  if (process.platform !== "win32") {
    return pathToFileURL(resolvedPath).href;
  }

  const normalizedPosix = resolvedPath.startsWith("/")
    ? resolvedPath
    : `/${resolvedPath}`;
  const encoded = normalizedPosix
    .split("/")
    .map((segment) => encodeFileUrlPathSegment(segment))
    .join("/");
  return `file://${encoded}`;
}

function resolveDatabaseTarget(
  dbPath?: string,
  options: NormalizeDatabaseUrlOptions = {},
): ResolvedDatabaseTarget {
  const raw = (
    dbPath ??
    process.env.MINTAAI_DB_PATH ??
    "./data/mintaai.db"
  ).trim();
  const platform = options.platform ?? process.platform;
  const isWinPlatform = platform === "win32";
  const cwd = options.cwd ?? process.cwd();

  if (raw === ":memory:" || raw === "file::memory:") {
    return { url: ":memory:", fsPath: null };
  }

  if (raw.startsWith("file:")) {
    const filePart = raw.slice("file:".length);
    if (
      filePart === ":memory:" ||
      filePart.startsWith(":memory:?") ||
      filePart.startsWith("?")
    ) {
      return { url: raw, fsPath: null };
    }

    if (raw.startsWith("file:/")) {
      const parsed = new URL(raw);
      const search = parsed.search;

      if (FILE_URL_WINDOWS_DRIVE_PATH_RE.test(parsed.pathname)) {
        const winDecoded = decodeURIComponent(parsed.pathname.slice(1));
        const resolvedWin = path.win32.resolve(
          /*turbopackIgnore: true*/ winDecoded,
        );
        return {
          url: `${buildFileUrlFromPath(resolvedWin, true)}${search}`,
          fsPath: isWinPlatform ? resolvedWin : null,
        };
      }

      const decodedPathname = decodeURIComponent(parsed.pathname);
      if (isWinPlatform) {
        const resolvedWin = path.win32.resolve(
          /*turbopackIgnore: true*/ cwd,
          decodedPathname,
        );
        return {
          url: `${buildFileUrlFromPath(resolvedWin, true)}${search}`,
          fsPath: resolvedWin,
        };
      }

      const resolvedPosix = path.posix.resolve(
        /*turbopackIgnore: true*/ decodedPathname,
      );
      return {
        url: `${buildFileUrlFromPath(resolvedPosix, false)}${search}`,
        fsPath: resolvedPosix,
      };
    }

    const queryIdx = filePart.indexOf("?");
    const rawFilePath =
      queryIdx === -1 ? filePart : filePart.slice(0, queryIdx);
    const search = queryIdx === -1 ? "" : filePart.slice(queryIdx);

    if (WINDOWS_DRIVE_PATH_RE.test(rawFilePath)) {
      const resolvedWin = path.win32.resolve(
        /*turbopackIgnore: true*/ rawFilePath,
      );
      return {
        url: `${buildFileUrlFromPath(resolvedWin, true)}${search}`,
        fsPath: isWinPlatform ? resolvedWin : null,
      };
    }

    if (isWinPlatform) {
      const resolvedWin = path.win32.resolve(
        /*turbopackIgnore: true*/ cwd,
        rawFilePath,
      );
      return {
        url: `${buildFileUrlFromPath(resolvedWin, true)}${search}`,
        fsPath: resolvedWin,
      };
    }

    const resolvedPosix = path.posix.resolve(
      /*turbopackIgnore: true*/ cwd,
      rawFilePath,
    );
    return {
      url: `${buildFileUrlFromPath(resolvedPosix, false)}${search}`,
      fsPath: resolvedPosix,
    };
  }

  if (WINDOWS_DRIVE_PATH_RE.test(raw)) {
    const resolvedWin = path.win32.resolve(/*turbopackIgnore: true*/ raw);
    return {
      url: buildFileUrlFromPath(resolvedWin, true),
      fsPath: isWinPlatform ? resolvedWin : null,
    };
  }

  if (isWinPlatform) {
    const resolvedWin = path.win32.resolve(/*turbopackIgnore: true*/ cwd, raw);
    return {
      url: buildFileUrlFromPath(resolvedWin, true),
      fsPath: resolvedWin,
    };
  }

  const resolvedPosix = path.posix.resolve(/*turbopackIgnore: true*/ cwd, raw);
  return {
    url: buildFileUrlFromPath(resolvedPosix, false),
    fsPath: resolvedPosix,
  };
}

export function normalizeDatabaseUrl(
  dbPath?: string,
  options?: NormalizeDatabaseUrlOptions,
): string {
  return resolveDatabaseTarget(dbPath, options).url;
}

export function resolveDatabaseUrl(dbPath?: string): string {
  const target = resolveDatabaseTarget(dbPath);
  if (target.fsPath !== null) {
    fs.mkdirSync(path.dirname(target.fsPath), { recursive: true });
  }
  return target.url;
}

export async function applyPragmas(client: Client): Promise<void> {
  await client.execute("PRAGMA busy_timeout = 5000;");
  await client.execute("PRAGMA foreign_keys = ON;");
  const currentMode = await client.execute("PRAGMA journal_mode;");
  const modeVal = String(
    currentMode.rows[0] ? Object.values(currentMode.rows[0])[0] : "",
  ).toLowerCase();
  if (modeVal !== "wal") {
    try {
      await client.execute("PRAGMA journal_mode = WAL;");
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      if (process.platform !== "win32" || code !== "SQLITE_BUSY") {
        throw err;
      }
    }
  }
}

export async function ensureSchema(db: AppDatabase): Promise<void> {
  await db.$client.executeMultiple(SCHEMA_DDL_STATEMENTS.join("\n"));

  // Idempotent additive migrations for pre-existing local SQLite databases
  const chatThreadCols = await db.$client.execute(
    "PRAGMA table_info(chat_threads);",
  );
  const hasArchivedAt = chatThreadCols.rows.some((row) => {
    const rec = row as Record<string, unknown>;
    return String(rec.name ?? "") === "archived_at";
  });
  if (!hasArchivedAt) {
    await db.$client.execute(
      "ALTER TABLE chat_threads ADD COLUMN archived_at TEXT;",
    );
  }
}

export async function createDatabase(dbPath?: string): Promise<AppDatabase> {
  const url = resolveDatabaseUrl(dbPath);
  const client = createClient({ url, concurrency: 1 });
  await applyPragmas(client);
  const db = drizzle(client, { schema }) as AppDatabase;
  await ensureSchema(db);
  return db;
}

export function closeDatabase(db: AppDatabase): void {
  db.$client.close();
}

export interface SqliteIntegrityCheckResult {
  ok: boolean;
  integrityResult: string;
  tableCounts: {
    projects: number;
    tasks: number;
    memories: number;
    checkpoints: number;
  };
}

export async function verifySqliteFileIntegrity(
  filePath: string,
): Promise<SqliteIntegrityCheckResult> {
  const url = resolveDatabaseUrl(filePath);
  const client = createClient({ url, concurrency: 1 });
  try {
    const check = await client.execute("PRAGMA integrity_check;");
    const firstRow = check.rows[0] as Record<string, unknown> | undefined;
    const integrityResult = String(
      firstRow ? Object.values(firstRow)[0] : "unknown",
    );

    const safeCount = async (tableName: string): Promise<number> => {
      try {
        const res = await client.execute(
          `SELECT COUNT(*) AS cnt FROM ${tableName};`,
        );
        const row = res.rows[0] as Record<string, unknown> | undefined;
        return Number(row ? Object.values(row)[0] : 0);
      } catch {
        return 0;
      }
    };

    const [projects, tasks, memories, checkpoints] = await Promise.all([
      safeCount("projects"),
      safeCount("tasks"),
      safeCount("memory_items"),
      safeCount("checkpoints"),
    ]);

    return {
      ok: integrityResult.toLowerCase() === "ok",
      integrityResult,
      tableCounts: { projects, tasks, memories, checkpoints },
    };
  } finally {
    client.close();
  }
}

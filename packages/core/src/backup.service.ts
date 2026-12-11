import fs from "node:fs";
import path from "node:path";
import {
  listProjects,
  listProviders,
  listSettings,
  listSkillRows,
  verifySqliteFileIntegrity,
  type AppDatabase,
} from "@mintaai/database";
import { nowUtc, redactSecret, validatePathWithinRoot } from "@mintaai/shared";
import { ActivityService } from "./activity.service";
import { CoreServiceError } from "./errors";

const RETRYABLE_FS_LOCK_CODES = new Set(["EPERM", "EBUSY", "EACCES"]);

async function delayMs(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function swapDatabaseFile(
  src: string,
  dest: string,
  maxRenameAttempts = 4,
): Promise<void> {
  for (let attempt = 1; attempt <= maxRenameAttempts; attempt += 1) {
    try {
      await fs.promises.rename(src, dest);
      return;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code ?? "";
      if (!RETRYABLE_FS_LOCK_CODES.has(code)) {
        throw err;
      }
      if (attempt < maxRenameAttempts) {
        await delayMs(40 * attempt);
      }
    }
  }
  // On Windows, @libsql/client native handles may remain open until GC without FILE_SHARE_DELETE,
  // preventing MoveFileExW rename while allowing in-place file replacement via copyFile.
  await fs.promises.copyFile(src, dest);
  await removeWithWindowsRetry(src, 4).catch(() => {});
}

async function removeWithWindowsRetry(
  targetPath: string,
  maxAttempts = 10,
): Promise<void> {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await fs.promises.rm(targetPath, { force: true });
      return;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code ?? "";
      if (!RETRYABLE_FS_LOCK_CODES.has(code) || attempt === maxAttempts) {
        throw err;
      }
      await delayMs(40 * attempt);
    }
  }
}

export interface BackupEntry {
  filename: string;
  sizeBytes: number;
  createdAt: string;
}

export type BackupFileInfo = BackupEntry;

export interface BackupRestoreResult {
  restoredFrom: string;
  safetyBackup: BackupFileInfo;
  restoredAt: string;
}

export interface BackupVerificationResult {
  filename: string;
  ok: boolean;
  integrityResult: string;
  tableCounts: {
    projects: number;
    tasks: number;
    memories: number;
    checkpoints: number;
  };
  verifiedAt: string;
}

export interface WorkspaceSnapshot {
  exportedAt: string;
  schemaVersion: string;
  counts: {
    projects: number;
    providers: number;
    skills: number;
    settings: number;
  };
  projects: unknown[];
  providers: Array<{
    id: string;
    name: string;
    kind: string;
    baseUrl: string;
    defaultModel: string;
    apiKeyMasked: string | null;
    isDefault: boolean;
    isEnabled: boolean;
  }>;
  skills: unknown[];
  settings: unknown[];
}

export class BackupService {
  private readonly activity: ActivityService;
  private readonly backupDir: string;
  private readonly configuredLiveDbPath?: string;

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
    backupDir?: string,
    liveDbPath?: string,
  ) {
    this.activity = activityService ?? new ActivityService(db);
    this.backupDir = path.resolve(
      /*turbopackIgnore: true*/
      backupDir ?? process.env.MINTAAI_BACKUP_DIR ?? "./data/backups",
    );
    this.configuredLiveDbPath = liveDbPath
      ? path.resolve(liveDbPath)
      : undefined;
  }

  private assertSafeBackupFilename(filename: string): void {
    if (
      !filename ||
      !filename.endsWith(".db") ||
      filename.includes("/") ||
      filename.includes("\\") ||
      filename.includes("..") ||
      filename.includes("\0")
    ) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Backup filename must be a plain .db file inside the backup directory",
        400,
      );
    }
  }

  private async resolveLiveDbPath(): Promise<string> {
    if (this.configuredLiveDbPath) {
      return this.configuredLiveDbPath;
    }

    try {
      const dbList = await this.db.$client.execute("PRAGMA database_list;");
      for (const rawRow of dbList.rows) {
        const row = rawRow as Record<string, unknown>;
        const name = String(row.name ?? "");
        const file = String(row.file ?? "").trim();
        if (name === "main") {
          if (!file || file === ":memory:") {
            throw new CoreServiceError(
              "VALIDATION_ERROR",
              "Cannot restore a backup onto an in-memory SQLite database",
              400,
            );
          }
          return path.resolve(file);
        }
      }
    } catch (err) {
      if (err instanceof CoreServiceError) {
        throw err;
      }
    }

    const fallbackRaw = (
      process.env.MINTAAI_DB_PATH ?? "./data/mintaai.db"
    ).trim();
    if (
      !fallbackRaw ||
      fallbackRaw === ":memory:" ||
      fallbackRaw === "file::memory:"
    ) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Cannot restore a backup onto an in-memory SQLite database",
        400,
      );
    }
    const stripped = fallbackRaw.startsWith("file:")
      ? fallbackRaw.slice("file:".length)
      : fallbackRaw;
    return path.resolve(/*turbopackIgnore: true*/ stripped);
  }

  async listBackups(): Promise<BackupEntry[]> {
    if (!fs.existsSync(this.backupDir)) {
      return [];
    }
    const entries = await fs.promises.readdir(this.backupDir, {
      withFileTypes: true,
    });
    const backups: BackupEntry[] = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".db")) continue;
      const fullPath = await validatePathWithinRoot(this.backupDir, entry.name);
      const stat = await fs.promises.stat(fullPath);
      backups.push({
        filename: entry.name,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
      });
    }
    return backups.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /**
   * Creates a consistent online SQLite backup using `VACUUM INTO`, which works safely
   * while the database is open in WAL mode without locking readers.
   */
  async createBackup(): Promise<BackupEntry> {
    await fs.promises.mkdir(this.backupDir, { recursive: true });
    const stamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .replace("T", "_")
      .replace("Z", "");
    let filename = `mintaai-backup-${stamp}.db`;
    let targetPath = await validatePathWithinRoot(this.backupDir, filename);
    let collisionSeq = 1;
    while (fs.existsSync(targetPath)) {
      filename = `mintaai-backup-${stamp}-${collisionSeq}.db`;
      targetPath = await validatePathWithinRoot(this.backupDir, filename);
      collisionSeq += 1;
    }

    // Escape single quotes for SQLite VACUUM INTO literal path
    const sqlPath = targetPath.replace(/'/g, "''");
    await this.db.$client.execute(`VACUUM INTO '${sqlPath}';`);

    const stat = await fs.promises.stat(targetPath);

    await this.activity.record({
      projectId: null,
      actorType: "user",
      action: "backup.created",
      entityType: "system",
      entityId: filename,
      summary: `Created SQLite backup "${filename}" (${stat.size} bytes)`,
    });

    return {
      filename,
      sizeBytes: stat.size,
      createdAt: nowUtc(),
    };
  }

  /**
   * Verifies a backup SQLite file inside the canonical backup directory using
   * PRAGMA integrity_check and returns core table row counts.
   */
  async verifyBackup(filename: string): Promise<BackupVerificationResult> {
    this.assertSafeBackupFilename(filename);

    const targetPath = await validatePathWithinRoot(this.backupDir, filename);
    if (!fs.existsSync(targetPath)) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Backup file "${filename}" was not found`,
        404,
      );
    }

    const check = await verifySqliteFileIntegrity(targetPath);
    return {
      filename,
      ok: check.ok,
      integrityResult: check.integrityResult,
      tableCounts: check.tableCounts,
      verifiedAt: nowUtc(),
    };
  }

  /**
   * Safely restores the live SQLite WAL database from a verified backup file:
   * 1) Validates filename & canonical containment inside backupDir.
   * 2) Verifies target backup passes PRAGMA integrity_check ("ok") BEFORE touching live DB.
   * 3) Creates a pre-restore safety backup via createBackup().
   * 4) Invokes options.beforeSwap() to close open live DB handles.
   * 5) Copies target backup to a temp file beside liveDbPath, atomically renames over liveDbPath,
   *    and removes stale -wal and -shm sidecar files.
   */
  async restoreBackup(
    filename: string,
    options?: { beforeSwap?: () => Promise<void> },
  ): Promise<BackupRestoreResult> {
    this.assertSafeBackupFilename(filename);

    const targetPath = await validatePathWithinRoot(this.backupDir, filename);
    if (!fs.existsSync(targetPath)) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Backup file "${filename}" was not found`,
        404,
      );
    }
    const targetStat = await fs.promises.stat(targetPath);
    if (!targetStat.isFile()) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        `Backup path "${filename}" is not a regular file`,
        400,
      );
    }

    let check: Awaited<ReturnType<typeof verifySqliteFileIntegrity>>;
    try {
      check = await verifySqliteFileIntegrity(targetPath);
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : "corrupted SQLite file";
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        `Backup file "${filename}" failed SQLite integrity check: ${detail}`,
        400,
      );
    }

    if (!check.ok) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        `Backup file "${filename}" failed PRAGMA integrity_check (${check.integrityResult})`,
        400,
      );
    }

    const liveDbPath = await this.resolveLiveDbPath();
    if (path.resolve(targetPath) === path.resolve(liveDbPath)) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Target backup file cannot be the active live database file",
        400,
      );
    }

    // Create a pre-restore safety backup so no live state can ever be lost
    const safetyBackup = await this.createBackup();

    // Best-effort WAL flush & switch to DELETE journal mode so SQLite removes -wal/-shm cleanly
    await this.db.$client
      .execute("PRAGMA wal_checkpoint(TRUNCATE);")
      .catch(() => {});
    await this.db.$client
      .execute("PRAGMA journal_mode = DELETE;")
      .catch(() => {});

    // Allow caller (e.g. Next.js services singleton) to close live DB connections;
    // fall back to closing this instance's client so Windows releases file handles.
    if (options?.beforeSwap) {
      await options.beforeSwap();
    } else {
      try {
        this.db.$client.close();
      } catch {
        // ignore if already closed
      }
    }

    // Remove stale WAL/SHM sidecar files before swapping so Windows releases locks cleanly
    for (const suffix of ["-wal", "-shm"]) {
      const sidecarPath = `${liveDbPath}${suffix}`;
      if (fs.existsSync(sidecarPath)) {
        await removeWithWindowsRetry(sidecarPath, 4).catch(() => {});
      }
    }

    const liveDir = path.dirname(liveDbPath);
    await fs.promises.mkdir(liveDir, { recursive: true });
    const tempSwapPath = path.join(
      liveDir,
      `${path.basename(liveDbPath)}.restore-${process.pid}-${Date.now()}.tmp`,
    );

    try {
      await fs.promises.copyFile(targetPath, tempSwapPath);
      await swapDatabaseFile(tempSwapPath, liveDbPath);
    } catch (err) {
      await removeWithWindowsRetry(tempSwapPath, 4).catch(() => {});
      throw err;
    }

    // Remove any remaining stale WAL/SHM sidecar files so SQLite opens the restored DB cleanly
    for (const suffix of ["-wal", "-shm"]) {
      const sidecarPath = `${liveDbPath}${suffix}`;
      if (fs.existsSync(sidecarPath)) {
        await removeWithWindowsRetry(sidecarPath, 4).catch(() => {});
      }
    }

    return {
      restoredFrom: filename,
      safetyBackup,
      restoredAt: nowUtc(),
    };
  }

  /**
   * Exports a portable JSON snapshot of workspace metadata while strictly redacting
   * all AI provider API keys.
   */
  async exportRedactedSnapshot(): Promise<WorkspaceSnapshot> {
    const [projects, providers, skills, settings] = await Promise.all([
      listProjects(this.db),
      listProviders(this.db),
      listSkillRows(this.db),
      listSettings(this.db),
    ]);

    const redactedProviders = providers.map((p) => ({
      id: p.id,
      name: p.name,
      kind: p.kind,
      baseUrl: p.baseUrl,
      defaultModel: p.defaultModel,
      apiKeyMasked: p.apiKey ? redactSecret(p.apiKey) : null,
      isDefault: p.isDefault,
      isEnabled: p.isEnabled,
    }));

    return {
      exportedAt: nowUtc(),
      schemaVersion: "1.0.0",
      counts: {
        projects: projects.length,
        providers: redactedProviders.length,
        skills: skills.length,
        settings: settings.length,
      },
      projects,
      providers: redactedProviders,
      skills,
      settings,
    };
  }
}

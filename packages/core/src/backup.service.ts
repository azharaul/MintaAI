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

export interface BackupEntry {
  filename: string;
  sizeBytes: number;
  createdAt: string;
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

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
    backupDir?: string,
  ) {
    this.activity = activityService ?? new ActivityService(db);
    this.backupDir = path.resolve(
      /*turbopackIgnore: true*/
      backupDir ?? process.env.MINTAAI_BACKUP_DIR ?? "./data/backups",
    );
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
    const filename = `mintaai-backup-${stamp}.db`;
    const targetPath = await validatePathWithinRoot(this.backupDir, filename);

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
    if (
      !filename ||
      !filename.endsWith(".db") ||
      filename.includes("/") ||
      filename.includes("\\") ||
      filename.includes("..")
    ) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Backup filename must be a plain .db file inside the backup directory",
        400,
      );
    }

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

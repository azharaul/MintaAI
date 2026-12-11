import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeDatabase,
  createDatabase,
  type AppDatabase,
} from "@mintaai/database";
import { BackupService } from "../backup.service";
import { CoreServiceError } from "../errors";
import { ProjectService } from "../project.service";
import { ProviderService } from "../provider.service";

describe("@mintaai/core Phase 7 Backup & Redacted Snapshot integration", () => {
  let tempDir: string;
  let liveDbPath: string;
  let db: AppDatabase;
  let backupDir: string;
  let projectService: ProjectService;
  let providerService: ProviderService;
  let backupService: BackupService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-p7-backup-"));
    backupDir = path.join(tempDir, "backups");
    liveDbPath = path.join(tempDir, "test.db");
    db = await createDatabase(liveDbPath);
    projectService = new ProjectService(db);
    providerService = new ProviderService(db);
    backupService = new BackupService(db, undefined, backupDir);
  });

  afterEach(() => {
    closeDatabase(db);
    try {
      fs.rmSync(tempDir, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 100,
      });
    } catch {
      // ignore Windows WAL cleanup race
    }
  });

  it("creates a valid WAL-consistent SQLite backup via VACUUM INTO and exports redacted JSON snapshots", async () => {
    await projectService.createProject({ name: "Backup Target App" });
    await providerService.createProvider({
      name: "Secret Provider",
      kind: "openai_compatible",
      baseUrl: "http://127.0.0.1:11434/v1",
      apiKey: "sk-super-secret-value-9999",
      defaultModel: "gpt-4o-mini",
      isDefault: true,
      isEnabled: true,
    });

    const entry = await backupService.createBackup();
    expect(entry.filename).toMatch(/^mintaai-backup-.*\.db$/);
    expect(entry.sizeBytes).toBeGreaterThan(0);

    const list = await backupService.listBackups();
    expect(list.length).toBe(1);

    // Open the backup DB and run PRAGMA integrity_check
    const backupDb = await createDatabase(path.join(backupDir, entry.filename));
    try {
      const check = await backupDb.$client.execute("PRAGMA integrity_check;");
      expect(String(check.rows[0]?.integrity_check)).toBe("ok");
    } finally {
      closeDatabase(backupDb);
    }

    // Export redacted snapshot and ensure raw secret never appears
    const snapshot = await backupService.exportRedactedSnapshot();
    const rawJson = JSON.stringify(snapshot);
    expect(snapshot.counts.projects).toBe(1);
    expect(snapshot.counts.providers).toBe(1);
    expect(rawJson).not.toContain("sk-super-secret-value-9999");
  });

  it("creates a pre-restore safety backup, restores earlier project state after live mutation, and rejects corrupted/invalid backup files", async () => {
    await projectService.createProject({ name: "Original Project Alpha" });
    const initialBackup = await backupService.createBackup();

    // Mutate live DB after initial backup
    await projectService.createProject({ name: "Post-Backup Project Beta" });
    const beforeRestoreProjects = await projectService.listProjects();
    expect(beforeRestoreProjects.map((p) => p.name)).toContain(
      "Original Project Alpha",
    );
    expect(beforeRestoreProjects.map((p) => p.name)).toContain(
      "Post-Backup Project Beta",
    );

    // Reject invalid filenames & missing files
    await expect(
      backupService.restoreBackup("../escape.db"),
    ).rejects.toBeInstanceOf(CoreServiceError);
    await expect(
      backupService.restoreBackup("nested/file.db"),
    ).rejects.toBeInstanceOf(CoreServiceError);
    await expect(
      backupService.restoreBackup("notes.txt"),
    ).rejects.toBeInstanceOf(CoreServiceError);
    await expect(
      backupService.restoreBackup("missing.db"),
    ).rejects.toBeInstanceOf(CoreServiceError);

    // Reject corrupted SQLite backup BEFORE touching live DB
    fs.writeFileSync(
      path.join(backupDir, "corrupted.db"),
      "THIS_IS_NOT_A_VALID_SQLITE_DATABASE_HEADER",
      "utf8",
    );
    await expect(
      backupService.restoreBackup("corrupted.db"),
    ).rejects.toBeInstanceOf(CoreServiceError);
    expect((await projectService.listProjects()).length).toBe(2);

    // Perform safe verified WAL backup restore
    const restoreResult = await backupService.restoreBackup(
      initialBackup.filename,
      {
        beforeSwap: async () => {
          closeDatabase(db);
        },
      },
    );

    expect(restoreResult.restoredFrom).toBe(initialBackup.filename);
    expect(restoreResult.safetyBackup.filename).toMatch(
      /^mintaai-backup-.*\.db$/,
    );
    expect(restoreResult.safetyBackup.filename).not.toBe(
      initialBackup.filename,
    );
    expect(restoreResult.safetyBackup.sizeBytes).toBeGreaterThan(0);
    expect(
      fs.existsSync(path.join(backupDir, restoreResult.safetyBackup.filename)),
    ).toBe(true);

    // Re-open live DB and verify earlier state was restored cleanly
    db = await createDatabase(liveDbPath);
    projectService = new ProjectService(db);
    const restoredProjects = await projectService.listProjects();
    expect(restoredProjects).toHaveLength(1);
    expect(restoredProjects[0]?.name).toBe("Original Project Alpha");

    // Verify safety backup preserved the pre-restore mutated state (both projects)
    const safetyDb = await createDatabase(
      path.join(backupDir, restoreResult.safetyBackup.filename),
    );
    try {
      const safetyProjects = await new ProjectService(safetyDb).listProjects();
      expect(safetyProjects.map((p) => p.name).sort()).toEqual([
        "Original Project Alpha",
        "Post-Backup Project Beta",
      ]);
    } finally {
      closeDatabase(safetyDb);
    }
  }, 20_000);
});

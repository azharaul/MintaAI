import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabase, createDatabase, type AppDatabase } from '@mintaai/database';
import { BackupService } from '../backup.service';
import { ProjectService } from '../project.service';
import { ProviderService } from '../provider.service';

describe('@mintaai/core Phase 7 Backup & Redacted Snapshot integration', () => {
  let tempDir: string;
  let db: AppDatabase;
  let backupDir: string;
  let projectService: ProjectService;
  let providerService: ProviderService;
  let backupService: BackupService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mintaai-p7-backup-'));
    backupDir = path.join(tempDir, 'backups');
    db = await createDatabase(path.join(tempDir, 'test.db'));
    projectService = new ProjectService(db);
    providerService = new ProviderService(db);
    backupService = new BackupService(db, undefined, backupDir);
  });

  afterEach(() => {
    closeDatabase(db);
    try {
      fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      // ignore Windows WAL cleanup race
    }
  });

  it('creates a valid WAL-consistent SQLite backup via VACUUM INTO and exports redacted JSON snapshots', async () => {
    await projectService.createProject({ name: 'Backup Target App' });
    await providerService.createProvider({
      name: 'Secret Provider',
      kind: 'openai_compatible',
      baseUrl: 'http://127.0.0.1:11434/v1',
      apiKey: 'sk-super-secret-value-9999',
      defaultModel: 'gpt-4o-mini',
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
      const check = await backupDb.$client.execute('PRAGMA integrity_check;');
      expect(String(check.rows[0]?.integrity_check)).toBe('ok');
    } finally {
      closeDatabase(backupDb);
    }

    // Export redacted snapshot and ensure raw secret never appears
    const snapshot = await backupService.exportRedactedSnapshot();
    const rawJson = JSON.stringify(snapshot);
    expect(snapshot.counts.projects).toBe(1);
    expect(snapshot.counts.providers).toBe(1);
    expect(rawJson).not.toContain('sk-super-secret-value-9999');
  });
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabase, createDatabase, type AppDatabase } from '@mintaai/database';
import { ActivityService } from '../activity.service';
import { KnowledgeService } from '../knowledge.service';
import { ProjectService } from '../project.service';

describe('@mintaai/core Phase 3 integration (Obsidian & FTS5)', () => {
  let tempDir: string;
  let vaultDir: string;
  let db: AppDatabase;
  let projects: ProjectService;
  let knowledge: KnowledgeService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mintaai-p3-'));
    vaultDir = path.join(tempDir, 'ObsidianVault');
    fs.mkdirSync(path.join(vaultDir, 'Projects', 'MintaAI'), { recursive: true });
    fs.mkdirSync(path.join(vaultDir, 'Projects', 'MintaAI', '.obsidian'), { recursive: true });

    // Sensitive files that MUST be skipped
    fs.writeFileSync(
      path.join(vaultDir, 'Projects', 'MintaAI', '.obsidian', 'workspace.md'),
      '# Secret Obsidian Internal\n',
    );
    fs.writeFileSync(
      path.join(vaultDir, 'Projects', 'MintaAI', '.env'),
      'API_KEY=should_never_be_indexed\n',
    );
    // Valid project note
    fs.writeFileSync(
      path.join(vaultDir, 'Projects', 'MintaAI', 'sqlite-architecture.md'),
      [
        '---',
        'title: "SQLite WAL Architecture"',
        'tags: [sqlite, architecture]',
        '---',
        '',
        'MintaAI uses SQLite with WAL mode and [[FTS5-Index]] for fast local search.',
      ].join('\n'),
    );

    db = await createDatabase(path.join(tempDir, 'phase3.db'));
    const activity = new ActivityService(db);
    projects = new ProjectService(db, activity);
    knowledge = new KnowledgeService(db, activity);
  });

  afterEach(() => {
    closeDatabase(db);
    try {
      fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      // Windows WAL cleanup grace
    }
  });

  it('syncs vault safely (excluding .obsidian/.env), indexes into FTS5, and creates notes atomically', async () => {
    const project = await projects.createProject({ name: 'MintaAI Vault Test' });

    const mapping = await knowledge.configureVault(project.id, {
      vaultName: 'PersonalVault',
      vaultRootPath: vaultDir,
      projectSubfolder: 'Projects/MintaAI',
      autoIndex: true,
    });
    expect(mapping.vaultName).toBe('PersonalVault');

    const syncResult = await knowledge.syncVault(project.id);
    expect(syncResult.indexedNotes).toBe(1);
    expect(syncResult.skippedSensitive).toBeGreaterThanOrEqual(2);

    const hits = await knowledge.searchKnowledge('WAL search', project.id);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.title).toBe('SQLite WAL Architecture');
    expect(hits[0]?.wikilinks).toContain('FTS5-Index');
    expect(hits[0]?.obsidianUri).toContain('obsidian://open?vault=PersonalVault');

    // Create a new note atomically and verify it is searchable immediately
    const createdNote = await knowledge.createNoteInVault({
      projectId: project.id,
      relativePath: 'notes/troubleshooting',
      title: 'Windows WAL Cleanup',
      contentMd: 'Use maxRetries when removing temp SQLite WAL directories on Windows.',
      tags: ['windows', 'sqlite'],
    });
    expect(createdNote.relativePath).toBe('notes/troubleshooting.md');

    const hits2 = await knowledge.searchKnowledge('maxRetries', project.id);
    expect(hits2).toHaveLength(1);
    expect(hits2[0]?.title).toBe('Windows WAL Cleanup');
  });

  it('manages persistent memory items with provenance and verification status', async () => {
    const project = await projects.createProject({ name: 'Memory Project' });

    const mem = await knowledge.createMemory({
      projectId: project.id,
      category: 'troubleshooting',
      title: 'pnpm v12 strictDepBuilds',
      content: 'Set strictDepBuilds: false in pnpm-workspace.yaml on Windows.',
      provenance: 'session:CP-0003',
      verificationStatus: 'agent_reported',
    });
    expect(mem.verificationStatus).toBe('agent_reported');

    const confirmed = await knowledge.updateMemory(mem.id, {
      verificationStatus: 'human_confirmed',
    });
    expect(confirmed.verificationStatus).toBe('human_confirmed');

    const list = await knowledge.listMemories({
      projectId: project.id,
      category: 'troubleshooting',
    });
    expect(list).toHaveLength(1);
  });
});

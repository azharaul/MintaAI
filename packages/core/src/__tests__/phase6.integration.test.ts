import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabase, createDatabase, type AppDatabase } from '@mintaai/database';
import { ProjectService } from '../project.service';
import { WorkflowService } from '../workflow.service';

describe('@mintaai/core Phase 6 integration (Workflow Runs, Checkpoints, Integrations)', () => {
  let tempDir: string;
  let db: AppDatabase;
  let projectService: ProjectService;
  let workflowService: WorkflowService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mintaai-p6-core-'));
    db = await createDatabase(path.join(tempDir, 'test.db'));
    projectService = new ProjectService(db);
    workflowService = new WorkflowService(db);
  });

  afterEach(() => {
    closeDatabase(db);
    try {
      fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      // ignore Windows WAL cleanup race
    }
  });

  it('persists workflow runs, auto-numbers checkpoints, and computes live integrations overview', async () => {
    const project = await projectService.createProject({ name: 'Workflow App' });

    const run = await workflowService.createWorkflowRun(project.id, {
      title: 'Phase 6 Rollout',
      phase: 'phase-6',
      status: 'active',
      currentStep: 'Implement workflow ledger',
    });
    expect(run.status).toBe('active');

    const paused = await workflowService.updateWorkflowRun(run.id, {
      status: 'paused',
      resumeNotes: 'Resume at checkpoint verification',
    });
    expect(paused.status).toBe('paused');

    const cp = await workflowService.createCheckpoint(project.id, {
      workflowRunId: run.id,
      phase: 'phase-6',
      summary: 'Verified workflow persistence',
      verificationStatus: 'verified',
    });
    expect(cp.code).toBe('CP-0001');

    const overview = await workflowService.getIntegrationsOverview();
    expect(overview.items.length).toBe(5);
    expect(overview.items.find((i) => i.id === 'sqlite-wal')?.status).toBe('healthy');
    expect(overview.items.find((i) => i.id === 'zed-mcp')?.status).toBe('healthy');
  });
});

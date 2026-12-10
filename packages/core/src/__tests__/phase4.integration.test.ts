import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabase, createDatabase, type AppDatabase } from '@mintaai/database';
import { ProjectService } from '../project.service';
import { TaskService } from '../task.service';

describe('@mintaai/core Phase 4 integration (Tasks, Milestones, DAG, Claim)', () => {
  let tempDir: string;
  let db: AppDatabase;
  let projectService: ProjectService;
  let taskService: TaskService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mintaai-p4-core-'));
    db = await createDatabase(path.join(tempDir, 'test.db'));
    projectService = new ProjectService(db);
    taskService = new TaskService(db);
  });

  afterEach(() => {
    closeDatabase(db);
    try {
      fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      // ignore Windows WAL cleanup race
    }
  });

  it('enforces DAG cycle rejection, blocked claims, single-owner lock, and deterministic next-task recommendation', async () => {
    const project = await projectService.createProject({ name: 'Roadmap App' });
    const msActive = await taskService.createMilestone(project.id, {
      title: 'Milestone 1',
      status: 'active',
      sortOrder: 1,
    });

    const t1 = await taskService.createTask(project.id, {
      milestoneId: msActive.id,
      title: 'Design Schema',
      status: 'ready',
      priority: 'high',
      acceptanceCriteria: ['Schema compiles'],
    });
    const t2 = await taskService.createTask(project.id, {
      milestoneId: msActive.id,
      title: 'Build API',
      status: 'ready',
      priority: 'critical',
      acceptanceCriteria: ['Routes return 200'],
    });

    // t2 depends on t1
    const t2WithDep = await taskService.addDependency(t2.id, { dependsOnTaskId: t1.id });
    expect(t2WithDep.blockedBy).toEqual([t1.id]);

    // Adding reverse edge t1 -> t2 must reject with DEPENDENCY_CYCLE
    await expect(
      taskService.addDependency(t1.id, { dependsOnTaskId: t2.id }),
    ).rejects.toMatchObject({ code: 'DEPENDENCY_CYCLE', statusCode: 409 });

    // Claiming blocked task t2 must reject
    await expect(
      taskService.claimTask(t2.id, { owner: 'agent-1' }),
    ).rejects.toMatchObject({ code: 'CONFLICT', statusCode: 409 });

    // Next-task recommendation must pick unblocked t1 (even though t2 is critical, t2 is blocked)
    const rec1 = await taskService.recommendNextTask(project.id);
    expect(rec1.task?.id).toBe(t1.id);
    expect(rec1.blockedCount).toBe(1);

    // Single-owner claim on t1
    const claimed = await taskService.claimTask(t1.id, { owner: 'agent-1' });
    expect(claimed.claimedBy).toBe('agent-1');
    expect(claimed.status).toBe('in_progress');

    // Second owner cannot steal claim
    await expect(
      taskService.claimTask(t1.id, { owner: 'agent-2' }),
    ).rejects.toMatchObject({ code: 'CONFLICT', statusCode: 409 });

    // Complete t1 -> t2 becomes unblocked and recommended
    await taskService.updateTask(t1.id, { status: 'done' });
    const rec2 = await taskService.recommendNextTask(project.id);
    expect(rec2.task?.id).toBe(t2.id);
    expect(rec2.blockedCount).toBe(0);
  });
});

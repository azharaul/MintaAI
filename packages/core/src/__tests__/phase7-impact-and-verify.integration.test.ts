import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  closeDatabase,
  createDatabase,
  type AppDatabase,
} from "@mintaai/database";
import { ActivityService } from "../activity.service";
import { AgentRuntimeService } from "../agent-runtime.service";
import { BackupService } from "../backup.service";
import { KnowledgeService } from "../knowledge.service";
import { ProjectService } from "../project.service";
import { TaskService } from "../task.service";

describe("Phase 7 Backup Integrity Verification & Task Change-Impact Analysis", () => {
  let db: AppDatabase | null = null;
  let tempDir: string | null = null;

  afterEach(() => {
    if (db) {
      closeDatabase(db);
      db = null;
    }
    if (tempDir) {
      try {
        fs.rmSync(tempDir, {
          recursive: true,
          force: true,
          maxRetries: 10,
          retryDelay: 100,
        });
      } catch {
        // Ignore transient Windows WAL cleanup
      }
      tempDir = null;
    }
  });

  it("verifies backup SQLite integrity and rejects traversal filenames", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-verify-"));
    const dbPath = path.join(tempDir, "main.db");
    const backupDir = path.join(tempDir, "backups");

    db = await createDatabase(dbPath);
    const activity = new ActivityService(db);
    const projects = new ProjectService(db, activity);
    const tasks = new TaskService(db, activity);
    const backups = new BackupService(db, activity, backupDir);

    const project = await projects.createProject({
      name: "Backup Verify Project",
    });
    await tasks.createTask(project.id, {
      title: "Seeded task for backup count",
      priority: "medium",
      status: "ready",
      acceptanceCriteria: [],
    });

    const entry = await backups.createBackup();
    const result = await backups.verifyBackup(entry.filename);
    expect(result.ok).toBe(true);
    expect(result.integrityResult.toLowerCase()).toBe("ok");
    expect(result.tableCounts.projects).toBe(1);
    expect(result.tableCounts.tasks).toBe(1);

    await expect(backups.verifyBackup("../main.db")).rejects.toThrow();
  });

  it("computes multi-hop DAG transitive blast radius and upstream blockers", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-impact-"));
    const dbPath = path.join(tempDir, "impact.db");

    db = await createDatabase(dbPath);
    const activity = new ActivityService(db);
    const projects = new ProjectService(db, activity);
    const tasks = new TaskService(db, activity);

    const project = await projects.createProject({
      name: "Impact DAG Project",
    });
    const t1 = await tasks.createTask(project.id, {
      title: "Core Schema",
      priority: "high",
      status: "in_progress",
      acceptanceCriteria: [],
    });
    const t2 = await tasks.createTask(project.id, {
      title: "API Layer",
      priority: "high",
      status: "backlog",
      acceptanceCriteria: [],
    });
    const t3 = await tasks.createTask(project.id, {
      title: "Web UI",
      priority: "medium",
      status: "backlog",
      acceptanceCriteria: [],
    });
    const t4 = await tasks.createTask(project.id, {
      title: "E2E Suite",
      priority: "medium",
      status: "backlog",
      acceptanceCriteria: [],
    });

    // t4 -> t3 -> t2 -> t1
    await tasks.addDependency(t2.id, { dependsOnTaskId: t1.id });
    await tasks.addDependency(t3.id, { dependsOnTaskId: t2.id });
    await tasks.addDependency(t4.id, { dependsOnTaskId: t3.id });

    const t1Impact = await tasks.analyzeTaskImpact(t1.id);
    expect(t1Impact.upstreamBlockers).toHaveLength(0);
    expect(t1Impact.directDependents.map((d) => d.id)).toEqual([t2.id]);
    expect(t1Impact.transitiveDependents).toHaveLength(3);
    expect(t1Impact.impactLevel).toBe("high");

    const t2Impact = await tasks.analyzeTaskImpact(t2.id);
    expect(t2Impact.upstreamBlockers.map((b) => b.id)).toEqual([t1.id]);
    expect(t2Impact.transitiveDependents).toHaveLength(2);
    expect(t2Impact.impactLevel).toBe("medium");

    // Verify MCP tool exposure for mintaai_analyze_impact
    const knowledge = new KnowledgeService(db, activity);
    const agents = new AgentRuntimeService(db, activity, tasks, knowledge);
    const mcpRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "impact-1",
      method: "tools/call",
      params: { name: "mintaai_analyze_impact", arguments: { taskId: t1.id } },
    });
    expect(mcpRes.error).toBeUndefined();
    const contentText = (mcpRes.result as { content: Array<{ text: string }> })
      .content[0]!.text;
    const parsedImpact = JSON.parse(contentText) as {
      impactLevel: string;
      transitiveDependents: unknown[];
    };
    expect(parsedImpact.impactLevel).toBe("high");
    expect(parsedImpact.transitiveDependents).toHaveLength(3);
  });
});

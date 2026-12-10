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
import { KnowledgeService } from "../knowledge.service";
import { ProjectService } from "../project.service";
import { TaskService } from "../task.service";

describe("Phase 7 AGENTS.md Generator & Atomic Exporter", () => {
  let db: AppDatabase | null = null;
  let tempDir: string | null = null;

  afterEach(async () => {
    if (db) {
      await closeDatabase(db);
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
        // Ignore transient Windows WAL lock cleanup
      }
      tempDir = null;
    }
  });

  it("generates AGENTS.md with verified memories only and exports atomically into workspace", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-agents-md-"));
    const dbPath = path.join(tempDir, "test.db");
    const workspaceDir = path.join(tempDir, "workspace");
    fs.mkdirSync(workspaceDir, { recursive: true });

    db = await createDatabase(dbPath);
    const activity = new ActivityService(db);
    const projects = new ProjectService(db, activity);
    const tasks = new TaskService(db, activity);
    const knowledge = new KnowledgeService(db, activity);
    const agents = new AgentRuntimeService(db, activity, tasks, knowledge);

    const project = await projects.createProject({
      name: "Orion Control",
      description: "Test project for AGENTS.md synthesis",
      localWorkspacePath: workspaceDir,
    });

    await tasks.createTask(project.id, {
      title: "Implement telemetry pipeline",
      priority: "high",
      status: "ready",
      acceptanceCriteria: [],
    });

    await knowledge.createMemory({
      projectId: project.id,
      category: "convention",
      title: "Strict TypeScript",
      content: "All packages must pass tsc --noEmit with zero errors.",
      provenance: "user:manual",
      verificationStatus: "verified",
    });

    await knowledge.createMemory({
      projectId: project.id,
      category: "workflow_note",
      title: "Unverified Draft Speculation",
      content: "Should not appear in generated AGENTS.md",
      provenance: "agent:draft",
      verificationStatus: "unverified",
    });

    await agents.createSkill({
      projectId: project.id,
      slug: "safe-release",
      name: "Safe Release",
      description: "Verify lint, typecheck, and build before tagging.",
      instructionsMd: "# Safe Release\nRun full checks.",
      tags: ["release"],
      isEnabled: true,
    });

    const bundle = await agents.generateAgentsMd(project.id);
    expect(bundle.filename).toBe("AGENTS.md");
    expect(bundle.markdown).toContain("# AGENTS.md — Orion Control");
    expect(bundle.markdown).toContain("Implement telemetry pipeline");
    expect(bundle.markdown).toContain("Strict TypeScript");
    expect(bundle.markdown).not.toContain("Unverified Draft Speculation");
    expect(bundle.markdown).toContain("`safe-release`");
    expect(bundle.markdown).toContain("http://127.0.0.1:3000/api/mcp");

    const exported = await agents.exportAgentsMdToWorkspace(project.id);
    expect(exported.bytes).toBeGreaterThan(100);
    expect(fs.existsSync(exported.exportedPath)).toBe(true);
    const diskContent = fs.readFileSync(exported.exportedPath, "utf8");
    expect(diskContent).toContain("# AGENTS.md — Orion Control");
  });
});

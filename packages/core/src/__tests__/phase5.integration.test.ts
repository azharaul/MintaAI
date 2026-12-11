import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeDatabase,
  createDatabase,
  type AppDatabase,
} from "@mintaai/database";
import { AgentRuntimeService } from "../agent-runtime.service";
import { ProjectService } from "../project.service";
import { TaskService } from "../task.service";

describe("@mintaai/core Phase 5 integration (Agents, Skills, Evidence, Zed, MCP)", () => {
  let tempDir: string;
  let db: AppDatabase;
  let projectService: ProjectService;
  let taskService: TaskService;
  let runtime: AgentRuntimeService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-p5-core-"));
    db = await createDatabase(path.join(tempDir, "test.db"));
    projectService = new ProjectService(db);
    taskService = new TaskService(db);
    runtime = new AgentRuntimeService(db, undefined, taskService);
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

  it("manages agent sessions, exports skills safely, records evidence, generates Zed handover, and serves MCP JSON-RPC", async () => {
    const workspaceDir = path.join(tempDir, "repo");
    fs.mkdirSync(workspaceDir, { recursive: true });
    const project = await projectService.createProject({
      name: "Zed Control Plane",
      localWorkspacePath: workspaceDir,
    });

    const task = await taskService.createTask(project.id, {
      title: "Verify MCP server",
      priority: "high",
      status: "ready",
      acceptanceCriteria: ["tools/list returns 6 tools"],
    });

    // Agent session
    const session = await runtime.createSession({
      projectId: project.id,
      agentName: "zed-lead",
      role: "architect",
      clientType: "zed",
      currentTaskId: task.id,
    });
    expect(session.status).toBe("running");

    const completed = await runtime.updateSession(session.id, {
      status: "completed",
      summary: "Finished MCP verification",
    });
    expect(completed.endedAt).toBeTruthy();

    // Skill create & export to .agents/skills/<slug>/SKILL.md
    const skill = await runtime.createSkill({
      projectId: project.id,
      slug: "verify-build",
      name: "Verify Build",
      description: "Run lint, typecheck, and build before commit.",
      instructionsMd: "1. Run pnpm lint\n2. Run pnpm build",
      tags: ["ci"],
      isEnabled: true,
    });
    const exported = await runtime.exportSkillToWorkspace(skill.id, project.id);
    expect(fs.existsSync(exported.exportedPath)).toBe(true);
    expect(fs.readFileSync(exported.exportedPath, "utf8")).toContain(
      "name: verify-build",
    );

    // Verification evidence + Zed handover
    await runtime.recordEvidence(project.id, {
      taskId: task.id,
      kind: "build",
      status: "passed",
      command: "pnpm build",
      summary: "All routes compiled cleanly",
      recordedBy: "zed-lead",
    });
    const handover = await runtime.generateZedHandover(project.id);
    expect(handover.markdown).toContain("Zed Control Plane");
    expect(handover.markdown).toContain(task.code);
    expect(handover.zedMcpConfigJson).toContain("/api/mcp");

    // MCP JSON-RPC 2.0 dispatch
    const initRes = await runtime.handleMcpRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
    });
    expect(initRes.error).toBeUndefined();

    const listRes = await runtime.handleMcpRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    const tools = (listRes.result as { tools: unknown[] }).tools;
    expect(tools.length).toBe(20);

    const ctxRes = await runtime.handleMcpRequest({
      jsonrpc: "2.0",
      id: "ctx-1",
      method: "tools/call",
      params: {
        name: "mintaai_get_project_context",
        arguments: { projectId: project.id },
      },
    });
    expect(ctxRes.error).toBeUndefined();
    const ctxText = (ctxRes.result as { content: Array<{ text: string }> })
      .content[0]!.text;
    const ctxJson = JSON.parse(ctxText) as { project: { id: string } };
    expect(ctxJson.project.id).toBe(project.id);

    const callRes = await runtime.handleMcpRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "mintaai_get_next_task",
        arguments: { projectId: project.id },
      },
    });
    const text = (callRes.result as { content: { text: string }[] }).content[0]!
      .text;
    expect(text).toContain(task.code);
  });
});

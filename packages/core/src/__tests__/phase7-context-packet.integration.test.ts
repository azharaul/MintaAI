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

const EXPECTED_MCP_TOOLS = [
  "mintaai_list_projects",
  "mintaai_get_next_task",
  "mintaai_claim_task",
  "mintaai_search_knowledge",
  "mintaai_record_memory",
  "mintaai_record_evidence",
  "mintaai_analyze_impact",
  "mintaai_get_project_context",
  "mintaai_get_project",
  "mintaai_list_tasks",
  "mintaai_update_task_status",
  "mintaai_list_specifications",
  "mintaai_get_handover_packet",
  "mintaai_list_checkpoints",
  "mintaai_record_checkpoint",
  "mintaai_list_memories",
  "mintaai_create_memory",
  "mintaai_list_workflows",
  "mintaai_create_workflow",
  "mintaai_update_workflow",
  "mintaai_create_task",
  "mintaai_release_task",
  "mintaai_list_evidence",
  "mintaai_list_skills",
];

describe("Phase 7 Project Context Packet & MCP Tool Registry", () => {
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

  it("assembles a filtered project context packet and exposes all 24 MCP tools", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-context-"));
    const dbPath = path.join(tempDir, "context.db");

    db = await createDatabase(dbPath);
    const activity = new ActivityService(db);
    const projects = new ProjectService(db, activity);
    const tasks = new TaskService(db, activity);
    const knowledge = new KnowledgeService(db, activity);
    const agents = new AgentRuntimeService(db, activity, tasks, knowledge);

    const project = await projects.createProject({
      name: "Context Packet Project",
      description: "Verifies consolidated MCP context assembly",
    });

    const inProgressTask = await tasks.createTask(project.id, {
      title: "Active Migration Task",
      priority: "high",
      status: "in_progress",
      acceptanceCriteria: ["Run schema verification"],
    });
    const readyTask = await tasks.createTask(project.id, {
      title: "Next Ready Task",
      priority: "critical",
      status: "ready",
      acceptanceCriteria: ["Ship endpoint"],
    });

    // Seed verified, human_confirmed, and unverified memories
    const verifiedMem = await knowledge.createMemory({
      projectId: project.id,
      category: "architecture_decision",
      title: "SQLite WAL Mode",
      content: "Always keep journal_mode=WAL enabled.",
      provenance: "user:manual",
      verificationStatus: "verified",
    });
    const confirmedMem = await knowledge.createMemory({
      projectId: project.id,
      category: "convention",
      title: "No Force Push",
      content: "Never force-push to develop or main.",
      provenance: "user:manual",
      verificationStatus: "human_confirmed",
    });
    await knowledge.createMemory({
      projectId: project.id,
      category: "troubleshooting",
      title: "Unverified Agent Guess",
      content: "Should be excluded from trusted packet.",
      provenance: "agent:zed",
      verificationStatus: "agent_reported",
    });

    // Seed enabled and disabled skills
    const enabledSkill = await agents.createSkill({
      projectId: project.id,
      slug: "safe-git-workflow",
      name: "Safe Git Workflow",
      description: "Enforce clean git flags",
      instructionsMd: "Always use --no-pager and --no-optional-locks.",
      tags: ["git", "safety"],
      isEnabled: true,
    });
    await agents.createSkill({
      projectId: project.id,
      slug: "deprecated-skill",
      name: "Deprecated Skill",
      description: "Disabled skill should be omitted",
      instructionsMd: "Do not include.",
      tags: ["deprecated"],
      isEnabled: false,
    });

    // 1. Direct service packet verification
    const packet = await agents.getProjectContextPacket(project.id);
    expect(packet.project.id).toBe(project.id);
    expect(packet.project.name).toBe("Context Packet Project");
    expect(packet.recommendedNextTask.task?.id).toBe(readyTask.id);
    expect(packet.inProgressTasks.map((t) => t.id)).toEqual([
      inProgressTask.id,
    ]);
    expect(packet.verifiedMemories.map((m) => m.id).sort()).toEqual(
      [verifiedMem.id, confirmedMem.id].sort(),
    );
    expect(packet.enabledSkills.map((s) => s.slug)).toContain(
      enabledSkill.slug,
    );
    expect(
      packet.enabledSkills.some((s) => s.name === "Deprecated Skill"),
    ).toBe(false);

    // 2. MCP notifications/initialized & tools/list registry check (all 24 tools)
    const notifRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    });
    expect(notifRes).toBeNull();

    const listRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-1",
      method: "tools/list",
    });
    expect(listRes.error).toBeUndefined();
    const listedNames = (
      listRes.result as { tools: Array<{ name: string }> }
    ).tools.map((t) => t.name);
    for (const toolName of EXPECTED_MCP_TOOLS) {
      expect(listedNames).toContain(toolName);
    }
    expect(listedNames).toHaveLength(24);

    // 3. MCP tools/call for mintaai_get_project_context
    const callRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "ctx-1",
      method: "tools/call",
      params: {
        name: "mintaai_get_project_context",
        arguments: { projectId: project.id },
      },
    });
    expect(callRes.error).toBeUndefined();
    const rawText = (callRes.result as { content: Array<{ text: string }> })
      .content[0]!.text;
    const mcpPacket = JSON.parse(rawText) as typeof packet;
    expect(mcpPacket.project.id).toBe(project.id);
    expect(mcpPacket.recommendedNextTask.task?.id).toBe(readyTask.id);
    expect(mcpPacket.verifiedMemories).toHaveLength(2);

    // 4. Unknown projectId returns JSON-RPC error
    const missingRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "ctx-missing",
      method: "tools/call",
      params: {
        name: "mintaai_get_project_context",
        arguments: { projectId: "non-existent-project-id" },
      },
    });
    expect(missingRes.error).toBeDefined();
  });
});

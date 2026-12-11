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
import { SpecificationService } from "../specification.service";
import { TaskService } from "../task.service";
import { WorkflowService } from "../workflow.service";

describe("Phase 7 MCP JSON-RPC Edge Cases & Integrations Overview", () => {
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

  it("handles MCP initialize, ping, invalid envelopes, unknown methods, and unknown tools", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-mcp-edge-"));
    db = await createDatabase(path.join(tempDir, "mcp-edge.db"));

    const activity = new ActivityService(db);
    const tasks = new TaskService(db, activity);
    const knowledge = new KnowledgeService(db, activity);
    const agents = new AgentRuntimeService(db, activity, tasks, knowledge);

    // 1. initialize handshake
    const initRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "init-1",
      method: "initialize",
    });
    expect(initRes.error).toBeUndefined();
    const initResult = initRes.result as {
      protocolVersion: string;
      serverInfo: { name: string };
      capabilities: { tools: Record<string, unknown> };
    };
    expect(initResult.protocolVersion).toBe("2024-11-05");
    expect(initResult.serverInfo.name).toBe("mintaai-mcp");
    expect(initResult.capabilities.tools).toEqual({});

    // 2. notifications/initialized -> null (no JSON-RPC response body per spec)
    const notifRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    });
    expect(notifRes).toBeNull();

    // 3. ping liveness check
    const pingRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "ping-1",
      method: "ping",
    });
    expect(pingRes.error).toBeUndefined();
    expect(pingRes.result).toEqual({});

    // 4. Invalid JSON-RPC envelope -> -32600
    const invalidRes = await agents.handleMcpRequest({
      jsonrpc: "1.0",
      method: "tools/list",
    });
    expect(invalidRes?.error?.code).toBe(-32600);

    // 5. Unknown method -> -32601
    const unknownMethodRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "unk-method",
      method: "resources/nonexistent",
    });
    expect(unknownMethodRes?.error?.code).toBe(-32601);
    expect(unknownMethodRes?.error?.message).toContain("Method not found");

    // 6. Unknown tool -> -32000
    const unknownToolRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "unk-tool",
      method: "tools/call",
      params: {
        name: "mintaai_nonexistent_tool",
        arguments: {},
      },
    });
    expect(unknownToolRes.error?.code).toBe(-32000);
  });

  it("dispatches all 16 expanded MCP lifecycle tools (24 total) accurately", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-mcp-13-"));
    const repoDir = path.join(tempDir, "sample-repo");
    fs.mkdirSync(repoDir, { recursive: true });
    db = await createDatabase(path.join(tempDir, "mcp-13.db"));

    const activity = new ActivityService(db);
    const projects = new ProjectService(db, activity);
    const tasks = new TaskService(db, activity);
    const specs = new SpecificationService(db, activity);
    const knowledge = new KnowledgeService(db, activity);
    const agents = new AgentRuntimeService(db, activity, tasks, knowledge);

    const project = await projects.createProject({
      name: "MCP Lifecycle Project",
      description: "Tests 13-tool MCP dispatch",
      localWorkspacePath: tempDir,
    });
    await projects.associateRepository(project.id, {
      name: "sample-repo",
      localPath: repoDir,
    });

    const milestone = await tasks.createMilestone(project.id, {
      title: "Phase 8 Release",
      status: "active",
      sortOrder: 1,
    });
    const t1 = await tasks.createTask(project.id, {
      title: "Upgrade MCP server",
      priority: "high",
      status: "ready",
      milestoneId: milestone.id,
      acceptanceCriteria: ["Expose 13 tools"],
    });
    await tasks.createTask(project.id, {
      title: "Archive old notes",
      priority: "low",
      status: "backlog",
      acceptanceCriteria: [],
    });

    const prdSpec = await specs.createSpecification(project.id, {
      docType: "prd",
      title: "Control Plane PRD",
      contentMd: "# PRD\nCore goals",
      status: "draft",
    });
    await specs.approveSpecification(project.id, prdSpec.id);
    await specs.createSpecification(project.id, {
      docType: "api",
      title: "MCP API Spec",
      contentMd: "# API\nJSON-RPC 2.0",
      status: "draft",
    });

    // Claim t1 so we can verify releaseClaim behavior
    await tasks.claimTask(t1.id, { owner: "zed-agent" });

    // tools/list returns 13 tools
    const listRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-13",
      method: "tools/list",
    });
    const tools = (listRes.result as { tools: Array<{ name: string }> }).tools;
    expect(tools).toHaveLength(24);

    // 1. mintaai_get_project
    const projRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "get-proj",
      method: "tools/call",
      params: { name: "mintaai_get_project", arguments: { projectId: project.id } },
    });
    expect(projRes.error).toBeUndefined();
    const projData = JSON.parse(
      (projRes.result as { content: Array<{ text: string }> }).content[0]!.text,
    ) as { id: string; name: string; repositories: Array<{ name: string }> };
    expect(projData.id).toBe(project.id);
    expect(projData.repositories).toHaveLength(1);
    expect(projData.repositories[0]?.name).toBe("sample-repo");

    // 2. mintaai_list_tasks with status + milestoneId filters
    const listTasksRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-tasks",
      method: "tools/call",
      params: {
        name: "mintaai_list_tasks",
        arguments: {
          projectId: project.id,
          status: "in_progress",
          milestoneId: milestone.id,
        },
      },
    });
    expect(listTasksRes.error).toBeUndefined();
    const tasksData = JSON.parse(
      (listTasksRes.result as { content: Array<{ text: string }> }).content[0]!.text,
    ) as { tasks: Array<{ id: string; status: string }> };
    expect(tasksData.tasks).toHaveLength(1);
    expect(tasksData.tasks[0]?.id).toBe(t1.id);

    // 3. mintaai_update_task_status (rejects invalid status without releasing claim, then transitions + releases)
    const badStatusRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "bad-status",
      method: "tools/call",
      params: {
        name: "mintaai_update_task_status",
        arguments: { taskId: t1.id, status: "not_a_real_status", releaseClaim: true },
      },
    });
    expect(badStatusRes.error?.code).toBe(-32000);
    expect((await tasks.getTaskById(t1.id))?.claimedBy).toBe("zed-agent");

    const updateStatusRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "update-status",
      method: "tools/call",
      params: {
        name: "mintaai_update_task_status",
        arguments: { taskId: t1.id, status: "done", releaseClaim: true },
      },
    });
    expect(updateStatusRes.error).toBeUndefined();
    const updatedTask = JSON.parse(
      (updateStatusRes.result as { content: Array<{ text: string }> }).content[0]!.text,
    ) as { id: string; status: string; claimedBy: string | null };
    expect(updatedTask.status).toBe("done");
    expect(updatedTask.claimedBy).toBeNull();

    // 4. mintaai_list_specifications with docType + status filters
    const listSpecsRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-specs",
      method: "tools/call",
      params: {
        name: "mintaai_list_specifications",
        arguments: { projectId: project.id, docType: "prd", status: "approved" },
      },
    });
    expect(listSpecsRes.error).toBeUndefined();
    const specsData = JSON.parse(
      (listSpecsRes.result as { content: Array<{ text: string }> }).content[0]!.text,
    ) as { specifications: Array<{ id: string; docType: string; status: string }> };
    expect(specsData.specifications).toHaveLength(1);
    expect(specsData.specifications[0]?.id).toBe(prdSpec.id);

    // 5. mintaai_get_handover_packet (also verifies MINTAAI_URL override)
    const prevUrl = process.env.MINTAAI_URL;
    process.env.MINTAAI_URL = "http://127.0.0.1:4123/";
    try {
      const handoverRes = await agents.handleMcpRequest({
        jsonrpc: "2.0",
        id: "handover",
        method: "tools/call",
        params: {
          name: "mintaai_get_handover_packet",
          arguments: { projectId: project.id },
        },
      });
      expect(handoverRes.error).toBeUndefined();
      const handoverData = JSON.parse(
        (handoverRes.result as { content: Array<{ text: string }> }).content[0]!.text,
      ) as { projectId: string; markdown: string; zedMcpConfigJson: string };
      expect(handoverData.projectId).toBe(project.id);
      expect(handoverData.markdown).toContain("MCP Lifecycle Project");
      expect(handoverData.zedMcpConfigJson).toContain(
        "http://127.0.0.1:4123/api/mcp",
      );
    } finally {
      if (prevUrl === undefined) delete process.env.MINTAAI_URL;
      else process.env.MINTAAI_URL = prevUrl;
    }

    // 6. mintaai_record_checkpoint (auto-code CP-0001 + explicit CP-0072) & mintaai_list_checkpoints
    const cpAutoRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "cp-auto",
      method: "tools/call",
      params: {
        name: "mintaai_record_checkpoint",
        arguments: {
          projectId: project.id,
          phase: "phase-8",
          branch: "develop",
          commitSha: "abc1234",
          summary: "Auto-numbered checkpoint via MCP",
          verificationStatus: "verified",
        },
      },
    });
    expect(cpAutoRes.error).toBeUndefined();
    const cpAutoData = JSON.parse(
      (cpAutoRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { code: string; phase: string; verificationStatus: string };
    expect(cpAutoData.code).toBe("CP-0001");
    expect(cpAutoData.verificationStatus).toBe("verified");

    const cpExplicitRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "cp-explicit",
      method: "tools/call",
      params: {
        name: "mintaai_record_checkpoint",
        arguments: {
          projectId: project.id,
          code: "cp-0072",
          phase: "phase-8",
          summary: "Explicit checkpoint code normalized uppercase",
        },
      },
    });
    expect(cpExplicitRes.error).toBeUndefined();
    const cpExplicitData = JSON.parse(
      (cpExplicitRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { code: string };
    expect(cpExplicitData.code).toBe("CP-0072");

    const listCpRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-cp",
      method: "tools/call",
      params: {
        name: "mintaai_list_checkpoints",
        arguments: { projectId: project.id },
      },
    });
    expect(listCpRes.error).toBeUndefined();
    const listCpData = JSON.parse(
      (listCpRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { checkpoints: Array<{ code: string }> };
    expect(listCpData.checkpoints.map((c) => c.code)).toContain("CP-0001");
    expect(listCpData.checkpoints.map((c) => c.code)).toContain("CP-0072");

    // 7. mintaai_list_memories (category filter + invalid category error)
    await knowledge.createMemory({
      projectId: project.id,
      category: "architecture_decision",
      title: "Local-first SQLite WAL",
      content: "Keep all control-plane metadata inside WAL-mode SQLite.",
      provenance: "test:mcp",
      verificationStatus: "verified",
    });
    await knowledge.createMemory({
      projectId: project.id,
      category: "convention",
      title: "Conventional Commits",
      content: "Always append (CP-XXXX) on milestone commits.",
      provenance: "test:mcp",
      verificationStatus: "verified",
    });

    const filteredMemRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-mem-filtered",
      method: "tools/call",
      params: {
        name: "mintaai_list_memories",
        arguments: {
          projectId: project.id,
          category: "architecture_decision",
        },
      },
    });
    expect(filteredMemRes.error).toBeUndefined();
    const filteredMemData = JSON.parse(
      (filteredMemRes.result as { content: Array<{ text: string }> })
        .content[0]!.text,
    ) as { memories: Array<{ title: string; category: string }> };
    expect(filteredMemData.memories).toHaveLength(1);
    expect(filteredMemData.memories[0]?.title).toBe("Local-first SQLite WAL");

    const badMemCatRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-mem-bad-cat",
      method: "tools/call",
      params: {
        name: "mintaai_list_memories",
        arguments: { projectId: project.id, category: "invalid_category" },
      },
    });
    expect(badMemCatRes.error?.code).toBe(-32000);

    // 8. mintaai_create_memory via MCP
    const createdMemRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "create-mem",
      method: "tools/call",
      params: {
        name: "mintaai_create_memory",
        arguments: {
          projectId: project.id,
          category: "workflow_note",
          title: "MCP Workflow Handover",
          content: "Created directly via mintaai_create_memory tool.",
          verificationStatus: "verified",
        },
      },
    });
    expect(createdMemRes.error).toBeUndefined();
    const createdMemData = JSON.parse(
      (createdMemRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { id: string; title: string; provenance: string; verificationStatus: string };
    expect(createdMemData.title).toBe("MCP Workflow Handover");
    expect(createdMemData.provenance).toBe("agent:mcp");
    expect(createdMemData.verificationStatus).toBe("verified");

    // 9. mintaai_create_workflow, mintaai_update_workflow, mintaai_list_workflows
    const createWfRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "create-wf",
      method: "tools/call",
      params: {
        name: "mintaai_create_workflow",
        arguments: {
          projectId: project.id,
          title: "Phase 8 Hardening",
          phase: "phase-8",
          currentStep: "Expand MCP lifecycle",
        },
      },
    });
    expect(createWfRes.error).toBeUndefined();
    const createdWf = JSON.parse(
      (createWfRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { id: string; status: string; title: string };
    expect(createdWf.status).toBe("active");

    const updateWfRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "update-wf",
      method: "tools/call",
      params: {
        name: "mintaai_update_workflow",
        arguments: {
          runId: createdWf.id,
          status: "completed",
          resumeNotes: "Verified 24 live MCP tools.",
        },
      },
    });
    expect(updateWfRes.error).toBeUndefined();
    const updatedWf = JSON.parse(
      (updateWfRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { id: string; status: string; resumeNotes: string | null };
    expect(updatedWf.status).toBe("completed");
    expect(updatedWf.resumeNotes).toBe("Verified 24 live MCP tools.");

    const listWfRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-wf",
      method: "tools/call",
      params: {
        name: "mintaai_list_workflows",
        arguments: { projectId: project.id },
      },
    });
    expect(listWfRes.error).toBeUndefined();
    const listWfData = JSON.parse(
      (listWfRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { workflowRuns: Array<{ id: string; status: string }> };
    expect(listWfData.workflowRuns).toHaveLength(1);
    expect(listWfData.workflowRuns[0]?.status).toBe("completed");

    // 10. mintaai_create_task + mintaai_claim_task + mintaai_release_task (owner conflict + clean release)
    const createTaskRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "create-task",
      method: "tools/call",
      params: {
        name: "mintaai_create_task",
        arguments: {
          projectId: project.id,
          title: "MCP Created Task",
          priority: "high",
          status: "ready",
          acceptanceCriteria: ["Passes automated verification"],
        },
      },
    });
    expect(createTaskRes.error).toBeUndefined();
    const mcpCreatedTask = JSON.parse(
      (createTaskRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { id: string; title: string; status: string; priority: string };
    expect(mcpCreatedTask.title).toBe("MCP Created Task");
    expect(mcpCreatedTask.status).toBe("ready");
    expect(mcpCreatedTask.priority).toBe("high");

    const claimMcpTaskRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "claim-mcp-task",
      method: "tools/call",
      params: {
        name: "mintaai_claim_task",
        arguments: { taskId: mcpCreatedTask.id, owner: "SA-05" },
      },
    });
    expect(claimMcpTaskRes.error).toBeUndefined();

    const wrongOwnerReleaseRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "release-wrong-owner",
      method: "tools/call",
      params: {
        name: "mintaai_release_task",
        arguments: { taskId: mcpCreatedTask.id, owner: "SA-09" },
      },
    });
    expect(wrongOwnerReleaseRes.error?.code).toBe(-32000);

    const releaseRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "release-mcp-task",
      method: "tools/call",
      params: {
        name: "mintaai_release_task",
        arguments: { taskId: mcpCreatedTask.id, owner: "SA-05" },
      },
    });
    expect(releaseRes.error).toBeUndefined();
    const releasedTask = JSON.parse(
      (releaseRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { id: string; claimedBy: string | null; status: string };
    expect(releasedTask.claimedBy).toBeNull();
    expect(releasedTask.status).toBe("ready");

    // 11. mintaai_list_evidence (records evidence via MCP, then lists it)
    const recEvRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "rec-ev",
      method: "tools/call",
      params: {
        name: "mintaai_record_evidence",
        arguments: {
          projectId: project.id,
          kind: "integration_test",
          status: "passed",
          summary: "24-tool MCP suite verified",
          command: "pnpm test",
        },
      },
    });
    expect(recEvRes.error).toBeUndefined();

    const listEvRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-ev",
      method: "tools/call",
      params: {
        name: "mintaai_list_evidence",
        arguments: { projectId: project.id },
      },
    });
    expect(listEvRes.error).toBeUndefined();
    const listEvData = JSON.parse(
      (listEvRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { projectId: string; evidence: Array<{ summary: string }> };
    expect(listEvData.projectId).toBe(project.id);
    expect(
      listEvData.evidence.some(
        (ev) => ev.summary === "24-tool MCP suite verified",
      ),
    ).toBe(true);

    // 12. mintaai_list_skills (workspace + project-scoped)
    await agents.createSkill({
      projectId: project.id,
      slug: "mcp-audit-skill",
      name: "MCP Audit Skill",
      description: "Verify MCP lifecycle tools",
      instructionsMd: "# Audit\nCheck tools/list.",
      isEnabled: true,
      tags: ["mcp", "audit"],
    });
    const listSkillsRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "list-skills",
      method: "tools/call",
      params: {
        name: "mintaai_list_skills",
        arguments: { projectId: project.id },
      },
    });
    expect(listSkillsRes.error).toBeUndefined();
    const listSkillsData = JSON.parse(
      (listSkillsRes.result as { content: Array<{ text: string }> }).content[0]!
        .text,
    ) as { projectId: string | null; skills: Array<{ slug: string }> };
    expect(listSkillsData.projectId).toBe(project.id);
    expect(
      listSkillsData.skills.some((s) => s.slug === "mcp-audit-skill"),
    ).toBe(true);
  });

  it("reports accurate live diagnostics in WorkflowService.getIntegrationsOverview", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-integ-"));
    db = await createDatabase(path.join(tempDir, "integ.db"));

    const activity = new ActivityService(db);
    const projects = new ProjectService(db, activity);
    const workflows = new WorkflowService(db, activity);

    // Baseline before linking any workspace
    const initial = await workflows.getIntegrationsOverview();
    expect(initial.items).toHaveLength(5);

    const sqliteItem = initial.items.find((i) => i.id === "sqlite-wal");
    const mcpItem = initial.items.find((i) => i.id === "zed-mcp");
    const gitItem = initial.items.find((i) => i.id === "local-git");

    expect(sqliteItem?.status).toBe("healthy");
    expect(sqliteItem?.summary.toLowerCase()).toContain("journal_mode=wal");
    expect(mcpItem?.status).toBe("healthy");
    expect(mcpItem?.summary).toContain("24 MintaAI tools");
    expect(mcpItem?.endpointOrPath).toBe("http://127.0.0.1:3000/api/mcp");
    expect(gitItem?.status).toBe("unconfigured");

    // Create a project with a local workspace path and verify local-git transitions to configured
    await projects.createProject({
      name: "Workspace Linked Project",
      localWorkspacePath: tempDir,
    });

    const after = await workflows.getIntegrationsOverview();
    const gitAfter = after.items.find((i) => i.id === "local-git");
    expect(gitAfter?.status).toBe("configured");
    expect(gitAfter?.summary).toContain("1 of 1 project(s)");
  });
});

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

    // 2. ping liveness check
    const pingRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "ping-1",
      method: "ping",
    });
    expect(pingRes.error).toBeUndefined();
    expect(pingRes.result).toEqual({});

    // 3. Invalid JSON-RPC envelope -> -32600
    const invalidRes = await agents.handleMcpRequest({
      jsonrpc: "1.0",
      method: "tools/list",
    });
    expect(invalidRes.error?.code).toBe(-32600);

    // 4. Unknown method -> -32601
    const unknownMethodRes = await agents.handleMcpRequest({
      jsonrpc: "2.0",
      id: "unk-method",
      method: "resources/nonexistent",
    });
    expect(unknownMethodRes.error?.code).toBe(-32601);
    expect(unknownMethodRes.error?.message).toContain("Method not found");

    // 5. Unknown tool -> -32000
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
    expect(mcpItem?.summary).toContain("8 MintaAI tools");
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

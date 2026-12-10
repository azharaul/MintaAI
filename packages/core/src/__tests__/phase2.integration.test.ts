import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  closeDatabase,
  createDatabase,
  type AppDatabase,
} from "@mintaai/database";
import { ActivityService } from "../activity.service";
import { ChatService } from "../chat.service";
import { PlannerService } from "../planner.service";
import { ProjectService } from "../project.service";
import { ProviderService } from "../provider.service";
import { SpecificationService } from "../specification.service";

describe("@mintaai/core Phase 2 integration", () => {
  let mockServer: http.Server;
  let mockBaseUrl: string;
  let tempDir: string;
  let db: AppDatabase;
  let projects: ProjectService;
  let providers: ProviderService;
  let specs: SpecificationService;
  let chat: ChatService;
  let planner: PlannerService;

  beforeAll(async () => {
    mockServer = http.createServer((req, res) => {
      if (req.url === "/v1/models" && req.method === "GET") {
        res.writeHead(200, {
          "Content-Type": "application/json",
          Connection: "close",
        });
        res.end(
          JSON.stringify({
            data: [{ id: "mock-planner-v1" }, { id: "mock-chat-v1" }],
          }),
        );
        return;
      }

      if (req.url === "/v1/chat/completions" && req.method === "POST") {
        let body = "";
        req.on("data", (chunk) => {
          body += chunk;
        });
        req.on("end", () => {
          const parsed = JSON.parse(body) as {
            model?: string;
            messages?: Array<{ content: string }>;
          };
          const lastMsg =
            parsed.messages?.[parsed.messages.length - 1]?.content ?? "";
          res.writeHead(200, {
            "Content-Type": "application/json",
            Connection: "close",
          });
          res.end(
            JSON.stringify({
              model: parsed.model ?? "mock-planner-v1",
              choices: [
                {
                  message: {
                    role: "assistant",
                    content: `# Generated Draft\n\nEcho: ${lastMsg.slice(0, 60)}`,
                  },
                },
              ],
            }),
          );
        });
        return;
      }

      res.writeHead(404);
      res.end();
    });

    await new Promise<void>((resolve) => {
      mockServer.listen(0, "127.0.0.1", () => {
        const addr = mockServer.address();
        if (addr && typeof addr === "object") {
          mockBaseUrl = `http://127.0.0.1:${addr.port}/v1`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => mockServer.close(() => resolve()));
  });

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-p2-"));
    db = await createDatabase(path.join(tempDir, "phase2.db"));
    const activity = new ActivityService(db);
    projects = new ProjectService(db, activity);
    providers = new ProviderService(db, activity);
    specs = new SpecificationService(db, activity);
    chat = new ChatService(db, activity, providers);
    planner = new PlannerService(db, activity, providers, specs);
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
      // Windows WAL cleanup grace
    }
  });

  it("manages AI providers with secret masking and tests connection", async () => {
    const created = await providers.createProvider({
      name: "Local Mock OpenAI",
      kind: "openai_compatible",
      baseUrl: mockBaseUrl,
      apiKey: "sk-test-secret-9999",
      defaultModel: "mock-planner-v1",
    });

    expect(created.hasApiKey).toBe(true);
    expect(created.apiKeyMasked).toBe("sk-t••••9999");
    expect(created.isDefault).toBe(true);

    const testResult = await providers.testConnection(created.id);
    expect(testResult.ok).toBe(true);
    expect(testResult.modelsFound).toContain("mock-planner-v1");
  });

  it("generates planner draft, approves to spec with Markdown export, and protects approved spec", async () => {
    const project = await projects.createProject({
      name: "Planner Workspace",
      localWorkspacePath: tempDir,
    });

    await providers.createProvider({
      name: "Mock Provider",
      kind: "openai_compatible",
      baseUrl: mockBaseUrl,
      defaultModel: "mock-planner-v1",
    });

    const draft = await planner.generateDraft({
      projectId: project.id,
      artifactType: "prd",
      ideaPrompt:
        "Build a fast local-first markdown note workspace for solo devs.",
    });

    expect(draft.contentMd).toContain("# Generated Draft");
    expect(draft.modelUsed).toBe("mock-planner-v1");

    const approvedSpec = await planner.approveDraftToSpec({
      projectId: project.id,
      docType: "prd",
      title: "Core PRD",
      contentMd: draft.contentMd,
      approveImmediately: true,
      exportToWorkspace: true,
    });

    expect(approvedSpec.status).toBe("approved");
    expect(approvedSpec.filePath).not.toBeNull();
    expect(fs.existsSync(approvedSpec.filePath!)).toBe(true);

    // Must block silent overwrite of approved spec
    await expect(
      specs.updateSpecification(project.id, approvedSpec.id, {
        contentMd: "# Silently Overwritten",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT", statusCode: 409 });

    // Must allow creating a new draft version explicitly
    const v2 = await specs.updateSpecification(project.id, approvedSpec.id, {
      contentMd: "# Core PRD v2",
      createNewVersion: true,
    });
    expect(v2.version).toBe(2);
    expect(v2.status).toBe("draft");
  });

  it("persists project-aware chat threads and messages with context attribution", async () => {
    const project = await projects.createProject({ name: "Chat Project" });
    await providers.createProvider({
      name: "Mock Provider",
      kind: "openai_compatible",
      baseUrl: mockBaseUrl,
      defaultModel: "mock-chat-v1",
    });

    const spec = await specs.createSpecification(project.id, {
      docType: "architecture",
      title: "System Arch",
      contentMd: "# Architecture\nSQLite + Next.js",
    });

    const thread = await chat.createThread({
      projectId: project.id,
      title: "Architecture Review",
      mode: "architecture",
    });

    const result = await chat.sendMessage(thread.id, {
      content: "Review our SQLite boundaries.",
      attachSpecIds: [spec.id],
    });

    expect(result.userMessage.role).toBe("user");
    expect(result.assistantMessage.role).toBe("assistant");
    expect(result.contextSources).toContain(`project:${project.slug}`);
    expect(result.contextSources).toContain(
      `spec:architecture/${spec.slug}@v1`,
    );

    const loaded = await chat.getThreadWithMessages(thread.id);
    expect(loaded?.messages).toHaveLength(2);
  });
});

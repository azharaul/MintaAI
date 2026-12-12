import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { normalizeGrillMeQuestions } from "@mintaai/core";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { POST as createProject } from "@/app/api/projects/route";
import { POST as createProvider } from "@/app/api/providers/route";
import { POST as testProvider } from "@/app/api/providers/[id]/test/route";
import { POST as generatePlan } from "@/app/api/planner/generate/route";
import { POST as approvePlan } from "@/app/api/planner/approve/route";
import { POST as grillMe } from "@/app/api/planner/grill-me/route";
import { POST as generateBundle } from "@/app/api/planner/generate-bundle/route";
import { POST as reviseBundle } from "@/app/api/planner/revise-bundle/route";
import { POST as approveBundle } from "@/app/api/planner/approve-bundle/route";
import { POST as bootstrapWorkspace } from "@/app/api/planner/bootstrap-workspace/route";
import {
  DELETE as deleteDir,
  GET as browseDirs,
  PATCH as renameDir,
} from "@/app/api/system/browse-dirs/route";
import {
  GET as listChatThreads,
  POST as createChatThread,
} from "@/app/api/chat/threads/route";
import {
  DELETE as deleteChatThread,
  PATCH as patchChatThread,
} from "@/app/api/chat/threads/[threadId]/route";
import {
  GET as getThreadMessages,
  POST as sendThreadMessage,
} from "@/app/api/chat/threads/[threadId]/messages/route";
import { PATCH as editThreadMessage } from "@/app/api/chat/threads/[threadId]/messages/[messageId]/route";
import { getServices, resetServices } from "@/lib/server/services";

describe("API Route Handlers (provider connection test, AI planner generate/approve, chat messages)", () => {
  let mockServer: http.Server;
  let mockBaseUrl: string;
  let tempDir: string;
  let workspaceDir: string;
  let prevDbPath: string | undefined;

  beforeAll(async () => {
    mockServer = http.createServer((req, res) => {
      if (req.method === "GET" && req.url?.endsWith("/models")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            object: "list",
            data: [{ id: "mock-local-v1", object: "model" }],
          }),
        );
        return;
      }

      if (req.method === "POST" && req.url?.endsWith("/chat/completions")) {
        let body = "";
        req.on("data", (chunk) => {
          body += String(chunk);
        });
        req.on("end", () => {
          if (body.includes("__FORCE_PROVIDER_ERROR__")) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({ error: "Simulated upstream LLM failure" }),
            );
            return;
          }
          let reply: string;
          if (body.includes("/grill-me")) {
            reply = JSON.stringify({
              summary:
                "Shared understanding established across PRD and Requirements.",
              settledDecisions: [
                "Use Rust for the core service instead of Python.",
                "Store specifications in a local Obsidian vault.",
              ],
              isReadyForSpec: true,
              synthesizedBrief:
                "## Synthesized Brief\n- Runtime: Rust\n- Knowledge: Auto-created Obsidian Vault",
              questions: [
                {
                  id: "q1",
                  category: "Architecture",
                  question: "Which backend runtime should we standardize on?",
                  whyItMatters:
                    "Shapes deployment footprint and performance budget.",
                  recommendedAnswer: "Rust for low-overhead local execution.",
                  quickOptions: ["Rust", "Python", "Node.js"],
                },
              ],
            });
          } else if (body.includes("MintaAI Workspace Bootstrapper")) {
            reply = JSON.stringify({
              milestones: [
                {
                  title: "Phase 1: Core Rust Runtime",
                  description: "Bootstrap CLI and local SQLite persistence.",
                  tasks: [
                    {
                      title: "Initialize Cargo workspace and SQLite layer",
                      description: "Set up project skeleton and DB migrations.",
                      priority: "critical",
                      acceptanceCriteria: ["cargo test passes locally"],
                      dependsOnPrevious: false,
                    },
                    {
                      title: "Implement Obsidian Vault sync service",
                      description: "Write approved specs and index in FTS5.",
                      priority: "high",
                      acceptanceCriteria: ["Vault files indexed in SQLite"],
                      dependsOnPrevious: true,
                    },
                  ],
                },
              ],
              adrs: [
                {
                  code: "ADR-01",
                  title: "Standardize Backend on Rust",
                  context: "Need low-overhead local execution.",
                  decision: "Use Rust instead of Python.",
                  consequences:
                    "Single binary distribution with strict typing.",
                },
              ],
              memories: [
                {
                  category: "constraint",
                  title: "No Python Runtime Dependency",
                  content:
                    "All core backend commands must compile to native Rust without Python.",
                },
              ],
              workflow: {
                title: "Phase 1 Build — Core Rust Runtime",
                phase: "phase-1",
                currentStep: "Initialize Cargo workspace and SQLite layer",
                resumeNotes: "Specs approved and Vault synced.",
                checkpointSummary: "Planning Approved & Workspace Bootstrapped",
              },
              evidenceChecklist: [
                {
                  kind: "unit_test",
                  command: "cargo test",
                  summary: "Verify Rust core unit tests pass",
                },
              ],
            });
          } else if (body.includes("Currently Staged Draft Files:")) {
            reply = JSON.stringify({
              assistantReply:
                "Updated requirements.md to use Rust instead of Python.",
              updates: [
                {
                  artifactType: "requirements",
                  title: "Functional & Non-Functional Requirements",
                  contentMd:
                    "# Functional & Non-Functional Requirements\n\n- Core backend MUST be built in Rust (replacing Python).",
                  changeSummary:
                    "Replaced Python requirement with Rust backend requirement.",
                },
              ],
            });
          } else if (body.toLowerCase().includes("prd")) {
            reply =
              "# Generated PRD Draft\n\n## Goals\n- Local-first continuity across devices.";
          } else if (body.toLowerCase().includes("requirements")) {
            reply =
              "# Functional & Non-Functional Requirements\n\n- Initial draft using Python backend.";
          } else {
            reply = "Acknowledged. Local SQLite WAL continuity is healthy.";
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              id: "chatcmpl-mock-1",
              object: "chat.completion",
              model: "mock-local-v1",
              choices: [
                {
                  index: 0,
                  message: { role: "assistant", content: reply },
                  finish_reason: "stop",
                },
              ],
              usage: {
                prompt_tokens: 24,
                completion_tokens: 18,
                total_tokens: 42,
              },
            }),
          );
        });
        return;
      }

      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Not found" }));
    });

    await new Promise<void>((resolve) => {
      mockServer.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = mockServer.address() as AddressInfo;
    mockBaseUrl = `http://127.0.0.1:${addr.port}/v1`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => mockServer.close(() => resolve()));
  });

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-web-ai-"));
    workspaceDir = path.join(tempDir, "workspace");
    fs.mkdirSync(workspaceDir, { recursive: true });
    prevDbPath = process.env.MINTAAI_DB_PATH;
    process.env.MINTAAI_DB_PATH = path.join(tempDir, "test.db");
    await resetServices();
  });

  afterEach(async () => {
    await resetServices();
    if (prevDbPath === undefined) {
      delete process.env.MINTAAI_DB_PATH;
    } else {
      process.env.MINTAAI_DB_PATH = prevDbPath;
    }
    try {
      fs.rmSync(tempDir, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 50,
      });
    } catch {
      // ignore Windows SQLite handle cleanup race
    }
  });

  async function seedProjectAndProvider() {
    const projectRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "AI Planner & Chat Project",
          localWorkspacePath: workspaceDir,
        }),
      }),
    );
    expect(projectRes.status).toBe(201);
    const { project } = (await projectRes.json()) as {
      project: { id: string };
    };

    const providerRes = await createProvider(
      new NextRequest("http://127.0.0.1:3000/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Loopback Mock LLM",
          kind: "openai_compatible",
          baseUrl: mockBaseUrl,
          apiKey: "sk-local-test-only",
          defaultModel: "mock-local-v1",
          isDefault: true,
        }),
      }),
    );
    expect(providerRes.status).toBe(201);
    const { provider } = (await providerRes.json()) as {
      provider: { id: string };
    };

    return { project, provider };
  }

  it("tests AI provider connectivity via /api/providers/[id]/test against loopback endpoint", async () => {
    const { provider } = await seedProjectAndProvider();

    const testRes = await testProvider(
      new NextRequest(
        `http://127.0.0.1:3000/api/providers/${provider.id}/test`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: provider.id }) },
    );
    expect(testRes.status).toBe(200);
    const body = (await testRes.json()) as {
      result: { ok: boolean; status: string; modelsFound: string[] };
    };
    expect(body.result.ok).toBe(true);
    expect(body.result.status).toBe("ok");
    expect(body.result.modelsFound).toContain("mock-local-v1");
  });

  it("generates a planner draft via /api/planner/generate and approves/exports it via /api/planner/approve", async () => {
    const { project } = await seedProjectAndProvider();

    const genRes = await generatePlan(
      new NextRequest("http://127.0.0.1:3000/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          artifactType: "prd",
          ideaPrompt:
            "Build a local-first cross-device software control plane.",
        }),
      }),
    );
    expect(genRes.status).toBe(200);
    const { draft } = (await genRes.json()) as {
      draft: { contentMd: string; modelUsed: string };
    };
    expect(draft.contentMd).toContain("Generated PRD Draft");
    expect(draft.modelUsed).toBe("mock-local-v1");

    const approveRes = await approvePlan(
      new NextRequest("http://127.0.0.1:3000/api/planner/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          docType: "prd",
          title: "Control Plane PRD",
          contentMd: draft.contentMd,
          approveImmediately: true,
          exportToWorkspace: true,
        }),
      }),
    );
    expect(approveRes.status).toBe(201);
    const { specification } = (await approveRes.json()) as {
      specification: { status: string; filePath: string | null };
    };
    expect(specification.status).toBe("approved");
    expect(specification.filePath).toBeTruthy();
    expect(fs.existsSync(specification.filePath!)).toBe(true);
  });

  it("sends and retrieves thread messages via /api/chat/threads/[threadId]/messages and returns 404 for unknown thread", async () => {
    const { project, provider } = await seedProjectAndProvider();

    const missingRes = await getThreadMessages(
      new NextRequest(
        "http://127.0.0.1:3000/api/chat/threads/thr_missing/messages",
      ),
      { params: Promise.resolve({ threadId: "thr_missing" }) },
    );
    expect(missingRes.status).toBe(404);

    const threadRes = await createChatThread(
      new NextRequest("http://127.0.0.1:3000/api/chat/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          providerId: provider.id,
          title: "SQLite Verification Thread",
          mode: "general",
        }),
      }),
    );
    expect(threadRes.status).toBe(201);
    const { thread } = (await threadRes.json()) as { thread: { id: string } };

    const sendRes = await sendThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "Confirm SQLite WAL continuity status.",
          }),
        },
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(sendRes.status).toBe(201);
    const sendData = (await sendRes.json()) as {
      userMessage: { id: string; role: string; content: string };
      assistantMessage: { id: string; role: string; content: string };
      contextSources: string[];
    };
    expect(sendData.userMessage?.id).toBeTruthy();
    expect(sendData.userMessage?.role).toBe("user");
    expect(sendData.assistantMessage?.id).toBeTruthy();
    expect(sendData.assistantMessage?.role).toBe("assistant");
    expect(sendData.assistantMessage?.content).toContain(
      "Local SQLite WAL continuity is healthy",
    );

    const getRes = await getThreadMessages(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(getRes.status).toBe(200);
    const threadData = (await getRes.json()) as {
      thread: { id: string };
      messages: Array<{ role: string; content: string }>;
    };
    expect(threadData.thread.id).toBe(thread.id);
    expect(threadData.messages.length).toBeGreaterThanOrEqual(2);
    expect(threadData.messages.some((m) => m.role === "user")).toBe(true);
    expect(
      threadData.messages.some(
        (m) =>
          m.role === "assistant" &&
          m.content.includes("Local SQLite WAL continuity is healthy"),
      ),
    ).toBe(true);

    // Send a second follow-up message so we can verify edit & regenerate prunes later turns
    const followUpRes = await sendThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "Follow-up turn to be pruned.",
          }),
        },
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(followUpRes.status).toBe(201);

    // Reject editing an assistant message with 400
    const badEditRes = await editThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages/${sendData.assistantMessage.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: "Should fail" }),
        },
      ),
      {
        params: Promise.resolve({
          threadId: thread.id,
          messageId: sendData.assistantMessage.id,
        }),
      },
    );
    expect(badEditRes.status).toBe(400);

    // Edit the first user prompt and regenerate — prunes old reply + follow-up turn
    const editRes = await editThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages/${sendData.userMessage.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "Updated first prompt for regeneration.",
          }),
        },
      ),
      {
        params: Promise.resolve({
          threadId: thread.id,
          messageId: sendData.userMessage.id,
        }),
      },
    );
    expect(editRes.status).toBe(200);
    const editData = (await editRes.json()) as {
      userMessage: { id: string; content: string };
      assistantMessage: { id: string; role: string; content: string };
      messages: Array<{ id: string; role: string; content: string }>;
      prunedCount: number;
    };
    expect(editData.userMessage.id).toBe(sendData.userMessage.id);
    expect(editData.userMessage.content).toBe(
      "Updated first prompt for regeneration.",
    );
    expect(editData.assistantMessage.role).toBe("assistant");
    expect(editData.prunedCount).toBe(3); // old reply + follow-up user + follow-up assistant
    expect(editData.messages).toHaveLength(2);

    // Archive, filter active-only, restore, rename, and delete thread
    const archiveRes = await patchChatThread(
      new NextRequest(`http://127.0.0.1:3000/api/chat/threads/${thread.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: true, title: "Archived SQLite Chat" }),
      }),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(archiveRes.status).toBe(200);
    const archivedData = (await archiveRes.json()) as {
      thread: { id: string; title: string; archivedAt: string | null };
    };
    expect(archivedData.thread.title).toBe("Archived SQLite Chat");
    expect(archivedData.thread.archivedAt).toBeTruthy();

    const activeOnlyRes = await listChatThreads(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads?projectId=${project.id}&includeArchived=0`,
      ),
    );
    expect(activeOnlyRes.status).toBe(200);
    const activeOnlyData = (await activeOnlyRes.json()) as {
      threads: Array<{ id: string }>;
    };
    expect(activeOnlyData.threads.some((t) => t.id === thread.id)).toBe(false);

    const restoreRes = await patchChatThread(
      new NextRequest(`http://127.0.0.1:3000/api/chat/threads/${thread.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: false }),
      }),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(restoreRes.status).toBe(200);
    const restoredData = (await restoreRes.json()) as {
      thread: { archivedAt: string | null };
    };
    expect(restoredData.thread.archivedAt).toBeNull();

    const deleteRes = await deleteChatThread(
      new NextRequest(`http://127.0.0.1:3000/api/chat/threads/${thread.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(deleteRes.status).toBe(200);

    const afterDeleteRes = await getThreadMessages(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(afterDeleteRes.status).toBe(404);
  });

  it("browses local directories safely and blocks UNC, drive-relative, and reserved paths via /api/system/browse-dirs", async () => {
    const childDir = path.join(workspaceDir, "nested-app");
    fs.mkdirSync(childDir, { recursive: true });

    const okRes = await browseDirs(
      new NextRequest(
        `http://127.0.0.1:3000/api/system/browse-dirs?path=${encodeURIComponent(workspaceDir)}`,
      ),
    );
    expect(okRes.status).toBe(200);
    const okData = (await okRes.json()) as {
      currentPath: string;
      directories: Array<{ name: string; path: string }>;
    };
    expect(okData.directories.some((d) => d.name === "nested-app")).toBe(true);

    for (const unsafePath of [
      "\\\\evil-server\\share",
      "C:relative-drive-path",
      "CON",
    ]) {
      const badRes = await browseDirs(
        new NextRequest(
          `http://127.0.0.1:3000/api/system/browse-dirs?path=${encodeURIComponent(unsafePath)}`,
        ),
      );
      expect(badRes.status).toBe(400);
    }
  });

  it("runs unified Grill-Me -> multi-file bundle -> conversational AI revision -> auto Obsidian Vault & Project Memory approval", async () => {
    const { project } = await seedProjectAndProvider();

    const grillRes = await grillMe(
      new NextRequest("http://127.0.0.1:3000/api/planner/grill-me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          ideaPrompt:
            "Build an offline-first CLI and web control plane with automated specs.",
          targetArtifacts: ["prd", "requirements"],
          rounds: [],
        }),
      }),
    );
    expect(grillRes.status).toBe(200);
    const { result: grillResult } = (await grillRes.json()) as {
      result: {
        isReadyForSpec: boolean;
        synthesizedBrief: string;
        settledDecisions: string[];
        questions: Array<{
          recommendedAnswer: string;
          quickOptions: string[];
        }>;
      };
    };
    expect(grillResult.isReadyForSpec).toBe(true);
    expect(grillResult.questions[0]?.recommendedAnswer).toContain("Rust");
    expect(grillResult.questions[0]?.quickOptions).toContain("Rust");

    const bundleRes = await generateBundle(
      new NextRequest("http://127.0.0.1:3000/api/planner/generate-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          artifactTypes: ["prd", "requirements"],
          ideaPrompt:
            "Build an offline-first CLI and web control plane with automated specs.",
          discoveryContext: grillResult.synthesizedBrief,
        }),
      }),
    );
    expect(bundleRes.status).toBe(200);
    const { drafts } = (await bundleRes.json()) as {
      drafts: Array<{
        artifactType: "prd" | "requirements";
        suggestedTitle: string;
        contentMd: string;
      }>;
    };
    expect(drafts).toHaveLength(2);

    const reviseRes = await reviseBundle(
      new NextRequest("http://127.0.0.1:3000/api/planner/revise-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          instruction:
            "Ubah requirements.md: tidak jadi pakai Python, ganti Rust saja.",
          drafts: drafts.map((d) => ({
            artifactType: d.artifactType,
            title: d.suggestedTitle,
            contentMd: d.contentMd,
          })),
        }),
      }),
    );
    expect(reviseRes.status).toBe(200);
    const { result: revision } = (await reviseRes.json()) as {
      result: {
        assistantReply: string;
        updates: Array<{ artifactType: string; contentMd: string }>;
      };
    };
    expect(revision.updates).toHaveLength(1);
    expect(revision.updates[0]?.artifactType).toBe("requirements");
    expect(revision.updates[0]?.contentMd).toContain("Rust");

    const updatedDrafts = drafts.map((d) => {
      const hit = revision.updates.find(
        (u) => u.artifactType === d.artifactType,
      );
      return hit
        ? {
            docType: d.artifactType,
            title: d.suggestedTitle,
            contentMd: hit.contentMd,
          }
        : {
            docType: d.artifactType,
            title: d.suggestedTitle,
            contentMd: d.contentMd,
          };
    });

    const autoVaultDir = path.join(tempDir, "auto-obsidian-vault");
    const approveRes = await approveBundle(
      new NextRequest("http://127.0.0.1:3000/api/planner/approve-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          items: updatedDrafts,
          approveImmediately: true,
          exportToWorkspace: true,
          exportToVault: true,
          autoCreateVault: true,
          vaultName: "Auto Test Vault",
          vaultRootPath: autoVaultDir,
          settledDecisions: grillResult.settledDecisions,
        }),
      }),
    );
    expect(approveRes.status).toBe(201);
    const approvedData = (await approveRes.json()) as {
      specifications: Array<{ docType: string; status: string }>;
      vaultCreated: boolean;
      vaultMapping: { vaultRootPath: string } | null;
      vaultNotes: Array<{ relativePath: string }>;
      memorySaved: { id: string; verificationStatus: string } | null;
    };

    expect(approvedData.specifications).toHaveLength(2);
    expect(approvedData.vaultCreated).toBe(true);
    expect(approvedData.vaultMapping?.vaultRootPath).toBe(
      path.resolve(autoVaultDir),
    );
    expect(approvedData.vaultNotes.length).toBeGreaterThanOrEqual(3);
    expect(approvedData.memorySaved?.verificationStatus).toBe(
      "human_confirmed",
    );

    const indexPath = path.join(autoVaultDir, "00-index.md");
    const reqPath = path.join(autoVaultDir, "specs", "02-requirements.md");
    expect(fs.existsSync(indexPath)).toBe(true);
    expect(fs.existsSync(reqPath)).toBe(true);
    const indexContent = fs.readFileSync(indexPath, "utf8");
    expect(indexContent).toContain("[[specs/01-prd|");
    expect(indexContent).toContain("[[specs/02-requirements|");
    expect(indexContent).toContain("Use Rust for the core service");
    expect(fs.readFileSync(reqPath, "utf8")).toContain("Rust");

    // Bootstrap Tasks (with DAG), ADRs (to DB + Vault), Memory, Workflow, and Draft Verification Checklist
    const bootstrapRes = await bootstrapWorkspace(
      new NextRequest("http://127.0.0.1:3000/api/planner/bootstrap-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          targets: [
            "tasks",
            "adrs",
            "memory",
            "workflow",
            "evidence_checklist",
          ],
        }),
      }),
    );
    expect(bootstrapRes.status).toBe(201);
    const { result: boot } = (await bootstrapRes.json()) as {
      result: {
        milestonesCreated: number;
        tasksCreated: number;
        dependenciesCreated: number;
        adrsCreated: number;
        vaultAdrsWritten: number;
        memoriesCreated: number;
        workflowsCreated: number;
        checkpointsCreated: number;
        checklistItemsCreated: number;
      };
    };

    expect(boot.milestonesCreated).toBe(1);
    expect(boot.tasksCreated).toBe(2);
    expect(boot.dependenciesCreated).toBe(1);
    expect(boot.adrsCreated).toBe(1);
    expect(boot.vaultAdrsWritten).toBe(1);
    expect(boot.memoriesCreated).toBe(1);
    expect(boot.workflowsCreated).toBe(1);
    expect(boot.checkpointsCreated).toBe(1);
    expect(boot.checklistItemsCreated).toBe(1);

    const services = await getServices();
    const rec = await services.tasks.recommendNextTask(project.id);
    expect(rec.task?.title).toBe("Initialize Cargo workspace and SQLite layer");
    expect(rec.blockedCount).toBe(1);
    const evidenceList = await services.agents.listEvidence(project.id);
    expect(evidenceList).toHaveLength(1);
    expect(evidenceList[0]?.status).toBe("skipped");
    expect(evidenceList[0]?.recordedBy).toBe("ai-planner");
    expect(evidenceList[0]?.summary).toContain("[Checklist]");

    // Running bootstrap a second time should be idempotent (zero duplicates)
    const repeatRes = await bootstrapWorkspace(
      new NextRequest("http://127.0.0.1:3000/api/planner/bootstrap-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          targets: [
            "tasks",
            "adrs",
            "memory",
            "workflow",
            "evidence_checklist",
          ],
        }),
      }),
    );
    expect(repeatRes.status).toBe(201);
    const { result: repeatBoot } = (await repeatRes.json()) as {
      result: {
        milestonesCreated: number;
        tasksCreated: number;
        adrsCreated: number;
        memoriesCreated: number;
        workflowsCreated: number;
        checkpointsCreated: number;
        checklistItemsCreated: number;
      };
    };
    expect(repeatBoot.milestonesCreated).toBe(0);
    expect(repeatBoot.tasksCreated).toBe(0);
    expect(repeatBoot.adrsCreated).toBe(0);
    expect(repeatBoot.memoriesCreated).toBe(0);
    expect(repeatBoot.workflowsCreated).toBe(0);
    expect(repeatBoot.checkpointsCreated).toBe(0);
    expect(repeatBoot.checklistItemsCreated).toBe(0);

    // Regression: if a previously configured vault directory is missing on disk, approve-bundle recreates it safely
    fs.rmSync(autoVaultDir, { recursive: true, force: true });
    expect(fs.existsSync(autoVaultDir)).toBe(false);
    const uiUxApproveRes = await approveBundle(
      new NextRequest("http://127.0.0.1:3000/api/planner/approve-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          items: [
            {
              docType: "ui_ux",
              title: "Control Plane UI/UX Spec",
              contentMd: "# UI/UX Specification\n\nClean light/dark tokens.",
            },
          ],
          approveImmediately: true,
          exportToWorkspace: true,
          exportToVault: true,
          autoCreateVault: false,
        }),
      }),
    );
    expect(uiUxApproveRes.status).toBe(201);
    expect(fs.existsSync(path.join(autoVaultDir, "specs", "06-ui-ux.md"))).toBe(
      true,
    );
  });

  it("aborts /api/planner/grill-me and /api/planner/bootstrap-workspace cleanly with HTTP 499 and zero DB writes", async () => {
    const { project } = await seedProjectAndProvider();
    const services = await getServices();

    // Seed one approved spec so bootstrap-workspace would normally run the LLM and write tasks
    const spec = await services.specs.createSpecification(project.id, {
      docType: "prd",
      title: "Cancel Guard PRD",
      contentMd: "# Cancel Guard PRD\n\nVerify abort prevents stray DB writes.",
      status: "draft",
    });
    await services.specs.approveSpecification(project.id, spec.id, {
      exportToWorkspace: false,
    });

    const grillAbort = new AbortController();
    grillAbort.abort();
    const abortedGrillRes = await grillMe(
      new NextRequest("http://127.0.0.1:3000/api/planner/grill-me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: grillAbort.signal,
        body: JSON.stringify({
          projectId: project.id,
          ideaPrompt: "Build a test app that gets cancelled immediately",
          targetArtifacts: ["prd"],
          history: [],
        }),
      }),
    );
    expect(abortedGrillRes.status).toBe(499);
    const grillErr = (await abortedGrillRes.json()) as { code: string };
    expect(grillErr.code).toBe("REQUEST_ABORTED");

    const bootAbort = new AbortController();
    bootAbort.abort();
    const abortedBootRes = await bootstrapWorkspace(
      new NextRequest("http://127.0.0.1:3000/api/planner/bootstrap-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: bootAbort.signal,
        body: JSON.stringify({
          projectId: project.id,
          targets: ["tasks", "adrs", "memory"],
        }),
      }),
    );
    expect(abortedBootRes.status).toBe(499);
    const bootErr = (await abortedBootRes.json()) as { code: string };
    expect(bootErr.code).toBe("REQUEST_ABORTED");

    const tasksAfterAbort = await services.tasks.listTasks(project.id);
    const milestonesAfterAbort = await services.tasks.listMilestones(
      project.id,
    );
    expect(tasksAfterAbort).toHaveLength(0);
    expect(milestonesAfterAbort).toHaveLength(0);
  });

  it("normalizes snake_case, alias keys, and object options in Grill-Me questions without falling back to generic MVP text", () => {
    const normalized = normalizeGrillMeQuestions(
      [
        {
          id: "q1",
          category: "Architecture",
          question: "Target versi Android (minSdk/targetSdk) apa yang dipakai?",
          why_it_matters:
            "Menentukan API AlarmManager dan izin exact alarm Android.",
          recommended_answer: "minSdk 26 (Android 8) / targetSdk 35",
          quick_options: [
            "minSdk 24 / targetSdk 35",
            "minSdk 29 / targetSdk 35",
          ],
        },
        {
          question: "Bagaimana perilaku saat jawaban salah?",
          rationale: "Menjaga keseimbangan frustrasi vs efektivitas bangun.",
          options: [
            { label: "Acak soal baru otomatis", recommended: true },
            { label: "Tetap soal sama sampai benar" },
            { label: "Tampilkan petunjuk setelah 3x salah" },
          ],
        },
        {
          question: "Bagaimana format audio alarm?",
          choices: [
            "Ringtone default perangkat",
            "Pilih MP3 kustom dari lokal",
          ],
        },
      ],
      2,
      { indonesian: true },
    );

    expect(normalized).toHaveLength(3);
    expect(normalized[0]?.whyItMatters).toContain("AlarmManager");
    expect(normalized[0]?.recommendedAnswer).toBe(
      "minSdk 26 (Android 8) / targetSdk 35",
    );
    expect(normalized[0]?.quickOptions).toEqual([
      "minSdk 24 / targetSdk 35",
      "minSdk 29 / targetSdk 35",
    ]);

    expect(normalized[1]?.whyItMatters).toContain("keseimbangan");
    expect(normalized[1]?.recommendedAnswer).toBe("Acak soal baru otomatis");
    expect(normalized[1]?.quickOptions).toEqual([
      "Tetap soal sama sampai benar",
      "Tampilkan petunjuk setelah 3x salah",
    ]);

    expect(normalized[2]?.recommendedAnswer).toBe("Ringtone default perangkat");
    expect(normalized[2]?.quickOptions).toEqual([
      "Pilih MP3 kustom dari lokal",
    ]);
  });

  it("blocks mutations on archived chat threads (409) and leaves zero orphaned user messages on AI provider failure", async () => {
    const { project, provider } = await seedProjectAndProvider();

    const threadRes = await createChatThread(
      new NextRequest("http://127.0.0.1:3000/api/chat/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          providerId: provider.id,
          title: "Integrity Guard Thread",
          mode: "brainstorm",
        }),
      }),
    );
    expect(threadRes.status).toBe(201);
    const { thread } = (await threadRes.json()) as { thread: { id: string } };

    // 1. Provider error must NOT leave an orphaned user message in SQLite
    const failSendRes = await sendThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "Trigger failure __FORCE_PROVIDER_ERROR__",
          }),
        },
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(failSendRes.status).toBe(502);

    const afterFailRes = await getThreadMessages(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(afterFailRes.status).toBe(200);
    const afterFailData = (await afterFailRes.json()) as {
      messages: Array<{ id: string; role: string }>;
    };
    expect(afterFailData.messages).toHaveLength(0);

    // 2. Normal send succeeds with deterministic user -> assistant ordering
    const okSendRes = await sendThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: "Check deterministic ordering." }),
        },
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(okSendRes.status).toBe(201);
    const okSendData = (await okSendRes.json()) as {
      userMessage: { id: string; role: string };
      assistantMessage: { id: string; role: string };
    };

    const orderedRes = await getThreadMessages(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    const orderedData = (await orderedRes.json()) as {
      messages: Array<{ id: string; role: string }>;
    };
    expect(orderedData.messages.map((m) => m.role)).toEqual([
      "user",
      "assistant",
    ]);

    // 3. Archive thread -> server rejects both POST and PATCH message mutations with 409 CONFLICT
    const archiveRes = await patchChatThread(
      new NextRequest(`http://127.0.0.1:3000/api/chat/threads/${thread.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: true }),
      }),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(archiveRes.status).toBe(200);

    const archivedSendRes = await sendThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "Should not mutate archived thread",
          }),
        },
      ),
      { params: Promise.resolve({ threadId: thread.id }) },
    );
    expect(archivedSendRes.status).toBe(409);

    const archivedEditRes = await editThreadMessage(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads/${thread.id}/messages/${okSendData.userMessage.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: "Should not edit archived thread" }),
        },
      ),
      {
        params: Promise.resolve({
          threadId: thread.id,
          messageId: okSendData.userMessage.id,
        }),
      },
    );
    expect(archivedEditRes.status).toBe(409);
  });

  it("blocks rename and delete on OS protected subtrees and home directory via /api/system/browse-dirs", async () => {
    const protectedTargets =
      process.platform === "win32"
        ? [os.homedir(), "C:\\Windows", "C:\\Windows\\System32"]
        : [os.homedir(), "/etc", "/usr/bin"];

    for (const targetPath of protectedTargets) {
      const patchRes = await renameDir(
        new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetPath, newName: "renamed-dir" }),
        }),
      );
      expect(patchRes.status).toBe(403);

      const deleteRes = await deleteDir(
        new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetPath,
            confirm: true,
            allowNonEmpty: true,
          }),
        }),
      );
      expect(deleteRes.status).toBe(403);
    }
  });
});

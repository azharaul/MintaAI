import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as createProject } from "@/app/api/projects/route";
import {
  GET as listMemories,
  POST as createMemory,
} from "@/app/api/memory/route";
import {
  DELETE as deleteMemory,
  PATCH as updateMemory,
} from "@/app/api/memory/[id]/route";
import {
  GET as listSessions,
  POST as createSession,
} from "@/app/api/agents/sessions/route";
import { PATCH as updateSession } from "@/app/api/agents/sessions/[id]/route";
import {
  GET as listMilestones,
  POST as createMilestone,
} from "@/app/api/projects/[id]/milestones/route";
import { GET as getProjectContext } from "@/app/api/projects/[id]/context/route";
import { GET as getZedHandover } from "@/app/api/projects/[id]/zed/handover/route";
import { GET as getIntegrationsStatus } from "@/app/api/integrations/status/route";
import {
  GET as listSettings,
  PUT as upsertSetting,
} from "@/app/api/settings/route";
import { POST as createBackup } from "@/app/api/backups/route";
import { POST as verifyBackup } from "@/app/api/backups/verify/route";
import { GET as exportSnapshot } from "@/app/api/backups/export/route";
import { resetServices } from "@/lib/server/services";

describe("Extended Next.js API Route Handlers (memory, sessions, milestones, context, handover, integrations, settings, backups)", () => {
  let tempDir: string;
  let prevDbPath: string | undefined;
  let prevBackupDir: string | undefined;
  let prevMintaaiUrl: string | undefined;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-web-ext-"));
    prevDbPath = process.env.MINTAAI_DB_PATH;
    prevBackupDir = process.env.MINTAAI_BACKUP_DIR;
    prevMintaaiUrl = process.env.MINTAAI_URL;
    process.env.MINTAAI_DB_PATH = path.join(tempDir, "ext.db");
    process.env.MINTAAI_BACKUP_DIR = path.join(tempDir, "backups");
    await resetServices();
  });

  afterEach(async () => {
    await resetServices();
    if (prevDbPath === undefined) delete process.env.MINTAAI_DB_PATH;
    else process.env.MINTAAI_DB_PATH = prevDbPath;
    if (prevBackupDir === undefined) delete process.env.MINTAAI_BACKUP_DIR;
    else process.env.MINTAAI_BACKUP_DIR = prevBackupDir;
    if (prevMintaaiUrl === undefined) delete process.env.MINTAAI_URL;
    else process.env.MINTAAI_URL = prevMintaaiUrl;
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

  it("handles /api/memory CRUD, category filtering, invalid category 400, and /api/memory/[id] PATCH/DELETE", async () => {
    const projRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Memory Route Project" }),
      }),
    );
    const { project } = (await projRes.json()) as { project: { id: string } };

    const createRes = await createMemory(
      new Request("http://127.0.0.1:3000/api/memory", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          category: "architecture_decision",
          title: "Use SQLite WAL mode",
          content:
            "Enable WAL journaling and foreign keys on every connection.",
          provenance: "test:api-routes-extended",
          verificationStatus: "verified",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const { memory } = (await createRes.json()) as {
      memory: { id: string; title: string; category: string };
    };
    expect(memory.category).toBe("architecture_decision");

    const badCategoryRes = await listMemories(
      new Request("http://127.0.0.1:3000/api/memory?category=not_a_category"),
    );
    expect(badCategoryRes.status).toBe(400);

    const listRes = await listMemories(
      new Request(
        `http://127.0.0.1:3000/api/memory?projectId=${project.id}&category=architecture_decision`,
      ),
    );
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as {
      memories: Array<{ id: string }>;
    };
    expect(listed.memories.map((m) => m.id)).toContain(memory.id);

    const patchRes = await updateMemory(
      new Request(`http://127.0.0.1:3000/api/memory/${memory.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Use SQLite WAL mode (verified)",
          verificationStatus: "verified",
        }),
      }),
      { params: Promise.resolve({ id: memory.id }) },
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      memory: { title: string };
    };
    expect(patched.memory.title).toBe("Use SQLite WAL mode (verified)");

    const delRes = await deleteMemory(
      new Request(`http://127.0.0.1:3000/api/memory/${memory.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: memory.id }) },
    );
    expect(delRes.status).toBe(200);
    const afterDelRes = await listMemories(
      new Request(`http://127.0.0.1:3000/api/memory?projectId=${project.id}`),
    );
    expect(
      ((await afterDelRes.json()) as { memories: unknown[] }).memories,
    ).toHaveLength(0);
  });

  it("handles /api/agents/sessions lifecycle (POST, GET filter, PATCH status)", async () => {
    const projRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Agent Sessions Project" }),
      }),
    );
    const { project } = (await projRes.json()) as { project: { id: string } };

    const createRes = await createSession(
      new Request("http://127.0.0.1:3000/api/agents/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          agentName: "zed-qa-runner",
          role: "qa-security-engineer",
          clientType: "zed",
          summary: "Running extended API route verification",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const { session } = (await createRes.json()) as {
      session: { id: string; agentName: string; status: string };
    };
    expect(session.agentName).toBe("zed-qa-runner");

    const patchRes = await updateSession(
      new Request(`http://127.0.0.1:3000/api/agents/sessions/${session.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          summary: "Extended verification completed cleanly",
        }),
      }),
      { params: Promise.resolve({ id: session.id }) },
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      session: { status: string };
    };
    expect(patched.session.status).toBe("completed");

    const listRes = await listSessions(
      new Request(
        `http://127.0.0.1:3000/api/agents/sessions?projectId=${project.id}&status=completed`,
      ),
    );
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as {
      sessions: Array<{ id: string }>;
    };
    expect(listed.sessions.map((s) => s.id)).toContain(session.id);
  });

  it("handles milestones, project context packet, and Zed handover packet routes", async () => {
    const projRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Handover & Context Project" }),
      }),
    );
    const { project } = (await projRes.json()) as { project: { id: string } };

    const msCreateRes = await createMilestone(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/milestones`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Phase 8 Verification Milestone",
            status: "active",
            sortOrder: 1,
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(msCreateRes.status).toBe(201);

    const msListRes = await listMilestones(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/milestones`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(msListRes.status).toBe(200);
    const msList = (await msListRes.json()) as {
      milestones: Array<{ title: string }>;
    };
    expect(msList.milestones[0]?.title).toBe("Phase 8 Verification Milestone");

    const ctxRes = await getProjectContext(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/context`),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(ctxRes.status).toBe(200);
    const ctxJson = (await ctxRes.json()) as {
      context: {
        project: { id: string; name: string };
        inProgressTasks: unknown[];
        verifiedMemories: unknown[];
        enabledSkills: unknown[];
        generatedAt: string;
      };
    };
    expect(ctxJson.context.project.name).toBe("Handover & Context Project");
    expect(Array.isArray(ctxJson.context.inProgressTasks)).toBe(true);
    expect(Array.isArray(ctxJson.context.verifiedMemories)).toBe(true);
    expect(Array.isArray(ctxJson.context.enabledSkills)).toBe(true);
    expect(ctxJson.context.generatedAt).toBeTruthy();

    const handoverRes = await getZedHandover(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/zed/handover`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(handoverRes.status).toBe(200);
    const handoverJson = (await handoverRes.json()) as {
      handover: {
        projectId: string;
        projectName: string;
        markdown: string;
        zedMcpConfigJson: string;
      };
    };
    expect(handoverJson.handover.projectId).toBe(project.id);
    expect(handoverJson.handover.projectName).toBe(
      "Handover & Context Project",
    );
    expect(handoverJson.handover.markdown).toContain(
      "Handover & Context Project",
    );
    expect(handoverJson.handover.zedMcpConfigJson).toContain("/api/mcp");
  });

  it("handles /api/integrations/status (with MINTAAI_URL), /api/settings, /api/backups/verify, and /api/backups/export", async () => {
    process.env.MINTAAI_URL = "http://127.0.0.1:4321";

    const intRes = await getIntegrationsStatus();
    expect(intRes.status).toBe(200);
    const intJson = (await intRes.json()) as {
      overview: {
        items: Array<{
          id: string;
          status: string;
          summary: string;
          endpointOrPath: string | null;
        }>;
      };
    };
    const mcpItem = intJson.overview.items.find((i) => i.id === "zed-mcp");
    expect(mcpItem?.status).toBe("healthy");
    expect(mcpItem?.summary).toContain("24 MintaAI tools");
    expect(mcpItem?.endpointOrPath).toBe("http://127.0.0.1:4321/api/mcp");

    const putSettingRes = await upsertSetting(
      new NextRequest("http://127.0.0.1:3000/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          key: "ui.density",
          value: "compact",
          scope: "ui",
        }),
      }),
    );
    expect(putSettingRes.status).toBe(200);

    const listSettingsRes = await listSettings(
      new NextRequest("http://127.0.0.1:3000/api/settings?scope=ui"),
    );
    expect(listSettingsRes.status).toBe(200);
    const settingsJson = (await listSettingsRes.json()) as {
      settings: Array<{ key: string; value: unknown; valueJson: string }>;
    };
    expect(
      settingsJson.settings.some(
        (s) =>
          s.key === "ui.density" &&
          s.value === "compact" &&
          s.valueJson === '"compact"',
      ),
    ).toBe(true);

    // Create backup, verify valid backup, reject traversal filename, and export redacted JSON snapshot
    const backupCreateRes = await createBackup();
    expect(backupCreateRes.status).toBe(201);
    const { backup } = (await backupCreateRes.json()) as {
      backup: { filename: string };
    };

    const verifyOkRes = await verifyBackup(
      new Request("http://127.0.0.1:3000/api/backups/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename: backup.filename }),
      }),
    );
    expect(verifyOkRes.status).toBe(200);
    const verifyOk = (await verifyOkRes.json()) as {
      verification: { ok: boolean; integrityResult: string };
    };
    expect(verifyOk.verification.ok).toBe(true);
    expect(verifyOk.verification.integrityResult).toBe("ok");

    const verifyTraversalRes = await verifyBackup(
      new Request("http://127.0.0.1:3000/api/backups/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename: "../escape.db" }),
      }),
    );
    expect(verifyTraversalRes.status).toBe(400);

    const exportRes = await exportSnapshot();
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers.get("content-disposition")).toContain(
      "mintaai-snapshot.json",
    );
    const snapshot = JSON.parse(await exportRes.text()) as {
      exportedAt: string;
      schemaVersion: string;
      counts: { settings: number; projects: number };
      providers: unknown[];
      settings: unknown[];
    };
    expect(snapshot.exportedAt).toBeTruthy();
    expect(snapshot.schemaVersion).toBe("1.0.0");
    expect(snapshot.counts.settings).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(snapshot.providers)).toBe(true);
  });
});

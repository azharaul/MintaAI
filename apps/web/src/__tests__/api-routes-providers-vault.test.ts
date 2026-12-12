import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as createProject } from "@/app/api/projects/route";
import {
  GET as listProviders,
  POST as createProvider,
} from "@/app/api/providers/route";
import {
  DELETE as deleteProvider,
  PATCH as updateProvider,
} from "@/app/api/providers/[id]/route";
import {
  GET as listChatThreads,
  POST as createChatThread,
} from "@/app/api/chat/threads/route";
import {
  GET as listWorkflows,
  POST as createWorkflow,
} from "@/app/api/projects/[id]/workflows/route";
import { PATCH as updateWorkflow } from "@/app/api/workflows/[runId]/route";
import { POST as inspectGit } from "@/app/api/git/inspect/route";
import {
  GET as getVault,
  PUT as configureVault,
} from "@/app/api/projects/[id]/vault/route";
import { POST as syncVault } from "@/app/api/projects/[id]/vault/sync/route";
import {
  GET as listNotes,
  POST as createNote,
} from "@/app/api/knowledge/notes/route";
import { GET as searchKnowledge } from "@/app/api/knowledge/search/route";
import { GET as listSkills, POST as createSkill } from "@/app/api/skills/route";
import { POST as exportSkill } from "@/app/api/skills/[id]/export/route";
import { DELETE as deleteSkill } from "@/app/api/skills/[id]/route";
import {
  DELETE as deleteDir,
  GET as browseDirs,
  PATCH as renameDir,
  POST as createDir,
} from "@/app/api/system/browse-dirs/route";
import { POST as pickFolder } from "@/app/api/system/pick-folder/route";
import { resetServices } from "@/lib/server/services";

describe("API Route Handlers (providers, chat threads, workflows, git inspect, vault/knowledge, skills export)", () => {
  let tempDir: string;
  let workspaceDir: string;
  let vaultDir: string;
  let prevDbPath: string | undefined;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-web-pv-"));
    workspaceDir = path.join(tempDir, "workspace");
    vaultDir = path.join(tempDir, "vault");
    fs.mkdirSync(workspaceDir, { recursive: true });
    fs.mkdirSync(vaultDir, { recursive: true });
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

  async function seedProject(name = "Wave11 Test Project") {
    const res = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: "Isolated project for route integration tests",
          localWorkspacePath: workspaceDir,
        }),
      }),
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { project: { id: string } };
    return body.project;
  }

  it("manages AI providers with strict API key redaction (never leaking raw secrets)", async () => {
    const rawSecret = "sk-mintaai-super-secret-token-9876543210";

    const createRes = await createProvider(
      new NextRequest("http://127.0.0.1:3000/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Local Ollama Gateway",
          kind: "openai_compatible",
          baseUrl: "http://127.0.0.1:11434/v1",
          apiKey: rawSecret,
          defaultModel: "qwen2.5-coder:14b",
          isDefault: true,
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const createdText = await createRes.text();
    expect(createdText).not.toContain(rawSecret);
    const created = JSON.parse(createdText) as {
      provider: {
        id: string;
        hasApiKey: boolean;
        apiKeyMasked: string | null;
        defaultModel: string;
      };
    };
    expect(created.provider.hasApiKey).toBe(true);
    expect(created.provider.apiKeyMasked).toContain("••••");

    const listRes = await listProviders();
    expect(listRes.status).toBe(200);
    const listText = await listRes.text();
    expect(listText).not.toContain(rawSecret);
    const listed = JSON.parse(listText) as {
      providers: Array<{ id: string; hasApiKey: boolean }>;
    };
    expect(listed.providers.some((p) => p.id === created.provider.id)).toBe(
      true,
    );

    const patchRes = await updateProvider(
      new NextRequest(
        `http://127.0.0.1:3000/api/providers/${created.provider.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ defaultModel: "llama3.3:70b" }),
        },
      ),
      { params: Promise.resolve({ id: created.provider.id }) },
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      provider: { defaultModel: string };
    };
    expect(patched.provider.defaultModel).toBe("llama3.3:70b");

    const delRes = await deleteProvider(
      new NextRequest(
        `http://127.0.0.1:3000/api/providers/${created.provider.id}`,
        { method: "DELETE" },
      ),
      { params: Promise.resolve({ id: created.provider.id }) },
    );
    expect(delRes.status).toBe(200);
    const deleted = (await delRes.json()) as { deleted: boolean };
    expect(deleted.deleted).toBe(true);
  });

  it("creates and lists chat threads, updates workflow runs, and inspects git directories", async () => {
    const project = await seedProject("Threads & Workflows Project");

    const threadCreateRes = await createChatThread(
      new NextRequest("http://127.0.0.1:3000/api/chat/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          title: "Architecture Q&A",
          mode: "architecture",
        }),
      }),
    );
    expect(threadCreateRes.status).toBe(201);
    const createdThread = (await threadCreateRes.json()) as {
      thread: { id: string; title: string; mode: string };
    };
    expect(createdThread.thread.mode).toBe("architecture");

    const threadListRes = await listChatThreads(
      new NextRequest(
        `http://127.0.0.1:3000/api/chat/threads?projectId=${project.id}`,
      ),
    );
    expect(threadListRes.status).toBe(200);
    const threadsBody = (await threadListRes.json()) as {
      threads: Array<{ id: string }>;
    };
    expect(
      threadsBody.threads.some((t) => t.id === createdThread.thread.id),
    ).toBe(true);

    const wfCreateRes = await createWorkflow(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/workflows`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "Wave 11 Verification",
            phase: "phase-8",
            currentStep: "Execute API integration suite",
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(wfCreateRes.status).toBe(201);
    const createdRun = (await wfCreateRes.json()) as {
      run: { id: string; status: string };
    };

    const wfPatchRes = await updateWorkflow(
      new NextRequest(
        `http://127.0.0.1:3000/api/workflows/${createdRun.run.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "completed",
            resumeNotes: "All route integration tests passed.",
          }),
        },
      ),
      { params: Promise.resolve({ runId: createdRun.run.id }) },
    );
    expect(wfPatchRes.status).toBe(200);
    const updatedRun = (await wfPatchRes.json()) as {
      run: { status: string; resumeNotes: string | null };
    };
    expect(updatedRun.run.status).toBe("completed");
    expect(updatedRun.run.resumeNotes).toContain("passed");

    const wfListRes = await listWorkflows(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/workflows`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(wfListRes.status).toBe(200);
    const runsBody = (await wfListRes.json()) as {
      runs: Array<{ id: string }>;
    };
    expect(runsBody.runs.some((r) => r.id === createdRun.run.id)).toBe(true);

    const gitRes = await inspectGit(
      new NextRequest("http://127.0.0.1:3000/api/git/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ localPath: workspaceDir }),
      }),
    );
    expect(gitRes.status).toBe(200);
    const gitBody = (await gitRes.json()) as {
      gitInfo: { isGitRepo: boolean };
    };
    expect(gitBody.gitInfo.isGitRepo).toBe(false);
  });

  it("configures vault mapping, writes/syncs notes, and safely handles hostile FTS5 queries", async () => {
    const project = await seedProject("Vault & Knowledge Project");

    const missingProjectRes = await listNotes(
      new NextRequest("http://127.0.0.1:3000/api/knowledge/notes"),
    );
    expect(missingProjectRes.status).toBe(400);

    const vaultPutRes = await configureVault(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/vault`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vaultName: "Local Test Vault",
            vaultRootPath: vaultDir,
            projectSubfolder: "mintaai-notes",
            autoIndex: true,
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(vaultPutRes.status).toBe(200);

    const vaultGetRes = await getVault(
      new NextRequest(`http://127.0.0.1:3000/api/projects/${project.id}/vault`),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(vaultGetRes.status).toBe(200);
    const vaultBody = (await vaultGetRes.json()) as {
      mapping: { vaultName: string; projectSubfolder: string };
    };
    expect(vaultBody.mapping.vaultName).toBe("Local Test Vault");

    const createNoteRes = await createNote(
      new NextRequest("http://127.0.0.1:3000/api/knowledge/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          relativePath: "architecture/sqlite-wal.md",
          title: "SQLite WAL Continuity",
          contentMd:
            "# SQLite WAL Continuity\n\nMintaAI uses verified WAL backups and FTS5 indexing.",
          tags: ["architecture", "sqlite"],
        }),
      }),
    );
    expect(createNoteRes.status).toBe(201);

    const syncRes = await syncVault(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/vault/sync`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(syncRes.status).toBe(200);

    const notesRes = await listNotes(
      new NextRequest(
        `http://127.0.0.1:3000/api/knowledge/notes?projectId=${project.id}`,
      ),
    );
    expect(notesRes.status).toBe(200);
    const notesBody = (await notesRes.json()) as {
      notes: Array<{ title: string }>;
    };
    expect(
      notesBody.notes.some((n) => n.title === "SQLite WAL Continuity"),
    ).toBe(true);

    const normalSearchRes = await searchKnowledge(
      new NextRequest(
        `http://127.0.0.1:3000/api/knowledge/search?projectId=${project.id}&q=Continuity`,
      ),
    );
    expect(normalSearchRes.status).toBe(200);
    const normalSearchBody = (await normalSearchRes.json()) as {
      results: Array<{ title: string }>;
    };
    expect(normalSearchBody.results.length).toBeGreaterThanOrEqual(1);

    const hostileSearchRes = await searchKnowledge(
      new NextRequest(
        `http://127.0.0.1:3000/api/knowledge/search?projectId=${project.id}&q=${encodeURIComponent(
          'Continuity OR NOT )(* "unclosed',
        )}`,
      ),
    );
    expect(hostileSearchRes.status).toBe(200);
  });

  it("creates skills, exports SKILL.md safely into project workspace, rejects missing projectId, and deletes skills", async () => {
    const project = await seedProject("Skill Export Project");

    const createRes = await createSkill(
      new NextRequest("http://127.0.0.1:3000/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          slug: "wave11-smoke-skill",
          name: "Wave 11 Smoke Skill",
          description: "Verifies safe SKILL.md export into .agents/skills",
          instructionsMd:
            "# Wave 11 Smoke Skill\n\nAlways verify with Vitest before completion.",
          tags: ["verification"],
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      skill: { id: string; slug: string };
    };

    const listRes = await listSkills(
      new NextRequest(
        `http://127.0.0.1:3000/api/skills?projectId=${project.id}`,
      ),
    );
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as {
      skills: Array<{ id: string }>;
    };
    expect(listed.skills.some((s) => s.id === created.skill.id)).toBe(true);

    const badExportRes = await exportSkill(
      new NextRequest(
        `http://127.0.0.1:3000/api/skills/${created.skill.id}/export`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      ),
      { params: Promise.resolve({ id: created.skill.id }) },
    );
    expect(badExportRes.status).toBe(400);

    const exportRes = await exportSkill(
      new NextRequest(
        `http://127.0.0.1:3000/api/skills/${created.skill.id}/export`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId: project.id }),
        },
      ),
      { params: Promise.resolve({ id: created.skill.id }) },
    );
    expect(exportRes.status).toBe(200);
    const exported = (await exportRes.json()) as { exportedPath: string };
    expect(exported.exportedPath).toContain(
      path.join(".agents", "skills", "wave11-smoke-skill", "SKILL.md"),
    );
    expect(fs.existsSync(exported.exportedPath)).toBe(true);
    expect(fs.readFileSync(exported.exportedPath, "utf8")).toContain(
      "Always verify with Vitest before completion.",
    );

    const delRes = await deleteSkill(
      new NextRequest(`http://127.0.0.1:3000/api/skills/${created.skill.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: created.skill.id }) },
    );
    expect(delRes.status).toBe(200);
    const deleted = (await delRes.json()) as { deleted: boolean };
    expect(deleted.deleted).toBe(true);
  });

  it("blocks SSRF metadata provider URLs, mixed-slash UNC/ADS browse-dirs paths, and non-object pick-folder JSON", async () => {
    const ssrfRes = await createProvider(
      new NextRequest("http://127.0.0.1:3000/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "SSRF Test",
          kind: "openai_compatible",
          baseUrl: "http://metadata.google.internal./v1",
          defaultModel: "mock",
        }),
      }),
    );
    expect(ssrfRes.status).toBe(400);

    for (const badPath of [
      "/\\attacker.local\\share",
      "\\/attacker.local/share",
      "C:\\Temp\\file.txt:ads",
    ]) {
      const browseRes = await browseDirs(
        new NextRequest(
          `http://127.0.0.1:3000/api/system/browse-dirs?path=${encodeURIComponent(badPath)}`,
        ),
      );
      expect(browseRes.status).toBe(400);
    }

    for (const badJson of ["null", "[]", '"string"']) {
      const pickRes = await pickFolder(
        new NextRequest("http://127.0.0.1:3000/api/system/pick-folder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: badJson,
        }),
      );
      expect(pickRes.status).toBe(400);
      const body = (await pickRes.json()) as { code: string };
      expect(body.code).toBe("INVALID_JSON");
    }
  });

  it("supports creating, renaming, and safely deleting directories via /api/system/browse-dirs", async () => {
    // 1. Create folder
    const createRes = await createDir(
      new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentPath: workspaceDir,
          folderName: "New Project Folder",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const createdBody = (await createRes.json()) as {
      createdPath: string;
      folderName: string;
    };
    expect(fs.existsSync(createdBody.createdPath)).toBe(true);

    // Duplicate returns 409
    const dupRes = await createDir(
      new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentPath: workspaceDir,
          folderName: "New Project Folder",
        }),
      }),
    );
    expect(dupRes.status).toBe(409);

    // Traversal / invalid names rejected with 400
    for (const badName of ["../escape", "a/b", "CON", "bad:name", "."]) {
      const badCreate = await createDir(
        new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            parentPath: workspaceDir,
            folderName: badName,
          }),
        }),
      );
      expect(badCreate.status).toBe(400);
    }

    // 2. Rename folder
    const renameRes = await renameDir(
      new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPath: createdBody.createdPath,
          newName: "Renamed Project",
        }),
      }),
    );
    expect(renameRes.status).toBe(200);
    const renamedBody = (await renameRes.json()) as { renamedPath: string };
    expect(fs.existsSync(createdBody.createdPath)).toBe(false);
    expect(fs.existsSync(renamedBody.renamedPath)).toBe(true);

    // Protected path rename/delete blocked with 403
    const protectedRes = await deleteDir(
      new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPath: os.homedir(),
          confirm: true,
        }),
      }),
    );
    expect(protectedRes.status).toBe(403);

    // 3. Delete requires confirm:true (400)
    const unconfirmedDel = await deleteDir(
      new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPath: renamedBody.renamedPath,
        }),
      }),
    );
    expect(unconfirmedDel.status).toBe(400);

    // 4. Non-empty folder requires explicit allowNonEmpty:true (409 -> 200)
    fs.writeFileSync(
      path.join(renamedBody.renamedPath, "hello.txt"),
      "hello",
      "utf8",
    );
    const nonEmptyBlocked = await deleteDir(
      new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPath: renamedBody.renamedPath,
          confirm: true,
        }),
      }),
    );
    expect(nonEmptyBlocked.status).toBe(409);
    const nonEmptyBody = (await nonEmptyBlocked.json()) as {
      code: string;
      itemCount: number;
    };
    expect(nonEmptyBody.code).toBe("DIRECTORY_NOT_EMPTY");
    expect(nonEmptyBody.itemCount).toBe(1);

    const nonEmptyConfirmed = await deleteDir(
      new NextRequest("http://127.0.0.1:3000/api/system/browse-dirs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPath: renamedBody.renamedPath,
          confirm: true,
          allowNonEmpty: true,
        }),
      }),
    );
    expect(nonEmptyConfirmed.status).toBe(200);
    expect(fs.existsSync(renamedBody.renamedPath)).toBe(false);
  });
});

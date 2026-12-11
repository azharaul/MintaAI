import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  GET as listProjects,
  POST as createProject,
} from "@/app/api/projects/route";
import {
  GET as listRepositories,
  POST as associateRepository,
} from "@/app/api/projects/[id]/repositories/route";
import {
  DELETE as removeRepository,
  PATCH as setPrimaryRepository,
} from "@/app/api/projects/[id]/repositories/[repoId]/route";
import { POST as createTask } from "@/app/api/projects/[id]/tasks/route";
import {
  DELETE as deleteTask,
  GET as getTask,
  PATCH as updateTask,
} from "@/app/api/tasks/[taskId]/route";
import { POST as createSpec } from "@/app/api/projects/[id]/specifications/route";
import { POST as createMemory } from "@/app/api/memory/route";
import { POST as createBackup } from "@/app/api/backups/route";
import { POST as restoreBackup } from "@/app/api/backups/restore/route";
import { GET as listActivity } from "@/app/api/activity/route";
import { GET as globalSearch } from "@/app/api/search/route";
import { resetServices } from "@/lib/server/services";

describe("API Route Handlers (repositories, task item CRUD, WAL backup restore, global search)", () => {
  let tempDir: string;
  let repoDirA: string;
  let repoDirB: string;
  let prevDbPath: string | undefined;
  let prevBackupDir: string | undefined;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-web-rrs-"));
    repoDirA = path.join(tempDir, "repo-alpha");
    repoDirB = path.join(tempDir, "repo-beta");
    fs.mkdirSync(repoDirA, { recursive: true });
    fs.mkdirSync(repoDirB, { recursive: true });
    prevDbPath = process.env.MINTAAI_DB_PATH;
    prevBackupDir = process.env.MINTAAI_BACKUP_DIR;
    process.env.MINTAAI_DB_PATH = path.join(tempDir, "test.db");
    process.env.MINTAAI_BACKUP_DIR = path.join(tempDir, "backups");
    await resetServices();
  });

  afterEach(async () => {
    await resetServices();
    if (prevDbPath === undefined) {
      delete process.env.MINTAAI_DB_PATH;
    } else {
      process.env.MINTAAI_DB_PATH = prevDbPath;
    }
    if (prevBackupDir === undefined) {
      delete process.env.MINTAAI_BACKUP_DIR;
    } else {
      process.env.MINTAAI_BACKUP_DIR = prevBackupDir;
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

  async function seedProject(name: string) {
    const res = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: `Seeded ${name}`,
          localWorkspacePath: repoDirA,
        }),
      }),
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      project: { id: string; name: string };
    };
    return body.project;
  }

  it("manages project repository associations (POST, GET, PATCH primary, DELETE)", async () => {
    const project = await seedProject("Repository Management Project");

    const addARes = await associateRepository(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/repositories`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "alpha-service",
            localPath: repoDirA,
            defaultBranch: "develop",
            isPrimary: true,
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(addARes.status).toBe(201);
    const addedA = (await addARes.json()) as {
      repository: { id: string; isPrimary: boolean };
    };
    expect(addedA.repository.isPrimary).toBe(true);

    const addBRes = await associateRepository(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/repositories`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "beta-worker",
            localPath: repoDirB,
            defaultBranch: "main",
            isPrimary: false,
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(addBRes.status).toBe(201);
    const addedB = (await addBRes.json()) as {
      repository: { id: string; isPrimary: boolean };
    };

    const promoteRes = await setPrimaryRepository(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/repositories/${addedB.repository.id}`,
        { method: "PATCH" },
      ),
      {
        params: Promise.resolve({
          id: project.id,
          repoId: addedB.repository.id,
        }),
      },
    );
    expect(promoteRes.status).toBe(200);
    const promoted = (await promoteRes.json()) as {
      repository: { id: string; isPrimary: boolean };
    };
    expect(promoted.repository.id).toBe(addedB.repository.id);
    expect(promoted.repository.isPrimary).toBe(true);

    const listRes = await listRepositories(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/repositories`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as {
      repositories: Array<{ id: string }>;
    };
    expect(listed.repositories.length).toBe(2);

    const delRes = await removeRepository(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/repositories/${addedA.repository.id}`,
        { method: "DELETE" },
      ),
      {
        params: Promise.resolve({
          id: project.id,
          repoId: addedA.repository.id,
        }),
      },
    );
    expect(delRes.status).toBe(200);
    const removed = (await delRes.json()) as { removed: boolean };
    expect(removed.removed).toBe(true);
  });

  it("handles /api/tasks/[taskId] GET, PATCH, DELETE, and 404 after deletion", async () => {
    const project = await seedProject("Task Item Route Project");

    const createRes = await createTask(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Verify single task route",
          priority: "high",
          status: "ready",
        }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { task: { id: string } };

    const getRes = await getTask(
      new Request(`http://127.0.0.1:3000/api/tasks/${created.task.id}`),
      { params: Promise.resolve({ taskId: created.task.id }) },
    );
    expect(getRes.status).toBe(200);

    const patchRes = await updateTask(
      new Request(`http://127.0.0.1:3000/api/tasks/${created.task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Verify single task route (updated)",
          status: "done",
        }),
      }),
      { params: Promise.resolve({ taskId: created.task.id }) },
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      task: { title: string; status: string };
    };
    expect(patched.task.status).toBe("done");
    expect(patched.task.title).toContain("updated");

    const delRes = await deleteTask(
      new Request(`http://127.0.0.1:3000/api/tasks/${created.task.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ taskId: created.task.id }) },
    );
    expect(delRes.status).toBe(200);
    const deleted = (await delRes.json()) as { deleted: boolean };
    expect(deleted.deleted).toBe(true);

    const missingRes = await getTask(
      new Request(`http://127.0.0.1:3000/api/tasks/${created.task.id}`),
      { params: Promise.resolve({ taskId: created.task.id }) },
    );
    expect(missingRes.status).toBe(404);
  });

  it("enforces backup restore confirmation, blocks traversal, and safely restores SQLite state with audit log", async () => {
    await seedProject("Baseline Before Backup");

    const backupRes = await createBackup();
    expect(backupRes.status).toBe(201);
    const { backup } = (await backupRes.json()) as {
      backup: { filename: string };
    };

    await seedProject("Ephemeral Post-Backup Project");

    const noConfirmRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: backup.filename }),
      }),
    );
    expect(noConfirmRes.status).toBe(400);

    const traversalRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: "../escape.db", confirm: true }),
      }),
    );
    expect(traversalRes.status).toBe(400);

    const restoreRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: backup.filename, confirm: true }),
      }),
    );
    expect(restoreRes.status).toBe(200);
    const restoredBody = (await restoreRes.json()) as {
      restored: {
        restoredFrom: string;
        safetyBackup: { filename: string };
      };
    };
    expect(restoredBody.restored.restoredFrom).toBe(backup.filename);
    expect(restoredBody.restored.safetyBackup.filename).toMatch(/\.db$/);

    const projectsAfter = await listProjects(
      new NextRequest("http://127.0.0.1:3000/api/projects"),
    );
    expect(projectsAfter.status).toBe(200);
    const { projects } = (await projectsAfter.json()) as {
      projects: Array<{ name: string }>;
    };
    expect(projects.some((p) => p.name === "Baseline Before Backup")).toBe(
      true,
    );
    expect(
      projects.some((p) => p.name === "Ephemeral Post-Backup Project"),
    ).toBe(false);

    const activityRes = await listActivity(
      new NextRequest("http://127.0.0.1:3000/api/activity?limit=10"),
    );
    expect(activityRes.status).toBe(200);
    const activityBody = (await activityRes.json()) as {
      activities: Array<{ action: string }>;
    };
    expect(
      activityBody.activities.some((e) => e.action === "backup.restored"),
    ).toBe(true);
  });

  it("returns unified global search hits across projects, tasks, specs, and memories and survives hostile FTS5 input", async () => {
    const project = await seedProject("Phoenix Control Plane");

    await createTask(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Phoenix DAG Verification",
          priority: "high",
          status: "ready",
        }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );

    await createSpec(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/specifications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            docType: "architecture",
            title: "Phoenix Architecture Spec",
            contentMd: "# Phoenix\n\nUnified local architecture.",
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );

    await createMemory(
      new Request("http://127.0.0.1:3000/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          category: "architecture_decision",
          title: "Phoenix WAL Continuity",
          content: "Always checkpoint WAL before backup restore.",
          provenance: "test:search",
          verificationStatus: "verified",
        }),
      }),
    );

    const shortRes = await globalSearch(
      new Request("http://127.0.0.1:3000/api/search?q=P"),
    );
    expect(shortRes.status).toBe(200);
    const shortBody = (await shortRes.json()) as { results: unknown[] };
    expect(shortBody.results).toEqual([]);

    const searchRes = await globalSearch(
      new Request("http://127.0.0.1:3000/api/search?q=Phoenix"),
    );
    expect(searchRes.status).toBe(200);
    const searchBody = (await searchRes.json()) as {
      results: Array<{ kind: string }>;
    };
    const kinds = new Set(searchBody.results.map((r) => r.kind));
    expect(kinds.has("project")).toBe(true);
    expect(kinds.has("task")).toBe(true);
    expect(kinds.has("spec")).toBe(true);
    expect(kinds.has("memory")).toBe(true);

    const hostileRes = await globalSearch(
      new Request(
        `http://127.0.0.1:3000/api/search?q=${encodeURIComponent(
          'Phoenix OR NOT )(* "broken',
        )}`,
      ),
    );
    expect(hostileRes.status).toBe(200);
  });
});

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  archiveProject,
  associateRepository,
  closeDatabase,
  createDatabase,
  createProject,
  ensureSchema,
  findById,
  getProjectById,
  getProjectBySlug,
  getSetting,
  listByProject,
  listProjects,
  listRecentActivity,
  listSettings,
  projects,
  recordActivity,
  removeRepository,
  setPrimaryRepository,
  updateProject,
  upsertSetting,
  type AppDatabase,
} from "../index.js";

describe("@mintaai/database integration", () => {
  let tempDir: string;
  let dbPath: string;
  let db: AppDatabase;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-db-test-"));
    dbPath = path.join(tempDir, "test.db");
    db = await createDatabase(dbPath);
  });

  afterEach(async () => {
    closeDatabase(db);
    await new Promise((resolve) => setTimeout(resolve, 25));
    try {
      fs.rmSync(tempDir, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 50,
      });
    } catch {
      // Ignore transient Windows file-lock release delays in os.tmpdir()
    }
  });

  it("enforces WAL mode, foreign keys, busy_timeout, and idempotent ensureSchema", async () => {
    const journalResult = await db.$client.execute("PRAGMA journal_mode;");
    const fkResult = await db.$client.execute("PRAGMA foreign_keys;");
    const busyResult = await db.$client.execute("PRAGMA busy_timeout;");

    expect(journalResult.rows[0]?.journal_mode).toBe("wal");
    expect(Number(fkResult.rows[0]?.foreign_keys)).toBe(1);
    expect(Number(busyResult.rows[0]?.timeout)).toBe(5000);

    await expect(ensureSchema(db)).resolves.toBeUndefined();
  });

  it("persists projects and settings across reconnect", async () => {
    const created = await createProject(db, {
      slug: "alpha-workspace",
      name: "Alpha Workspace",
      description: "Initial test project",
    });

    await upsertSetting(db, {
      key: "ui.theme",
      valueJson: JSON.stringify("dark"),
      scope: "ui",
    });

    closeDatabase(db);

    db = await createDatabase(dbPath);

    const fetchedById = await getProjectById(db, created.id);
    const fetchedBySlug = await getProjectBySlug(db, "alpha-workspace");
    const setting = await getSetting(db, "ui.theme");

    expect(fetchedById?.name).toBe("Alpha Workspace");
    expect(fetchedBySlug?.id).toBe(created.id);
    expect(setting?.valueJson).toBe('"dark"');
    expect(setting?.scope).toBe("ui");
  });

  it("enforces unique project slug constraint", async () => {
    await createProject(db, {
      slug: "unique-slug",
      name: "First Project",
    });

    await expect(
      createProject(db, {
        slug: "unique-slug",
        name: "Duplicate Slug Project",
      }),
    ).rejects.toThrow();
  });

  it("supports project CRUD, update, archive, and status filtering", async () => {
    const p1 = await createProject(db, {
      slug: "proj-one",
      name: "Project One",
    });
    const p2 = await createProject(db, {
      slug: "proj-two",
      name: "Project Two",
      status: "paused",
    });

    const updated = await updateProject(db, p1.id, {
      name: "Project One Updated",
      description: "Updated description",
    });
    expect(updated?.name).toBe("Project One Updated");
    expect(updated?.description).toBe("Updated description");

    const archived = await archiveProject(db, p2.id);
    expect(archived?.status).toBe("archived");
    expect(archived?.archivedAt).not.toBeNull();

    const activeOnly = await listProjects(db);
    expect(activeOnly.map((p) => p.id)).toEqual([p1.id]);

    const allProjects = await listProjects(db, { includeArchived: true });
    expect(allProjects).toHaveLength(2);

    const archivedOnly = await listProjects(db, { status: "archived" });
    expect(archivedOnly.map((p) => p.id)).toEqual([p2.id]);
  });

  it("manages repositories and switches primary repository inside a transaction", async () => {
    const project = await createProject(db, {
      slug: "repo-project",
      name: "Repo Project",
    });

    const repoA = await associateRepository(db, {
      projectId: project.id,
      name: "core",
      localPath: path.join(tempDir, "repos", "core"),
      isPrimary: true,
    });

    const repoB = await associateRepository(db, {
      projectId: project.id,
      name: "web",
      localPath: path.join(tempDir, "repos", "web"),
      isPrimary: false,
    });

    expect(repoA.isPrimary).toBe(true);
    expect(repoB.isPrimary).toBe(false);

    const switched = await setPrimaryRepository(db, project.id, repoB.id);
    expect(switched?.isPrimary).toBe(true);

    const refreshedA = await findById(db, repoA.id);
    expect(refreshedA?.isPrimary).toBe(false);

    const repos = await listByProject(db, project.id);
    expect(repos).toHaveLength(2);
    expect(repos[0]?.id).toBe(repoB.id);

    const removed = await removeRepository(db, repoA.id);
    expect(removed).toBe(true);
    expect(await listByProject(db, project.id)).toHaveLength(1);
  });

  it("cascades project deletion to repositories and sets activity projectId to null", async () => {
    const project = await createProject(db, {
      slug: "cascade-project",
      name: "Cascade Project",
    });

    const repo = await associateRepository(db, {
      projectId: project.id,
      name: "main-repo",
      localPath: path.join(tempDir, "cascade-repo"),
      isPrimary: true,
    });

    const activity = await recordActivity(db, {
      projectId: project.id,
      actorType: "user",
      action: "project.created",
      entityType: "project",
      entityId: project.id,
      summary: "Created cascade project",
      metadata: { source: "test" },
    });

    await db.delete(projects).where(eq(projects.id, project.id));

    expect(await findById(db, repo.id)).toBeNull();
    const recent = await listRecentActivity(db, { limit: 10 });
    const foundActivity = recent.find((item) => item.id === activity.id);
    expect(foundActivity).toBeDefined();
    expect(foundActivity?.projectId).toBeNull();
  });

  it("filters activity logs by projectId and limit, and upserts settings by scope", async () => {
    const p1 = await createProject(db, { slug: "act-1", name: "Activity 1" });
    const p2 = await createProject(db, { slug: "act-2", name: "Activity 2" });

    await recordActivity(db, {
      projectId: p1.id,
      actorType: "system",
      action: "project.created",
      entityType: "project",
      entityId: p1.id,
      summary: "Created p1",
    });
    await recordActivity(db, {
      projectId: p2.id,
      actorType: "agent",
      actorId: "SA-06",
      action: "repository.linked",
      entityType: "repository",
      summary: "Linked repo to p2",
    });

    const p1Logs = await listRecentActivity(db, { projectId: p1.id, limit: 5 });
    expect(p1Logs).toHaveLength(1);
    expect(p1Logs[0]?.projectId).toBe(p1.id);

    await upsertSetting(db, {
      key: "ui.timezone",
      valueJson: JSON.stringify("UTC"),
      scope: "ui",
    });
    await upsertSetting(db, {
      key: "ui.timezone",
      valueJson: JSON.stringify("Asia/Jakarta"),
      scope: "ui",
    });
    await upsertSetting(db, {
      key: "workspace.defaultBranch",
      valueJson: JSON.stringify("main"),
      scope: "workspace",
    });

    const uiSettings = await listSettings(db, "ui");
    expect(uiSettings).toHaveLength(1);
    expect(uiSettings[0]?.valueJson).toBe('"Asia/Jakarta"');

    const allSettings = await listSettings(db);
    expect(allSettings).toHaveLength(2);
  });
});

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeDatabase,
  createDatabase,
  type AppDatabase,
} from "@mintaai/database";
import { ActivityService } from "../activity.service";
import { CoreServiceError } from "../errors";
import { detectGitRepository } from "../git-detector";
import { ProjectService } from "../project.service";
import { SettingsService } from "../settings.service";

describe("@mintaai/core integration", () => {
  let tempDir: string;
  let dbPath: string;
  let db: AppDatabase;
  let projectService: ProjectService;
  let activityService: ActivityService;
  let settingsService: SettingsService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-core-"));
    dbPath = path.join(tempDir, "test.db");
    db = await createDatabase(dbPath);
    activityService = new ActivityService(db);
    projectService = new ProjectService(db, activityService);
    settingsService = new SettingsService(db, activityService);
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
      // On Windows, @libsql/client may hold WAL file handles briefly after close()
    }
  });

  it("creates, updates, archives projects and logs activity automatically", async () => {
    const created = await projectService.createProject({
      name: "MintaAI Core App",
      description: "Personal AI development workspace",
      localWorkspacePath: tempDir,
    });

    expect(created.slug).toBe("mintaai-core-app");
    expect(created.status).toBe("active");
    expect(created.localWorkspacePath).toBe(fs.realpathSync(tempDir));

    await expect(
      projectService.createProject({
        name: "Duplicate",
        slug: "mintaai-core-app",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT", statusCode: 409 });

    const updated = await projectService.updateProject(created.id, {
      status: "paused",
      description: "Paused temporarily",
    });
    expect(updated.status).toBe("paused");

    const archived = await projectService.archiveProject(created.id);
    expect(archived.status).toBe("archived");
    expect(archived.archivedAt).not.toBeNull();

    const activities = await activityService.listRecent({
      projectId: created.id,
    });
    expect(activities.map((a) => a.action)).toEqual([
      "project.archived",
      "project.updated",
      "project.created",
    ]);
  });

  it("detects a real Git repository and sanitizes embedded remote credentials", async () => {
    const repoDir = path.join(tempDir, "sample-repo");
    fs.mkdirSync(repoDir, { recursive: true });

    execFileSync("git", ["init", "-b", "main"], {
      cwd: repoDir,
      stdio: "ignore",
    });
    execFileSync("git", ["config", "user.email", "test@mintaai.local"], {
      cwd: repoDir,
      stdio: "ignore",
    });
    execFileSync("git", ["config", "user.name", "MintaAI Test"], {
      cwd: repoDir,
      stdio: "ignore",
    });
    execFileSync(
      "git",
      [
        "remote",
        "add",
        "origin",
        "https://azhar:supersecret@github.com/azharaul/sample.git",
      ],
      { cwd: repoDir, stdio: "ignore" },
    );
    fs.writeFileSync(path.join(repoDir, "README.md"), "# Sample\n");
    execFileSync("git", ["add", "README.md"], {
      cwd: repoDir,
      stdio: "ignore",
    });
    execFileSync("git", ["commit", "-m", "init"], {
      cwd: repoDir,
      stdio: "ignore",
    });

    const gitInfo = await detectGitRepository(repoDir);
    expect(gitInfo.isGitRepo).toBe(true);
    expect(gitInfo.currentBranch).toBe("main");
    expect(gitInfo.defaultBranch).toBe("main");
    expect(gitInfo.remoteUrl).toBe("https://github.com/azharaul/sample.git");
    expect(gitInfo.isDirty).toBe(false);
    expect(gitInfo.headCommit).not.toBeNull();

    const project = await projectService.createProject({
      name: "Repo Project",
    });
    const assoc = await projectService.associateRepository(project.id, {
      localPath: repoDir,
    });

    expect(assoc.repository.isPrimary).toBe(true);
    expect(assoc.repository.remoteUrl).toBe(
      "https://github.com/azharaul/sample.git",
    );

    const withRepos = await projectService.getProjectWithRepositories(
      project.id,
    );
    expect(withRepos?.repositories).toHaveLength(1);

    await projectService.removeRepository(project.id, assoc.repository.id);
    const afterRemove = await projectService.listRepositories(project.id);
    expect(afterRemove).toHaveLength(0);
  });

  it("rejects UNC paths and non-existent directories safely", async () => {
    await expect(
      detectGitRepository("\\\\server\\share\\repo"),
    ).rejects.toBeInstanceOf(CoreServiceError);
    await expect(
      detectGitRepository(path.join(tempDir, "missing-dir")),
    ).rejects.toMatchObject({
      code: "DIRECTORY_NOT_FOUND",
    });
  });

  it("upserts and reads application settings with activity logging", async () => {
    const saved = await settingsService.upsertSetting({
      key: "ui.sidebar_collapsed",
      value: false,
      scope: "ui",
    });
    expect(saved.value).toBe(false);
    expect(saved.scope).toBe("ui");

    const loaded = await settingsService.getSetting("ui.sidebar_collapsed");
    expect(loaded?.value).toBe(false);

    const uiSettings = await settingsService.listSettings("ui");
    expect(uiSettings).toHaveLength(1);
  });
});

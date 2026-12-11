import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getMcp, POST as postMcp } from "@/app/api/mcp/route";
import {
  GET as listBackups,
  POST as createBackup,
} from "@/app/api/backups/route";
import { POST as restoreBackup } from "@/app/api/backups/restore/route";
import {
  GET as listProjects,
  POST as createProject,
} from "@/app/api/projects/route";
import {
  DELETE as archiveProject,
  GET as getProject,
  PATCH as updateProject,
} from "@/app/api/projects/[id]/route";
import {
  GET as listTasks,
  POST as createTask,
} from "@/app/api/projects/[id]/tasks/route";
import { GET as getNextTask } from "@/app/api/projects/[id]/tasks/next/route";
import {
  GET as listCheckpoints,
  POST as createCheckpoint,
} from "@/app/api/projects/[id]/checkpoints/route";
import {
  GET as listWorkflows,
  POST as createWorkflow,
} from "@/app/api/projects/[id]/workflows/route";
import { GET as listSkills, POST as createSkill } from "@/app/api/skills/route";
import { GET as globalSearch } from "@/app/api/search/route";
import {
  GET as listSpecifications,
  POST as createSpecification,
} from "@/app/api/projects/[id]/specifications/route";
import { POST as approveSpecification } from "@/app/api/projects/[id]/specifications/[specId]/approve/route";
import {
  GET as listEvidence,
  POST as recordEvidence,
} from "@/app/api/projects/[id]/evidence/route";
import {
  GET as getAgentsMd,
  POST as exportAgentsMd,
} from "@/app/api/projects/[id]/agents-md/route";
import { GET as exportActivity } from "@/app/api/activity/export/route";
import { POST as claimTask } from "@/app/api/tasks/[taskId]/claim/route";
import { POST as releaseTask } from "@/app/api/tasks/[taskId]/release/route";
import {
  DELETE as removeDependency,
  POST as addDependency,
} from "@/app/api/tasks/[taskId]/dependencies/route";
import { GET as getTaskImpact } from "@/app/api/tasks/[taskId]/impact/route";
import { getServices, resetServices } from "@/lib/server/services";

describe("Next.js API Route Handlers (/api/health, /api/mcp, /api/backups)", () => {
  let tempDir: string;
  let prevDbPath: string | undefined;
  let prevBackupDir: string | undefined;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-web-routes-"));
    prevDbPath = process.env.MINTAAI_DB_PATH;
    prevBackupDir = process.env.MINTAAI_BACKUP_DIR;
    process.env.MINTAAI_DB_PATH = path.join(tempDir, "routes.db");
    process.env.MINTAAI_BACKUP_DIR = path.join(tempDir, "backups");
    await resetServices();
  });

  afterEach(async () => {
    await resetServices();
    if (prevDbPath === undefined) delete process.env.MINTAAI_DB_PATH;
    else process.env.MINTAAI_DB_PATH = prevDbPath;
    if (prevBackupDir === undefined) delete process.env.MINTAAI_BACKUP_DIR;
    else process.env.MINTAAI_BACKUP_DIR = prevBackupDir;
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

  it("returns WAL status and dynamic 24 MCP tool count from GET /api/health", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      status: string;
      journalMode: string;
      counts: { mcpTools: number; projects: number };
    };
    expect(json.status).toBe("ok");
    expect(json.journalMode).toBe("wal");
    expect(json.counts.mcpTools).toBe(24);
    expect(json.counts.projects).toBe(0);
  });

  it("handles GET /api/mcp discovery, notifications/initialized 202, and invalid JSON -32700", async () => {
    const discoverRes = await getMcp();
    expect(discoverRes.status).toBe(200);
    const discoverJson = (await discoverRes.json()) as {
      server: string;
      tools: Array<{ name: string }>;
    };
    expect(discoverJson.server).toBe("mintaai-mcp");
    expect(discoverJson.tools).toHaveLength(24);
    expect(discoverJson.tools.map((t) => t.name)).toContain(
      "mintaai_create_workflow",
    );
    expect(discoverJson.tools.map((t) => t.name)).toContain(
      "mintaai_create_task",
    );
    expect(discoverJson.tools.map((t) => t.name)).toContain(
      "mintaai_list_skills",
    );

    const notifRes = await postMcp(
      new Request("http://127.0.0.1:3000/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "notifications/initialized",
        }),
      }),
    );
    expect(notifRes.status).toBe(202);

    const badJsonRes = await postMcp(
      new Request("http://127.0.0.1:3000/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{broken-json",
      }),
    );
    expect(badJsonRes.status).toBe(400);
    const badJsonBody = (await badJsonRes.json()) as {
      error: { code: number };
    };
    expect(badJsonBody.error.code).toBe(-32700);
  });

  it("enforces confirm:true guard on POST /api/backups/restore and completes verified restore", async () => {
    const createRes = await createBackup();
    expect(createRes.status).toBe(201);
    const createJson = (await createRes.json()) as {
      backup: { filename: string };
    };
    const filename = createJson.backup.filename;
    expect(filename).toMatch(/\.db$/);

    const listRes = await listBackups();
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      backups: Array<{ filename: string }>;
    };
    expect(listJson.backups.map((b) => b.filename)).toContain(filename);

    const unconfirmedRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename }),
      }),
    );
    expect(unconfirmedRes.status).toBe(400);

    const traversalRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename: "../outside.db", confirm: true }),
      }),
    );
    expect(traversalRes.status).toBe(400);

    const restoreRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename, confirm: true }),
      }),
    );
    expect(restoreRes.status).toBe(200);
    const restoreJson = (await restoreRes.json()) as {
      restored: {
        restoredFrom: string;
        safetyBackup: { filename: string };
      };
    };
    expect(restoreJson.restored.restoredFrom).toBe(filename);
    expect(restoreJson.restored.safetyBackup.filename).toMatch(
      /^mintaai-backup-.*\.db$/,
    );
    expect(restoreJson.restored.safetyBackup.filename).not.toBe(filename);
  });

  it("handles /api/projects CRUD, archive, includeArchived=1|true, and 404 lookups", async () => {
    const createRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Route Test Project",
          description: "Verifies project API handlers",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const { project } = (await createRes.json()) as {
      project: { id: string; name: string; status: string };
    };

    const getRes = await getProject(
      new NextRequest(`http://127.0.0.1:3000/api/projects/${project.id}`),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(getRes.status).toBe(200);

    const missingRes = await getProject(
      new NextRequest("http://127.0.0.1:3000/api/projects/prj_missing"),
      { params: Promise.resolve({ id: "prj_missing" }) },
    );
    expect(missingRes.status).toBe(404);

    const patchRes = await updateProject(
      new NextRequest(`http://127.0.0.1:3000/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description: "Updated route description" }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(patchRes.status).toBe(200);

    const archiveRes = await archiveProject(
      new NextRequest(`http://127.0.0.1:3000/api/projects/${project.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(archiveRes.status).toBe(200);

    const activeOnlyRes = await listProjects(
      new NextRequest("http://127.0.0.1:3000/api/projects"),
    );
    const activeOnly = (await activeOnlyRes.json()) as {
      projects: Array<{ id: string }>;
    };
    expect(activeOnly.projects).toHaveLength(0);

    const archivedNumericRes = await listProjects(
      new NextRequest("http://127.0.0.1:3000/api/projects?includeArchived=1"),
    );
    const archivedNumeric = (await archivedNumericRes.json()) as {
      projects: Array<{ id: string; status: string }>;
    };
    expect(archivedNumeric.projects).toHaveLength(1);
    expect(archivedNumeric.projects[0]?.status).toBe("archived");

    const archivedBoolRes = await listProjects(
      new NextRequest(
        "http://127.0.0.1:3000/api/projects?includeArchived=true",
      ),
    );
    const archivedBool = (await archivedBoolRes.json()) as {
      projects: Array<{ id: string }>;
    };
    expect(archivedBool.projects).toHaveLength(1);

    // Permanent hard delete via ?permanent=true removes project completely from DB
    const permDeleteRes = await archiveProject(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}?permanent=true`,
        { method: "DELETE" },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(permDeleteRes.status).toBe(200);
    const permData = (await permDeleteRes.json()) as {
      deleted: boolean;
      project: { id: string };
    };
    expect(permData.deleted).toBe(true);
    expect(permData.project.id).toBe(project.id);

    const afterDeleteRes = await listProjects(
      new NextRequest(
        "http://127.0.0.1:3000/api/projects?includeArchived=true",
      ),
    );
    const afterDelete = (await afterDeleteRes.json()) as {
      projects: Array<{ id: string }>;
    };
    expect(afterDelete.projects).toHaveLength(0);

    const missingAfterDelete = await getProject(
      new NextRequest(`http://127.0.0.1:3000/api/projects/${project.id}`),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(missingAfterDelete.status).toBe(404);
  });

  it("handles /api/projects/[id]/tasks, status validation, tasks/next, checkpoints, workflows, skills, and /api/search", async () => {
    const createProjRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Control Plane Searchable" }),
      }),
    );
    const { project } = (await createProjRes.json()) as {
      project: { id: string };
    };

    const taskRes = await createTask(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Verify route handler pipeline",
          priority: "high",
          status: "ready",
        }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(taskRes.status).toBe(201);

    const badStatusRes = await listTasks(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/tasks?status=bogus`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(badStatusRes.status).toBe(400);

    const readyTasksRes = await listTasks(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/tasks?status=ready`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(readyTasksRes.status).toBe(200);
    const readyTasks = (await readyTasksRes.json()) as {
      tasks: Array<{ title: string }>;
    };
    expect(readyTasks.tasks).toHaveLength(1);

    const nextRes = await getNextTask(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/tasks/next`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(nextRes.status).toBe(200);
    const nextJson = (await nextRes.json()) as {
      recommendation: { task: { title: string } | null };
    };
    expect(nextJson.recommendation.task?.title).toBe(
      "Verify route handler pipeline",
    );

    const cpRes = await createCheckpoint(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/checkpoints`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            phase: "phase-8",
            summary: "Route handler checkpoint",
            verificationStatus: "verified",
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(cpRes.status).toBe(201);

    const cpListRes = await listCheckpoints(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/checkpoints`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(cpListRes.status).toBe(200);
    const cpList = (await cpListRes.json()) as {
      checkpoints: Array<{ summary: string }>;
    };
    expect(cpList.checkpoints).toHaveLength(1);

    const wfRes = await createWorkflow(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/workflows`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Phase 8 Release Verification",
            phase: "verification",
            status: "active",
            currentStep: "Run full route handler tests",
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(wfRes.status).toBe(201);

    const wfListRes = await listWorkflows(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/workflows`),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(wfListRes.status).toBe(200);
    const wfList = (await wfListRes.json()) as {
      runs: Array<{ title: string }>;
    };
    expect(wfList.runs).toHaveLength(1);

    const skillRes = await createSkill(
      new Request("http://127.0.0.1:3000/api/skills", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          slug: "route-verification-skill",
          name: "Route Verification Skill",
          description: "Validates live Next.js API routes",
          instructionsMd: "Run pnpm test before every checkpoint.",
        }),
      }),
    );
    expect(skillRes.status).toBe(201);

    const skillsListRes = await listSkills(
      new Request(`http://127.0.0.1:3000/api/skills?projectId=${project.id}`),
    );
    expect(skillsListRes.status).toBe(200);
    const skillsList = (await skillsListRes.json()) as {
      skills: Array<{ name: string }>;
    };
    expect(skillsList.skills.map((s) => s.name)).toContain(
      "Route Verification Skill",
    );

    const shortSearchRes = await globalSearch(
      new Request("http://127.0.0.1:3000/api/search?q=a"),
    );
    expect(shortSearchRes.status).toBe(200);
    expect(
      ((await shortSearchRes.json()) as { results: unknown[] }).results,
    ).toHaveLength(0);

    const matchSearchRes = await globalSearch(
      new Request("http://127.0.0.1:3000/api/search?q=Searchable"),
    );
    expect(matchSearchRes.status).toBe(200);
    const searchJson = (await matchSearchRes.json()) as {
      results: Array<{ kind: string; title: string }>;
    };
    expect(
      searchJson.results.some(
        (r) => r.kind === "project" && r.title === "Control Plane Searchable",
      ),
    ).toBe(true);
  });

  it("handles specifications CRUD/approval and verification evidence routes", async () => {
    const createProjRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Specs & Evidence Project" }),
      }),
    );
    const { project } = (await createProjRes.json()) as {
      project: { id: string };
    };

    const specRes = await createSpecification(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/specifications`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            docType: "prd",
            title: "Route Verification PRD",
            contentMd: "# PRD\nVerify specification routes end-to-end.",
          }),
        },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(specRes.status).toBe(201);
    const { specification } = (await specRes.json()) as {
      specification: { id: string; status: string; docType: string };
    };
    expect(specification.status).toBe("draft");
    expect(specification.docType).toBe("prd");

    const approveRes = await approveSpecification(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/specifications/${specification.id}/approve`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ exportToWorkspace: false }),
        },
      ),
      { params: Promise.resolve({ id: project.id, specId: specification.id }) },
    );
    expect(approveRes.status).toBe(200);
    const approved = (await approveRes.json()) as {
      specification: { status: string };
    };
    expect(approved.specification.status).toBe("approved");

    const filteredSpecsRes = await listSpecifications(
      new NextRequest(
        `http://127.0.0.1:3000/api/projects/${project.id}/specifications?docType=prd`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(filteredSpecsRes.status).toBe(200);
    const filteredSpecs = (await filteredSpecsRes.json()) as {
      specifications: Array<{ id: string; status: string }>;
    };
    expect(filteredSpecs.specifications).toHaveLength(1);
    expect(filteredSpecs.specifications[0]?.status).toBe("approved");

    const taskRes = await createTask(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Run Vitest verification",
          priority: "high",
          status: "in_progress",
        }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    const { task } = (await taskRes.json()) as { task: { id: string } };

    const evCreateRes = await recordEvidence(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/evidence`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          taskId: task.id,
          kind: "unit_test",
          command: "pnpm test",
          status: "passed",
          summary: "All route integration tests passed.",
          outputExcerpt: "169 passed (169)",
        }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(evCreateRes.status).toBe(201);

    const evListRes = await listEvidence(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/evidence?taskId=${task.id}`,
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(evListRes.status).toBe(200);
    const evList = (await evListRes.json()) as {
      evidence: Array<{ kind: string; status: string }>;
    };
    expect(evList.evidence).toHaveLength(1);
    expect(evList.evidence[0]?.kind).toBe("unit_test");
    expect(evList.evidence[0]?.status).toBe("passed");
  });

  it("handles /api/projects/[id]/agents-md preview/export and OWASP-safe CSV activity export", async () => {
    const workspaceDir = path.join(tempDir, "workspace-agents");
    fs.mkdirSync(workspaceDir, { recursive: true });

    const createProjRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Agents Export Project",
          localWorkspacePath: workspaceDir,
        }),
      }),
    );
    const { project } = (await createProjRes.json()) as {
      project: { id: string };
    };

    const previewRes = await getAgentsMd(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/agents-md`),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(previewRes.status).toBe(200);
    const preview = (await previewRes.json()) as {
      bundle: { markdown: string };
    };
    expect(preview.bundle.markdown).toContain("Agents Export Project");

    const exportRes = await exportAgentsMd(
      new Request(
        `http://127.0.0.1:3000/api/projects/${project.id}/agents-md`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: project.id }) },
    );
    expect(exportRes.status).toBe(200);
    const exported = (await exportRes.json()) as {
      exported: { exportedPath: string; bytes: number };
    };
    expect(exported.exported.bytes).toBeGreaterThan(20);
    expect(fs.existsSync(path.join(workspaceDir, "AGENTS.md"))).toBe(true);

    // Record hostile formula-injection activity summary and verify OWASP CSV escaping
    const { activity } = await getServices();
    await activity.record({
      projectId: project.id,
      actorType: "system",
      action: "security.probe",
      entityType: "project",
      entityId: project.id,
      summary: "=CMD|' /C calc'!A0",
    });

    const csvRes = await exportActivity(
      new Request(
        `http://127.0.0.1:3000/api/activity/export?format=csv&projectId=${project.id}`,
      ),
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-type")).toContain("text/csv");
    expect(csvRes.headers.get("content-disposition")).toContain(
      "mintaai-activity-",
    );
    const csvText = await csvRes.text();
    expect(csvText).toContain("id,createdAt,projectId,actorType,action");
    expect(csvText).toContain("'=CMD|' /C calc'!A0");
  });

  it("enforces task claim/release ownership, DAG cycle rejection (409), and impact analysis", async () => {
    const createProjRes = await createProject(
      new NextRequest("http://127.0.0.1:3000/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "DAG & Ownership Project" }),
      }),
    );
    const { project } = (await createProjRes.json()) as {
      project: { id: string };
    };

    const t1Res = await createTask(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Foundation Task A",
          priority: "high",
          status: "ready",
        }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    const t2Res = await createTask(
      new Request(`http://127.0.0.1:3000/api/projects/${project.id}/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Downstream Task B",
          priority: "medium",
          status: "ready",
        }),
      }),
      { params: Promise.resolve({ id: project.id }) },
    );
    const { task: taskA } = (await t1Res.json()) as { task: { id: string } };
    const { task: taskB } = (await t2Res.json()) as { task: { id: string } };

    // Claim taskA by agent-alpha
    const claimRes = await claimTask(
      new Request(`http://127.0.0.1:3000/api/tasks/${taskA.id}/claim`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ owner: "agent-alpha" }),
      }),
      { params: Promise.resolve({ taskId: taskA.id }) },
    );
    expect(claimRes.status).toBe(200);

    // Unauthorized release by agent-beta must fail with 409
    const badReleaseRes = await releaseTask(
      new Request(`http://127.0.0.1:3000/api/tasks/${taskA.id}/release`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ owner: "agent-beta" }),
      }),
      { params: Promise.resolve({ taskId: taskA.id }) },
    );
    expect(badReleaseRes.status).toBe(409);

    // Authorized release by agent-alpha succeeds
    const goodReleaseRes = await releaseTask(
      new Request(`http://127.0.0.1:3000/api/tasks/${taskA.id}/release`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ owner: "agent-alpha" }),
      }),
      { params: Promise.resolve({ taskId: taskA.id }) },
    );
    expect(goodReleaseRes.status).toBe(200);

    // Add dependency: taskB depends on taskA
    const addDepRes = await addDependency(
      new Request(`http://127.0.0.1:3000/api/tasks/${taskB.id}/dependencies`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dependsOnTaskId: taskA.id }),
      }),
      { params: Promise.resolve({ taskId: taskB.id }) },
    );
    expect(addDepRes.status).toBe(201);

    // Cycle: taskA depending on taskB must be rejected with 409
    const cycleRes = await addDependency(
      new Request(`http://127.0.0.1:3000/api/tasks/${taskA.id}/dependencies`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dependsOnTaskId: taskB.id }),
      }),
      { params: Promise.resolve({ taskId: taskA.id }) },
    );
    expect(cycleRes.status).toBe(409);

    // Impact analysis on taskA must list taskB downstream
    const impactRes = await getTaskImpact(
      new Request(`http://127.0.0.1:3000/api/tasks/${taskA.id}/impact`),
      { params: Promise.resolve({ taskId: taskA.id }) },
    );
    expect(impactRes.status).toBe(200);
    const impactJson = (await impactRes.json()) as {
      impact: {
        downstreamTasks: Array<{ id: string }>;
        directDependents: Array<{ id: string }>;
      };
    };
    const affectedIds = [
      ...(impactJson.impact.downstreamTasks ?? []),
      ...(impactJson.impact.directDependents ?? []),
    ].map((t) => t.id);
    expect(affectedIds).toContain(taskB.id);

    // Remove dependency cleanly
    const delDepRes = await removeDependency(
      new Request(
        `http://127.0.0.1:3000/api/tasks/${taskB.id}/dependencies?dependsOnTaskId=${taskA.id}`,
        { method: "DELETE" },
      ),
      { params: Promise.resolve({ taskId: taskB.id }) },
    );
    expect(delDepRes.status).toBe(200);
  });
});

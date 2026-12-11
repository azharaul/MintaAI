import { execFile } from "node:child_process";
import fs from "node:fs";
import { promisify } from "node:util";
import {
  createCheckpointRow,
  createWorkflowRunRow,
  getProjectById as getProjectByIdRepo,
  getWorkflowRunById,
  listAgentSessions,
  listProviders,
  listCheckpointsByProject,
  listProjects,
  listWorkflowRunsByProject,
  updateWorkflowRunRow,
  type AppDatabase,
} from "@mintaai/database";
import {
  createCheckpointInputSchema,
  createWorkflowRunInputSchema,
  generateId,
  nowUtc,
  updateWorkflowRunInputSchema,
  type CheckpointRecord,
  type CreateCheckpointInput,
  type CreateWorkflowRunInput,
  type IntegrationHealthItem,
  type IntegrationsOverview,
  type UpdateWorkflowRunInput,
  type WorkflowRun,
} from "@mintaai/shared";
import { ActivityService } from "./activity.service";
import { getMcpEndpointUrl, MCP_TOOLS } from "./agent-runtime.service";
import { CoreServiceError } from "./errors";

const execFileAsync = promisify(execFile);

const GIT_SAFE_ENV_KEYS = [
  "PATH",
  "HOME",
  "USERPROFILE",
  "SYSTEMROOT",
  "LANG",
] as const;

function buildSanitizedGitEnv(): NodeJS.ProcessEnv {
  const sanitized: Record<string, string | undefined> = {};
  for (const key of GIT_SAFE_ENV_KEYS) {
    const value = process.env[key];
    if (typeof value === "string" && value.length > 0) {
      sanitized[key] = value;
    }
  }
  if (process.platform === "win32") {
    for (const [envKey, envValue] of Object.entries(process.env)) {
      if (typeof envValue !== "string" || envValue.length === 0) continue;
      const upper = envKey.toUpperCase();
      if (
        (GIT_SAFE_ENV_KEYS as readonly string[]).includes(upper) &&
        sanitized[upper] === undefined
      ) {
        sanitized[upper] = envValue;
      }
    }
  }
  return sanitized as NodeJS.ProcessEnv;
}

async function safeGitHeadInfo(
  workspacePath: string,
): Promise<{ branch: string | null; commitSha: string | null }> {
  try {
    if (
      typeof workspacePath !== "string" ||
      workspacePath.trim().length === 0 ||
      workspacePath.includes("\0")
    ) {
      return { branch: null, commitSha: null };
    }
    const canonicalCwd = fs.realpathSync(workspacePath);
    if (!fs.statSync(canonicalCwd).isDirectory()) {
      return { branch: null, commitSha: null };
    }
    const execOptions = {
      cwd: canonicalCwd,
      timeout: 4000,
      windowsHide: true,
      maxBuffer: 1024 * 1024,
      env: buildSanitizedGitEnv(),
    };
    const [branchOut, shaOut] = await Promise.all([
      execFileAsync(
        "git",
        [
          "--no-pager",
          "--no-optional-locks",
          "rev-parse",
          "--abbrev-ref",
          "HEAD",
        ],
        execOptions,
      ),
      execFileAsync(
        "git",
        ["--no-pager", "--no-optional-locks", "rev-parse", "--short", "HEAD"],
        execOptions,
      ),
    ]);
    return {
      branch: branchOut.stdout.trim() || null,
      commitSha: shaOut.stdout.trim() || null,
    };
  } catch {
    return { branch: null, commitSha: null };
  }
}

export class WorkflowService {
  private readonly activity: ActivityService;

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
  ) {
    this.activity = activityService ?? new ActivityService(db);
  }

  async listWorkflowRuns(projectId: string): Promise<WorkflowRun[]> {
    return listWorkflowRunsByProject(this.db, projectId);
  }

  async createWorkflowRun(
    projectId: string,
    input: CreateWorkflowRunInput,
  ): Promise<WorkflowRun> {
    const parsed = createWorkflowRunInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid workflow run payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }

    const run = await createWorkflowRunRow(this.db, {
      id: generateId("wfl"),
      projectId,
      title: parsed.data.title,
      phase: parsed.data.phase,
      status: parsed.data.status,
      currentStep: parsed.data.currentStep ?? null,
      resumeNotes: parsed.data.resumeNotes ?? null,
    });

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "workflow.started",
      entityType: "workflow_run",
      entityId: run.id,
      summary: `Started workflow run "${run.title}" (${run.phase})`,
    });

    return run;
  }

  async updateWorkflowRun(
    runId: string,
    input: UpdateWorkflowRunInput,
  ): Promise<WorkflowRun> {
    const parsed = updateWorkflowRunInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid workflow update payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const existing = await getWorkflowRunById(this.db, runId);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Workflow run "${runId}" was not found`,
        404,
      );
    }

    const updated = await updateWorkflowRunRow(this.db, runId, parsed.data);
    await this.activity.record({
      projectId: existing.projectId,
      actorType: "user",
      action: "workflow.updated",
      entityType: "workflow_run",
      entityId: existing.id,
      summary: `Updated workflow "${existing.title}" -> status: ${updated!.status}`,
    });

    return updated!;
  }

  async listCheckpoints(projectId: string): Promise<CheckpointRecord[]> {
    return listCheckpointsByProject(this.db, projectId);
  }

  async createCheckpoint(
    projectId: string,
    input: CreateCheckpointInput,
  ): Promise<CheckpointRecord> {
    const parsed = createCheckpointInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid checkpoint payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }

    const existing = await listCheckpointsByProject(this.db, projectId);
    let code = parsed.data.code?.toUpperCase();
    if (!code) {
      const used = new Set(existing.map((c) => c.code.toUpperCase()));
      let seq = existing.length + 1;
      while (used.has(`CP-${String(seq).padStart(4, "0")}`)) {
        seq += 1;
      }
      code = `CP-${String(seq).padStart(4, "0")}`;
    }

    let branch = parsed.data.branch ?? null;
    let commitSha = parsed.data.commitSha ?? null;
    if ((!branch || !commitSha) && project.localWorkspacePath) {
      const gitInfo = await safeGitHeadInfo(project.localWorkspacePath);
      branch = branch ?? gitInfo.branch;
      commitSha = commitSha ?? gitInfo.commitSha;
    }

    const checkpoint = await createCheckpointRow(this.db, {
      id: generateId("chk"),
      projectId,
      workflowRunId: parsed.data.workflowRunId ?? null,
      code,
      phase: parsed.data.phase,
      branch,
      commitSha,
      summary: parsed.data.summary,
      verificationStatus: parsed.data.verificationStatus,
    });

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "checkpoint.recorded",
      entityType: "checkpoint",
      entityId: checkpoint.id,
      summary: `Recorded checkpoint ${checkpoint.code} (${checkpoint.verificationStatus}): ${checkpoint.summary}`,
    });

    return checkpoint;
  }

  async getIntegrationsOverview(): Promise<IntegrationsOverview> {
    const [
      allProjects,
      allProviders,
      allSessions,
      pragmaRes,
      vaultCountRes,
      noteCountRes,
    ] = await Promise.all([
      listProjects(this.db),
      listProviders(this.db),
      listAgentSessions(this.db),
      this.db.$client.execute("PRAGMA journal_mode;"),
      this.db.$client.execute(
        "SELECT COUNT(*) AS cnt FROM obsidian_vault_mappings;",
      ),
      this.db.$client.execute("SELECT COUNT(*) AS cnt FROM knowledge_notes;"),
    ]);

    const journalMode = String(pragmaRes.rows[0]?.journal_mode ?? "unknown");
    const vaultCount = Number(vaultCountRes.rows[0]?.cnt ?? 0);
    const noteCount = Number(noteCountRes.rows[0]?.cnt ?? 0);
    const enabledProviders = allProviders.filter((p) => p.isEnabled);
    const activeSessions = allSessions.filter((s) => s.status === "running");
    const projectsWithWorkspace = allProjects.filter((p) =>
      Boolean(p.localWorkspacePath),
    );

    const items: IntegrationHealthItem[] = [
      {
        id: "sqlite-wal",
        name: "Local SQLite Database",
        category: "storage",
        status: journalMode.toLowerCase() === "wal" ? "healthy" : "configured",
        summary: `Connected (journal_mode=${journalMode}, foreign_keys=ON)`,
        endpointOrPath: process.env.MINTAAI_DB_PATH ?? "./data/mintaai.db",
      },
      {
        id: "zed-mcp",
        name: "Zed & MCP JSON-RPC 2.0 Bridge",
        category: "editor",
        status: "healthy",
        summary: `Live MCP server exposing ${MCP_TOOLS.length} MintaAI tools · ${activeSessions.length} active agent session(s)`,
        endpointOrPath: getMcpEndpointUrl(),
      },
      {
        id: "ai-providers",
        name: "OpenAI-Compatible AI Providers",
        category: "ai",
        status: enabledProviders.length > 0 ? "configured" : "unconfigured",
        summary:
          enabledProviders.length > 0
            ? `${enabledProviders.length} enabled provider(s) configured`
            : "No AI providers configured yet (configure in Settings)",
      },
      {
        id: "obsidian-vaults",
        name: "Obsidian Vaults & FTS5 Index",
        category: "knowledge",
        status: vaultCount > 0 ? "configured" : "unconfigured",
        summary:
          vaultCount > 0
            ? `${vaultCount} mapped vault(s), ${noteCount} indexed Markdown note(s)`
            : "No Obsidian vault mapped yet (configure in Knowledge Hub)",
      },
      {
        id: "local-git",
        name: "Local Git Workspaces",
        category: "git",
        status:
          projectsWithWorkspace.length > 0 ? "configured" : "unconfigured",
        summary: `${projectsWithWorkspace.length} of ${allProjects.length} project(s) linked to a local workspace path`,
      },
    ];

    return {
      checkedAt: nowUtc(),
      items,
    };
  }
}

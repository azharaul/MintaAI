import fs from "node:fs";
import path from "node:path";
import {
  createAgentSessionRow,
  createCheckpointRow,
  createEvidenceRow,
  createSkillRow,
  createWorkflowRunRow,
  deleteSkillRow,
  getAgentSessionById,
  getProjectById as getProjectByIdRepo,
  getSkillById,
  getSkillBySlug,
  getWorkflowRunById,
  listAgentSessions,
  listByProject as listRepositoriesByProjectRepo,
  listCheckpointsByProject,
  listEvidenceByProject,
  listProjects,
  listSkillRows,
  listSpecificationsByProject,
  listWorkflowRunsByProject,
  updateAgentSessionRow,
  updateWorkflowRunRow,
  type AppDatabase,
} from "@mintaai/database";
import {
  createAgentSessionInputSchema,
  createCheckpointInputSchema,
  createEvidenceInputSchema,
  createSkillInputSchema,
  createWorkflowRunInputSchema,
  formatSkillMarkdown,
  generateId,
  mcpJsonRpcRequestSchema,
  memoryCategorySchema,
  nowUtc,
  specDocStatusSchema,
  specDocTypeSchema,
  taskStatusSchema,
  updateAgentSessionInputSchema,
  updateWorkflowRunInputSchema,
  validatePathWithinRoot,
  type AgentSession,
  type AgentSessionStatus,
  type CreateAgentSessionInput,
  type CreateEvidenceInput,
  type CreateSkillInput,
  type CreateTaskInput,
  type MemoryCategory,
  type SkillRecord,
  type SpecDocStatus,
  type SpecDocType,
  type TaskStatus,
  type UpdateAgentSessionInput,
  type VerificationEvidence,
} from "@mintaai/shared";
import { ActivityService } from "./activity.service";
import { CoreServiceError } from "./errors";
import { resolveExistingDirectory } from "./git-detector";
import { KnowledgeService } from "./knowledge.service";
import { TaskService } from "./task.service";

export interface ZedHandoverPacket {
  projectId: string;
  projectName: string;
  generatedAt: string;
  markdown: string;
  zedMcpConfigJson: string;
}

export interface AgentsMdBundle {
  projectId: string;
  projectName: string;
  filename: "AGENTS.md";
  generatedAt: string;
  markdown: string;
}

export interface AgentsMdExportResult {
  projectId: string;
  exportedPath: string;
  bytes: number;
  generatedAt: string;
}

export interface McpJsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

export function getMcpEndpointUrl(): string {
  return `${(process.env.MINTAAI_URL || "http://127.0.0.1:3000").replace(/\/$/, "")}/api/mcp`;
}

export const MCP_TOOLS = [
  {
    name: "mintaai_list_projects",
    description: "List all registered local projects in MintaAI.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "mintaai_get_next_task",
    description:
      "Return the deterministically recommended next unblocked task for a project.",
    inputSchema: {
      type: "object",
      properties: { projectId: { type: "string" } },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_claim_task",
    description: "Claim an unblocked task with single-owner lock protection.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        owner: { type: "string" },
      },
      required: ["taskId", "owner"],
    },
  },
  {
    name: "mintaai_search_knowledge",
    description:
      "Search indexed Obsidian vault Markdown notes via SQLite FTS5.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        projectId: { type: "string" },
      },
      required: ["query"],
    },
  },
  {
    name: "mintaai_record_memory",
    description: "Record a structured persistent memory item with provenance.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        category: { type: "string" },
        title: { type: "string" },
        content: { type: "string" },
        provenance: { type: "string" },
      },
      required: ["category", "title", "content"],
    },
  },
  {
    name: "mintaai_record_evidence",
    description:
      "Record a verification evidence entry (lint, typecheck, test, build) for a project/task.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        taskId: { type: "string" },
        kind: { type: "string" },
        status: { type: "string" },
        command: { type: "string" },
        summary: { type: "string" },
      },
      required: ["projectId", "kind", "status", "summary"],
    },
  },
  {
    name: "mintaai_analyze_impact",
    description:
      "Analyze reverse-DAG change impact, upstream blockers, and transitive downstream dependents for a task.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
      },
      required: ["taskId"],
    },
  },
  {
    name: "mintaai_get_project_context",
    description:
      "Return a consolidated project context packet (metadata, next recommended task, in-progress tasks, verified memories, and enabled skills) in one call.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_get_project",
    description:
      "Return full project metadata along with all associated local repositories.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_list_tasks",
    description:
      "List tasks for a project with optional status and milestone filters.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        status: {
          type: "string",
          enum: [
            "backlog",
            "ready",
            "in_progress",
            "in_review",
            "blocked",
            "done",
            "cancelled",
          ],
        },
        milestoneId: { type: "string" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_update_task_status",
    description:
      "Transition a task status using TaskService validation and optionally release any active claim.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        status: {
          type: "string",
          enum: [
            "backlog",
            "ready",
            "in_progress",
            "in_review",
            "blocked",
            "done",
            "cancelled",
          ],
        },
        releaseClaim: { type: "boolean" },
      },
      required: ["taskId", "status"],
    },
  },
  {
    name: "mintaai_list_specifications",
    description:
      "List project specification documents with optional docType and status filters.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        docType: { type: "string" },
        status: {
          type: "string",
          enum: ["draft", "in_review", "approved", "superseded"],
        },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_get_handover_packet",
    description:
      "Generate and return a fresh Zed/agent handover Markdown packet and MCP config for a project.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_list_checkpoints",
    description:
      "List recorded Git development checkpoints for a project in reverse chronological order.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_record_checkpoint",
    description:
      "Record a verified Git development checkpoint for a project with auto-incremented CP-XXXX code when omitted.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        code: { type: "string" },
        phase: { type: "string" },
        branch: { type: "string" },
        commitSha: { type: "string" },
        summary: { type: "string" },
        verificationStatus: {
          type: "string",
          enum: ["verified", "partial", "unverified"],
        },
      },
      required: ["projectId", "phase", "summary"],
    },
  },
  {
    name: "mintaai_list_memories",
    description:
      "List persistent verified/unverified project or workspace memory items with optional projectId and category filters.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        category: {
          type: "string",
          enum: [
            "architecture_decision",
            "convention",
            "constraint",
            "troubleshooting",
            "domain_fact",
            "workflow_note",
            "preference",
            "lesson_learned",
            "handover",
          ],
        },
      },
    },
  },
  {
    name: "mintaai_create_memory",
    description:
      "Record a persistent project or workspace memory item with provenance and verification status.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        category: {
          type: "string",
          enum: [
            "architecture_decision",
            "convention",
            "constraint",
            "troubleshooting",
            "domain_fact",
            "workflow_note",
            "preference",
            "lesson_learned",
            "handover",
          ],
        },
        title: { type: "string" },
        content: { type: "string" },
        provenance: { type: "string" },
        verificationStatus: {
          type: "string",
          enum: ["unverified", "agent_reported", "verified", "human_confirmed"],
        },
        sourceNotePath: { type: "string" },
      },
      required: ["category", "title", "content"],
    },
  },
  {
    name: "mintaai_list_workflows",
    description:
      "List persistent resumable workflow runs for a project.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_create_workflow",
    description:
      "Start a persistent resumable workflow run for a project.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        title: { type: "string" },
        phase: { type: "string" },
        status: {
          type: "string",
          enum: ["active", "paused", "blocked", "completed", "cancelled"],
        },
        currentStep: { type: "string" },
        resumeNotes: { type: "string" },
      },
      required: ["projectId", "title"],
    },
  },
  {
    name: "mintaai_update_workflow",
    description:
      "Update status, phase, currentStep, or resumeNotes on an existing persistent workflow run.",
    inputSchema: {
      type: "object",
      properties: {
        runId: { type: "string" },
        phase: { type: "string" },
        status: {
          type: "string",
          enum: ["active", "paused", "blocked", "completed", "cancelled"],
        },
        currentStep: { type: "string" },
        resumeNotes: { type: "string" },
      },
      required: ["runId"],
    },
  },
  {
    name: "mintaai_create_task",
    description:
      "Create a new tracked task in a project with optional priority, status, code, description, milestoneId, and acceptanceCriteria.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        title: { type: "string" },
        code: { type: "string" },
        description: { type: "string" },
        milestoneId: { type: "string" },
        status: {
          type: "string",
          enum: ["backlog", "ready", "in_progress", "in_review", "blocked", "done"],
        },
        priority: {
          type: "string",
          enum: ["low", "medium", "high", "urgent"],
        },
        acceptanceCriteria: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: ["projectId", "title"],
    },
  },
  {
    name: "mintaai_release_task",
    description:
      "Release an active claim on a task so another operator or subagent can pick it up. Optionally enforces owner match.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        owner: { type: "string" },
      },
      required: ["taskId"],
    },
  },
  {
    name: "mintaai_list_evidence",
    description:
      "List verification evidence runs (tests, builds, lint, typecheck, manual checks) recorded for a project.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "mintaai_list_skills",
    description:
      "List registered Agent Skills, optionally filtered to a specific projectId (includes global workspace skills when omitted).",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
      },
      required: [],
    },
  },
] as const;

export class AgentRuntimeService {
  private readonly activity: ActivityService;
  private readonly tasks: TaskService;
  private readonly knowledge: KnowledgeService;

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
    taskService?: TaskService,
    knowledgeService?: KnowledgeService,
  ) {
    this.activity = activityService ?? new ActivityService(db);
    this.tasks = taskService ?? new TaskService(db, this.activity);
    this.knowledge =
      knowledgeService ?? new KnowledgeService(db, this.activity);
  }

  // --- Agent Sessions ---

  async listSessions(
    options: {
      projectId?: string;
      status?: AgentSessionStatus;
    } = {},
  ): Promise<AgentSession[]> {
    return listAgentSessions(this.db, options);
  }

  async createSession(input: CreateAgentSessionInput): Promise<AgentSession> {
    const parsed = createAgentSessionInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid agent session payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const session = await createAgentSessionRow(this.db, {
      id: generateId("ags"),
      projectId: parsed.data.projectId ?? null,
      agentName: parsed.data.agentName,
      role: parsed.data.role,
      clientType: parsed.data.clientType,
      currentTaskId: parsed.data.currentTaskId ?? null,
      summary: parsed.data.summary ?? null,
    });

    await this.activity.record({
      projectId: session.projectId,
      actorType: "agent",
      action: "agent.session_started",
      entityType: "agent_session",
      entityId: session.id,
      summary: `Agent "${session.agentName}" (${session.clientType}) started session`,
    });

    return session;
  }

  async updateSession(
    id: string,
    input: UpdateAgentSessionInput,
  ): Promise<AgentSession> {
    const parsed = updateAgentSessionInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid session update payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const existing = await getAgentSessionById(this.db, id);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Agent session "${id}" was not found`,
        404,
      );
    }

    const endedAt =
      parsed.data.status === "completed" || parsed.data.status === "failed"
        ? nowUtc()
        : existing.endedAt;

    const updated = await updateAgentSessionRow(this.db, id, {
      ...parsed.data,
      endedAt,
    });
    return updated!;
  }

  // --- Skills Registry ---

  async listSkills(projectId?: string): Promise<SkillRecord[]> {
    return listSkillRows(this.db, projectId);
  }

  async createSkill(input: CreateSkillInput): Promise<SkillRecord> {
    const parsed = createSkillInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid skill payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const existingSlug = await getSkillBySlug(this.db, parsed.data.slug);
    if (existingSlug) {
      throw new CoreServiceError(
        "CONFLICT",
        `A skill with slug "${parsed.data.slug}" already exists`,
        409,
      );
    }

    const skill = await createSkillRow(this.db, {
      id: generateId("skl"),
      projectId: parsed.data.projectId ?? null,
      slug: parsed.data.slug,
      name: parsed.data.name,
      description: parsed.data.description,
      instructionsMd: parsed.data.instructionsMd,
      tagsJson: JSON.stringify(parsed.data.tags),
      isEnabled: parsed.data.isEnabled,
    });

    await this.activity.record({
      projectId: skill.projectId,
      actorType: "user",
      action: "skill.created",
      entityType: "skill",
      entityId: skill.id,
      summary: `Registered skill "${skill.slug}"`,
    });

    return skill;
  }

  async deleteSkill(id: string): Promise<void> {
    const existing = await getSkillById(this.db, id);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Skill "${id}" was not found`,
        404,
      );
    }
    await deleteSkillRow(this.db, id);
  }

  async exportSkillToWorkspace(
    skillId: string,
    projectId: string,
  ): Promise<{ exportedPath: string }> {
    const skill = await getSkillById(this.db, skillId);
    if (!skill) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Skill "${skillId}" was not found`,
        404,
      );
    }
    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project || !project.localWorkspacePath) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Project must have a configured local workspace path to export skills",
        400,
      );
    }

    const workspaceRoot = await resolveExistingDirectory(
      project.localWorkspacePath,
    );
    const targetPath = await validatePathWithinRoot(
      workspaceRoot,
      path.join(".agents", "skills", skill.slug, "SKILL.md"),
    );
    await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
    const content = formatSkillMarkdown(skill);
    const tmpFile = `${targetPath}.${generateId("tmp")}.part`;
    await fs.promises.writeFile(tmpFile, content, "utf8");
    await fs.promises.rename(tmpFile, targetPath);

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "skill.exported",
      entityType: "skill",
      entityId: skill.id,
      summary: `Exported skill "${skill.slug}" to .agents/skills/${skill.slug}/SKILL.md`,
    });

    return { exportedPath: targetPath };
  }

  // --- Verification Evidence ---

  async listEvidence(
    projectId: string,
    taskId?: string,
  ): Promise<VerificationEvidence[]> {
    return listEvidenceByProject(this.db, projectId, taskId);
  }

  async recordEvidence(
    projectId: string,
    input: CreateEvidenceInput,
  ): Promise<VerificationEvidence> {
    const parsed = createEvidenceInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid verification evidence payload",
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

    const record = await createEvidenceRow(this.db, {
      id: generateId("evd"),
      projectId,
      taskId: parsed.data.taskId ?? null,
      kind: parsed.data.kind,
      status: parsed.data.status,
      command: parsed.data.command ?? null,
      summary: parsed.data.summary,
      outputExcerpt: parsed.data.outputExcerpt ?? null,
      recordedBy: parsed.data.recordedBy,
    });

    await this.activity.record({
      projectId,
      actorType: "agent",
      action: "evidence.recorded",
      entityType: "verification_evidence",
      entityId: record.id,
      summary: `Recorded ${record.kind} (${record.status}): ${record.summary}`,
    });

    return record;
  }

  // --- Zed Handover Packet ---

  async generateZedHandover(projectId: string): Promise<ZedHandoverPacket> {
    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }

    const [recommendation, tasks, memories, evidence, allSkills] =
      await Promise.all([
        this.tasks.recommendNextTask(projectId),
        this.tasks.listTasks(projectId),
        this.knowledge.listMemories({ projectId }),
        this.listEvidence(projectId),
        this.listSkills(),
      ]);

    const inProgress = tasks.filter((t) => t.status === "in_progress");
    const verifiedMemories = memories
      .filter(
        (m) =>
          m.verificationStatus === "verified" ||
          m.verificationStatus === "human_confirmed",
      )
      .slice(0, 8);
    const recentEvidence = evidence.slice(0, 6);
    const activeSkills = allSkills.filter((s) => s.isEnabled).slice(0, 8);

    const lines: string[] = [
      `# Zed Session Handover — ${project.name}`,
      "",
      `- **Project ID:** \`${project.id}\``,
      `- **Workspace Path:** \`${project.localWorkspacePath ?? "Not configured"}\``,
      `- **Generated At:** ${nowUtc()}`,
      "",
      "## Recommended Next Task",
      recommendation.task
        ? `- **${recommendation.task.code}** — ${recommendation.task.title} (priority: ${recommendation.task.priority}, score: ${recommendation.score})`
        : "- No unclaimed unblocked tasks currently queued.",
      "",
      "## Active In-Progress Tasks",
      ...(inProgress.length > 0
        ? inProgress.map(
            (t) =>
              `- **${t.code}** — ${t.title} (owner: ${t.claimedBy ?? "unassigned"})`,
          )
        : ["- None"]),
      "",
      "## Verified Project Memory",
      ...(verifiedMemories.length > 0
        ? verifiedMemories.map(
            (m) => `- **[${m.category}] ${m.title}:** ${m.content}`,
          )
        : ["- No verified memory entries yet."]),
      "",
      "## Recent Verification Evidence",
      ...(recentEvidence.length > 0
        ? recentEvidence.map(
            (e) => `- **[${e.status.toUpperCase()}] ${e.kind}:** ${e.summary}`,
          )
        : ["- No verification evidence recorded yet."]),
      "",
      "## Available Skills",
      ...(activeSkills.length > 0
        ? activeSkills.map((s) => `- \`${s.slug}\`: ${s.description}`)
        : ["- None registered yet."]),
    ];

    const zedMcpConfigJson = JSON.stringify(
      {
        context_servers: {
          mintaai: {
            url: getMcpEndpointUrl(),
          },
        },
      },
      null,
      2,
    );

    return {
      projectId: project.id,
      projectName: project.name,
      generatedAt: nowUtc(),
      markdown: lines.join("\n"),
      zedMcpConfigJson,
    };
  }

  async generateZedHandoverPacket(projectId: string): Promise<ZedHandoverPacket> {
    return this.generateZedHandover(projectId);
  }

  // --- Project AGENTS.md Generator & Atomic Exporter ---

  async generateAgentsMd(projectId: string): Promise<AgentsMdBundle> {
    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }

    const [recommendation, memories, allSkills] = await Promise.all([
      this.tasks.recommendNextTask(projectId),
      this.knowledge.listMemories({ projectId }),
      this.listSkills(projectId),
    ]);

    const verifiedMemories = memories.filter(
      (m) =>
        m.verificationStatus === "verified" ||
        m.verificationStatus === "human_confirmed",
    );
    const activeSkills = allSkills.filter((s) => s.isEnabled);
    const generatedAt = nowUtc();

    const groupedMemories = new Map<string, typeof verifiedMemories>();
    for (const mem of verifiedMemories) {
      const list = groupedMemories.get(mem.category) ?? [];
      list.push(mem);
      groupedMemories.set(mem.category, list);
    }

    const lines: string[] = [
      `# AGENTS.md — ${project.name}`,
      "",
      `> Generated by MintaAI Control Plane on ${generatedAt}.`,
      "",
      "## Project Identity",
      `- **Name:** ${project.name}`,
      `- **Slug:** \`${project.slug}\``,
      `- **Project ID:** \`${project.id}\``,
      `- **Workspace Root:** \`${project.localWorkspacePath ?? "Not configured"}\``,
      ...(project.description
        ? [`- **Description:** ${project.description}`]
        : []),
      "",
      "## Current Priority",
      recommendation.task
        ? `- Next recommended task: **${recommendation.task.code}** — ${recommendation.task.title} (\`${recommendation.task.priority}\` priority)`
        : "- No unclaimed unblocked tasks queued.",
      "",
      "## Verified Conventions, Decisions & Constraints",
    ];

    if (verifiedMemories.length === 0) {
      lines.push(
        "- No verified memories recorded yet. Verify key decisions in MintaAI Memory Ledger.",
      );
    } else {
      for (const [category, items] of groupedMemories.entries()) {
        lines.push(`### ${category.replace(/_/g, " ")}`);
        for (const item of items) {
          lines.push(
            `- **${item.title}** (${item.verificationStatus}): ${item.content}`,
          );
        }
        lines.push("");
      }
    }

    lines.push("## Enabled Project Skills");
    if (activeSkills.length === 0) {
      lines.push("- None registered for this project yet.");
    } else {
      for (const skill of activeSkills) {
        lines.push(`- \`${skill.slug}\` — ${skill.description}`);
      }
    }

    lines.push(
      "",
      "## Local MCP Connection (Zed)",
      "```json",
      JSON.stringify(
        {
          context_servers: {
            mintaai: {
              url: getMcpEndpointUrl(),
            },
          },
        },
        null,
        2,
      ),
      "```",
      "",
    );

    return {
      projectId: project.id,
      projectName: project.name,
      filename: "AGENTS.md",
      generatedAt,
      markdown: lines.join("\n"),
    };
  }

  async exportAgentsMdToWorkspace(
    projectId: string,
  ): Promise<AgentsMdExportResult> {
    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }
    if (!project.localWorkspacePath) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Project does not have a localWorkspacePath configured for AGENTS.md export",
        400,
      );
    }

    const canonicalRoot = await resolveExistingDirectory(
      project.localWorkspacePath,
    );
    const targetPath = await validatePathWithinRoot(canonicalRoot, "AGENTS.md");
    const bundle = await this.generateAgentsMd(projectId);

    const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tempPath, bundle.markdown, "utf8");
    await fs.promises.rename(tempPath, targetPath);

    const bytes = Buffer.byteLength(bundle.markdown, "utf8");
    await this.activity.record({
      projectId,
      actorType: "user",
      action: "agents_md.exported",
      entityType: "project",
      entityId: projectId,
      summary: `Exported AGENTS.md (${bytes} bytes) to ${targetPath}`,
    });

    return {
      projectId,
      exportedPath: targetPath,
      bytes,
      generatedAt: bundle.generatedAt,
    };
  }

  async getProjectContextPacket(projectId: string): Promise<{
    project: {
      id: string;
      name: string;
      slug: string;
      status: string;
      localWorkspacePath: string | null;
    };
    recommendedNextTask: Awaited<ReturnType<TaskService["recommendNextTask"]>>;
    inProgressTasks: Array<{
      id: string;
      code: string;
      title: string;
      claimedBy: string | null;
    }>;
    verifiedMemories: Array<{
      id: string;
      category: string;
      title: string;
      content: string;
    }>;
    enabledSkills: Array<{ slug: string; name: string; description: string }>;
    generatedAt: string;
  }> {
    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }

    const [recommendedNextTask, allTasks, memories, allSkills] =
      await Promise.all([
        this.tasks.recommendNextTask(projectId),
        this.tasks.listTasks(projectId),
        this.knowledge.listMemories({ projectId }),
        this.listSkills(projectId),
      ]);

    return {
      project: {
        id: project.id,
        name: project.name,
        slug: project.slug,
        status: project.status,
        localWorkspacePath: project.localWorkspacePath,
      },
      recommendedNextTask,
      inProgressTasks: allTasks
        .filter((t) => t.status === "in_progress")
        .map((t) => ({
          id: t.id,
          code: t.code,
          title: t.title,
          claimedBy: t.claimedBy,
        })),
      verifiedMemories: memories
        .filter(
          (m) =>
            m.verificationStatus === "verified" ||
            m.verificationStatus === "human_confirmed",
        )
        .map((m) => ({
          id: m.id,
          category: m.category,
          title: m.title,
          content: m.content,
        })),
      enabledSkills: allSkills
        .filter((s) => s.isEnabled)
        .map((s) => ({
          slug: s.slug,
          name: s.name,
          description: s.description,
        })),
      generatedAt: nowUtc(),
    };
  }

  // --- MCP JSON-RPC 2.0 Dispatcher ---

  async handleMcpRequest(rawPayload: {
    jsonrpc: "2.0";
    id?: string | number;
    method: "notifications/initialized";
    params?: Record<string, unknown>;
  }): Promise<null>;
  async handleMcpRequest(rawPayload: {
    jsonrpc: "2.0";
    id?: string | number;
    method: "initialize" | "ping" | "tools/list" | "tools/call";
    params?: Record<string, unknown>;
  }): Promise<McpJsonRpcResponse>;
  async handleMcpRequest(rawPayload: unknown): Promise<McpJsonRpcResponse | null>;
  async handleMcpRequest(
    rawPayload: unknown,
  ): Promise<McpJsonRpcResponse | null> {
    const parsed = mcpJsonRpcRequestSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32600,
          message: "Invalid JSON-RPC 2.0 request envelope",
        },
      };
    }

    const { id = null, method, params = {} } = parsed.data;

    try {
      if (method === "notifications/initialized") {
        return null;
      }

      if (method === "initialize") {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2024-11-05",
            serverInfo: { name: "mintaai-mcp", version: "0.5.0" },
            capabilities: { tools: {} },
          },
        };
      }

      if (method === "ping") {
        return {
          jsonrpc: "2.0",
          id,
          result: {},
        };
      }

      if (method === "tools/list") {
        return {
          jsonrpc: "2.0",
          id,
          result: { tools: MCP_TOOLS },
        };
      }

      if (method === "tools/call") {
        const toolName = String(params.name ?? "");
        const args = (params.arguments ?? {}) as Record<string, unknown>;
        const data = await this.dispatchMcpTool(toolName, args);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          },
        };
      }

      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Internal MCP execution error";
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: msg },
      };
    }
  }

  private async dispatchMcpTool(
    name: string,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    switch (name) {
      case "mintaai_list_projects":
        return { projects: await listProjects(this.db) };
      case "mintaai_get_next_task":
        return this.tasks.recommendNextTask(String(args.projectId ?? ""));
      case "mintaai_claim_task":
        return this.tasks.claimTask(String(args.taskId ?? ""), {
          owner: String(args.owner ?? "mcp-agent"),
        });
      case "mintaai_search_knowledge":
        return {
          results: await this.knowledge.searchKnowledge(
            String(args.query ?? ""),
            args.projectId ? String(args.projectId) : undefined,
          ),
        };
      case "mintaai_record_memory":
        return this.knowledge.createMemory({
          projectId: args.projectId ? String(args.projectId) : null,
          category: String(args.category ?? "domain_fact") as never,
          title: String(args.title ?? ""),
          content: String(args.content ?? ""),
          provenance: String(args.provenance ?? "mcp:agent"),
          verificationStatus: "agent_reported",
        });
      case "mintaai_record_evidence":
        return this.recordEvidence(String(args.projectId ?? ""), {
          taskId: args.taskId ? String(args.taskId) : null,
          kind: String(args.kind ?? "unit_test") as never,
          status: String(args.status ?? "passed") as never,
          command: args.command ? String(args.command) : null,
          summary: String(args.summary ?? ""),
          recordedBy: "mcp-agent",
        });
      case "mintaai_analyze_impact":
        return this.tasks.analyzeTaskImpact(String(args.taskId ?? ""));
      case "mintaai_get_project_context":
        return this.getProjectContextPacket(String(args.projectId ?? ""));
      case "mintaai_get_project": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        const repositories = await listRepositoriesByProjectRepo(
          this.db,
          project.id,
        );
        return { ...project, repositories };
      }
      case "mintaai_list_tasks": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        let status: TaskStatus | undefined;
        if (
          args.status !== undefined &&
          args.status !== null &&
          String(args.status).length > 0
        ) {
          const parsedStatus = taskStatusSchema.safeParse(args.status);
          if (!parsedStatus.success) {
            throw new CoreServiceError(
              "VALIDATION_ERROR",
              `Invalid task status "${String(args.status)}"`,
              400,
            );
          }
          status = parsedStatus.data;
        }
        const milestoneId =
          typeof args.milestoneId === "string" &&
          args.milestoneId.trim().length > 0
            ? args.milestoneId.trim()
            : undefined;
        const tasks = await this.tasks.listTasks(projectId, {
          ...(status ? { status } : {}),
          ...(milestoneId ? { milestoneId } : {}),
        });
        return { tasks };
      }
      case "mintaai_update_task_status": {
        const taskId = String(args.taskId ?? "");
        const parsedStatus = taskStatusSchema.safeParse(args.status);
        if (!parsedStatus.success) {
          throw new CoreServiceError(
            "VALIDATION_ERROR",
            `Invalid task status "${String(args.status ?? "")}"`,
            400,
          );
        }
        const existing = await this.tasks.getTaskById(taskId);
        if (!existing) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Task "${taskId}" was not found`,
            404,
          );
        }
        if (args.releaseClaim === true && existing.claimedBy !== null) {
          await this.tasks.releaseTask(taskId);
        }
        return this.tasks.updateTask(taskId, { status: parsedStatus.data });
      }
      case "mintaai_list_specifications": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        let docType: SpecDocType | undefined;
        if (
          args.docType !== undefined &&
          args.docType !== null &&
          String(args.docType).length > 0
        ) {
          const parsedDocType = specDocTypeSchema.safeParse(args.docType);
          if (!parsedDocType.success) {
            throw new CoreServiceError(
              "VALIDATION_ERROR",
              `Invalid specification docType "${String(args.docType)}"`,
              400,
            );
          }
          docType = parsedDocType.data;
        }
        let status: SpecDocStatus | undefined;
        if (
          args.status !== undefined &&
          args.status !== null &&
          String(args.status).length > 0
        ) {
          const parsedStatus = specDocStatusSchema.safeParse(args.status);
          if (!parsedStatus.success) {
            throw new CoreServiceError(
              "VALIDATION_ERROR",
              `Invalid specification status "${String(args.status)}"`,
              400,
            );
          }
          status = parsedStatus.data;
        }
        const rows = await listSpecificationsByProject(
          this.db,
          projectId,
          docType,
        );
        const specifications = status
          ? rows.filter((spec) => spec.status === status)
          : rows;
        return { specifications };
      }
      case "mintaai_get_handover_packet":
        return this.generateZedHandoverPacket(String(args.projectId ?? ""));
      case "mintaai_list_checkpoints": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        const checkpoints = await listCheckpointsByProject(this.db, projectId);
        return { checkpoints };
      }
      case "mintaai_record_checkpoint": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        const parsed = createCheckpointInputSchema.safeParse({
          code:
            typeof args.code === "string" && args.code.trim().length > 0
              ? args.code
              : undefined,
          phase: String(args.phase ?? ""),
          branch:
            typeof args.branch === "string" && args.branch.trim().length > 0
              ? args.branch
              : undefined,
          commitSha:
            typeof args.commitSha === "string" &&
            args.commitSha.trim().length > 0
              ? args.commitSha
              : undefined,
          summary: String(args.summary ?? ""),
          verificationStatus:
            typeof args.verificationStatus === "string" &&
            args.verificationStatus.trim().length > 0
              ? args.verificationStatus
              : undefined,
        });
        if (!parsed.success) {
          throw new CoreServiceError(
            "VALIDATION_ERROR",
            "Invalid checkpoint payload",
            400,
            { issues: parsed.error.issues },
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
        const checkpoint = await createCheckpointRow(this.db, {
          id: generateId("chk"),
          projectId,
          workflowRunId: parsed.data.workflowRunId ?? null,
          code,
          phase: parsed.data.phase,
          branch: parsed.data.branch ?? null,
          commitSha: parsed.data.commitSha ?? null,
          summary: parsed.data.summary,
          verificationStatus: parsed.data.verificationStatus,
        });
        await this.activity.record({
          projectId,
          actorType: "agent",
          action: "checkpoint.recorded",
          entityType: "checkpoint",
          entityId: checkpoint.id,
          summary: `Recorded checkpoint ${checkpoint.code} (${checkpoint.verificationStatus}): ${checkpoint.summary}`,
        });
        return checkpoint;
      }
      case "mintaai_list_memories": {
        const projectId =
          typeof args.projectId === "string" && args.projectId.trim().length > 0
            ? args.projectId.trim()
            : undefined;
        if (projectId) {
          const project = await getProjectByIdRepo(this.db, projectId);
          if (!project) {
            throw new CoreServiceError(
              "NOT_FOUND",
              `Project "${projectId}" was not found`,
              404,
            );
          }
        }
        let category: MemoryCategory | undefined;
        if (
          args.category !== undefined &&
          args.category !== null &&
          String(args.category).length > 0
        ) {
          const parsedCategory = memoryCategorySchema.safeParse(args.category);
          if (!parsedCategory.success) {
            throw new CoreServiceError(
              "VALIDATION_ERROR",
              `Invalid memory category "${String(args.category)}"`,
              400,
            );
          }
          category = parsedCategory.data;
        }
        const memories = await this.knowledge.listMemories({
          ...(projectId ? { projectId } : {}),
          ...(category ? { category } : {}),
        });
        return { memories };
      }
      case "mintaai_create_memory": {
        const projectId =
          typeof args.projectId === "string" && args.projectId.trim().length > 0
            ? args.projectId.trim()
            : null;
        if (projectId) {
          const project = await getProjectByIdRepo(this.db, projectId);
          if (!project) {
            throw new CoreServiceError(
              "NOT_FOUND",
              `Project "${projectId}" was not found`,
              404,
            );
          }
        }
        return this.knowledge.createMemory({
          projectId,
          category: String(args.category ?? "") as MemoryCategory,
          title: String(args.title ?? ""),
          content: String(args.content ?? ""),
          provenance:
            typeof args.provenance === "string" &&
            args.provenance.trim().length > 0
              ? args.provenance
              : "agent:mcp",
          verificationStatus: (typeof args.verificationStatus === "string" &&
          args.verificationStatus.trim().length > 0
            ? args.verificationStatus
            : "agent_reported") as
            | "unverified"
            | "agent_reported"
            | "verified"
            | "human_confirmed",
          sourceNotePath:
            typeof args.sourceNotePath === "string" &&
            args.sourceNotePath.trim().length > 0
              ? args.sourceNotePath
              : null,
        });
      }
      case "mintaai_list_workflows": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        const workflowRuns = await listWorkflowRunsByProject(
          this.db,
          projectId,
        );
        return { workflowRuns };
      }
      case "mintaai_create_workflow": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        const parsed = createWorkflowRunInputSchema.safeParse({
          title: String(args.title ?? ""),
          phase:
            typeof args.phase === "string" && args.phase.trim().length > 0
              ? args.phase
              : undefined,
          status:
            typeof args.status === "string" && args.status.trim().length > 0
              ? args.status
              : undefined,
          currentStep:
            typeof args.currentStep === "string" ? args.currentStep : null,
          resumeNotes:
            typeof args.resumeNotes === "string" ? args.resumeNotes : null,
        });
        if (!parsed.success) {
          throw new CoreServiceError(
            "VALIDATION_ERROR",
            "Invalid workflow run payload",
            400,
            { issues: parsed.error.issues },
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
          actorType: "agent",
          action: "workflow.started",
          entityType: "workflow_run",
          entityId: run.id,
          summary: `Started workflow run "${run.title}" (${run.phase})`,
        });
        return run;
      }
      case "mintaai_update_workflow": {
        const runId = String(args.runId ?? "");
        const existing = await getWorkflowRunById(this.db, runId);
        if (!existing) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Workflow run "${runId}" was not found`,
            404,
          );
        }
        const parsed = updateWorkflowRunInputSchema.safeParse({
          ...(typeof args.phase === "string" && args.phase.trim().length > 0
            ? { phase: args.phase }
            : {}),
          ...(typeof args.status === "string" && args.status.trim().length > 0
            ? { status: args.status }
            : {}),
          ...(args.currentStep !== undefined
            ? {
                currentStep:
                  args.currentStep === null ? null : String(args.currentStep),
              }
            : {}),
          ...(args.resumeNotes !== undefined
            ? {
                resumeNotes:
                  args.resumeNotes === null ? null : String(args.resumeNotes),
              }
            : {}),
        });
        if (!parsed.success) {
          throw new CoreServiceError(
            "VALIDATION_ERROR",
            "Invalid workflow update payload",
            400,
            { issues: parsed.error.issues },
          );
        }
        const updated = await updateWorkflowRunRow(this.db, runId, parsed.data);
        await this.activity.record({
          projectId: existing.projectId,
          actorType: "agent",
          action: "workflow.updated",
          entityType: "workflow_run",
          entityId: existing.id,
          summary: `Updated workflow "${existing.title}" -> status: ${updated!.status}`,
        });
        return updated!;
      }
      case "mintaai_create_task": {
        const projectId = String(args.projectId ?? "");
        const payload = {
          title: String(args.title ?? ""),
          ...(typeof args.code === "string" && args.code.trim().length > 0
            ? { code: args.code }
            : {}),
          ...(typeof args.description === "string"
            ? { description: args.description }
            : {}),
          ...(typeof args.milestoneId === "string" &&
          args.milestoneId.trim().length > 0
            ? { milestoneId: args.milestoneId }
            : {}),
          ...(typeof args.status === "string" && args.status.trim().length > 0
            ? { status: args.status }
            : {}),
          ...(typeof args.priority === "string" &&
          args.priority.trim().length > 0
            ? { priority: args.priority }
            : {}),
          ...(Array.isArray(args.acceptanceCriteria)
            ? {
                acceptanceCriteria: args.acceptanceCriteria.map((item) =>
                  String(item),
                ),
              }
            : {}),
        };
        return this.tasks.createTask(projectId, payload as CreateTaskInput);
      }
      case "mintaai_release_task": {
        const taskId = String(args.taskId ?? "");
        const owner =
          typeof args.owner === "string" && args.owner.trim().length > 0
            ? args.owner.trim()
            : undefined;
        return this.tasks.releaseTask(taskId, owner);
      }
      case "mintaai_list_evidence": {
        const projectId = String(args.projectId ?? "");
        const project = await getProjectByIdRepo(this.db, projectId);
        if (!project) {
          throw new CoreServiceError(
            "NOT_FOUND",
            `Project "${projectId}" was not found`,
            404,
          );
        }
        const evidence = await listEvidenceByProject(this.db, projectId);
        return { projectId, evidence };
      }
      case "mintaai_list_skills": {
        const projectId =
          typeof args.projectId === "string" && args.projectId.trim().length > 0
            ? args.projectId.trim()
            : undefined;
        if (projectId) {
          const project = await getProjectByIdRepo(this.db, projectId);
          if (!project) {
            throw new CoreServiceError(
              "NOT_FOUND",
              `Project "${projectId}" was not found`,
              404,
            );
          }
        }
        const skills = await this.listSkills(projectId);
        return { projectId: projectId ?? null, skills };
      }
      default:
        throw new CoreServiceError(
          "NOT_FOUND",
          `Unknown MCP tool "${name}"`,
          404,
        );
    }
  }
}

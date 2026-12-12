import { desc, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export type ProjectStatus = "active" | "paused" | "archived";
export type ActorType = "user" | "system" | "agent";
export type SettingScope = "global" | "ui" | "workspace" | "security";
export type AiProviderKind =
  | "openai_compatible"
  | "openai"
  | "anthropic"
  | "gemini"
  | "openrouter"
  | "ollama"
  | "lm_studio";
export type AiProviderTestStatus = "untested" | "ok" | "error";
export type SpecDocType =
  | "vision"
  | "prd"
  | "requirements"
  | "architecture"
  | "tech_spec"
  | "database"
  | "api"
  | "ui_ux"
  | "user_flows"
  | "roadmap"
  | "testing"
  | "security"
  | "deployment"
  | "adr";
export type SpecDocStatus = "draft" | "in_review" | "approved" | "superseded";
export type ChatMode =
  | "general"
  | "brainstorm"
  | "plan"
  | "research"
  | "architecture"
  | "requirements"
  | "review";
export type ChatMessageRole = "system" | "user" | "assistant";
export type MemoryCategory =
  | "architecture_decision"
  | "convention"
  | "constraint"
  | "troubleshooting"
  | "domain_fact"
  | "workflow_note"
  | "preference"
  | "lesson_learned"
  | "handover";
export type MemoryVerificationStatus =
  "unverified" | "agent_reported" | "verified" | "human_confirmed";

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    status: text("status").$type<ProjectStatus>().notNull().default("active"),
    localWorkspacePath: text("local_workspace_path"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    archivedAt: text("archived_at"),
  },
  (table) => [
    index("idx_projects_status").on(table.status),
    index("idx_projects_updated_at").on(desc(table.updatedAt)),
    check(
      "chk_projects_status",
      sql`${table.status} IN ('active', 'paused', 'archived')`,
    ),
  ],
);

export const projectRepositories = sqliteTable(
  "project_repositories",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    localPath: text("local_path").notNull(),
    defaultBranch: text("default_branch").notNull().default("main"),
    remoteUrl: text("remote_url"),
    isPrimary: integer("is_primary", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_project_repositories_project_path").on(
      table.projectId,
      table.localPath,
    ),
    index("idx_project_repositories_project_id").on(table.projectId),
    uniqueIndex("uq_project_repositories_primary")
      .on(table.projectId)
      .where(sql`${table.isPrimary} = 1`),
    check(
      "chk_project_repositories_is_primary",
      sql`${table.isPrimary} IN (0, 1)`,
    ),
  ],
);

export const activityLogs = sqliteTable(
  "activity_logs",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    actorType: text("actor_type").$type<ActorType>().notNull(),
    actorId: text("actor_id"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    metadataJson: text("metadata_json"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_activity_logs_project_created").on(
      table.projectId,
      desc(table.createdAt),
    ),
    index("idx_activity_logs_entity").on(table.entityType, table.entityId),
    index("idx_activity_logs_created_at").on(desc(table.createdAt)),
    check(
      "chk_activity_logs_actor_type",
      sql`${table.actorType} IN ('user', 'system', 'agent')`,
    ),
  ],
);

export const applicationSettings = sqliteTable(
  "application_settings",
  {
    key: text("key").primaryKey(),
    valueJson: text("value_json").notNull(),
    scope: text("scope").$type<SettingScope>().notNull().default("global"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_application_settings_scope").on(table.scope),
    check(
      "chk_application_settings_scope",
      sql`${table.scope} IN ('global', 'ui', 'workspace', 'security')`,
    ),
  ],
);

export type ProjectRow = typeof projects.$inferSelect;
export type NewProjectRow = typeof projects.$inferInsert;

export type ProjectRepositoryRow = typeof projectRepositories.$inferSelect;
export type NewProjectRepositoryRow = typeof projectRepositories.$inferInsert;

export type ActivityLogRow = typeof activityLogs.$inferSelect;
export type NewActivityLogRow = typeof activityLogs.$inferInsert;

export type ApplicationSettingRow = typeof applicationSettings.$inferSelect;
export type NewApplicationSettingRow = typeof applicationSettings.$inferInsert;

export const aiProviders = sqliteTable(
  "ai_providers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind")
      .$type<AiProviderKind>()
      .notNull()
      .default("openai_compatible"),
    baseUrl: text("base_url").notNull(),
    apiKey: text("api_key"),
    defaultModel: text("default_model").notNull(),
    isDefault: integer("is_default", { mode: "boolean" })
      .notNull()
      .default(false),
    isEnabled: integer("is_enabled", { mode: "boolean" })
      .notNull()
      .default(true),
    lastTestedAt: text("last_tested_at"),
    lastTestStatus: text("last_test_status")
      .$type<AiProviderTestStatus>()
      .notNull()
      .default("untested"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_ai_providers_is_default").on(table.isDefault),
    check("chk_ai_providers_is_default", sql`${table.isDefault} IN (0, 1)`),
    check("chk_ai_providers_is_enabled", sql`${table.isEnabled} IN (0, 1)`),
  ],
);

export const specifications = sqliteTable(
  "specifications",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    docType: text("doc_type").$type<SpecDocType>().notNull(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    version: integer("version").notNull().default(1),
    status: text("status").$type<SpecDocStatus>().notNull().default("draft"),
    contentMd: text("content_md").notNull(),
    filePath: text("file_path"),
    approvedAt: text("approved_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_specifications_project_id").on(table.projectId),
    index("idx_specifications_project_type").on(table.projectId, table.docType),
    uniqueIndex("uq_specifications_project_slug_version").on(
      table.projectId,
      table.slug,
      table.version,
    ),
  ],
);

export const chatThreads = sqliteTable(
  "chat_threads",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id").references(() => projects.id, {
      onDelete: "cascade",
    }),
    providerId: text("provider_id").references(() => aiProviders.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    mode: text("mode").$type<ChatMode>().notNull().default("general"),
    modelOverride: text("model_override"),
    archivedAt: text("archived_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_chat_threads_project_id").on(table.projectId),
    index("idx_chat_threads_updated_at").on(desc(table.updatedAt)),
  ],
);

export const chatMessages = sqliteTable(
  "chat_messages",
  {
    id: text("id").primaryKey(),
    threadId: text("thread_id")
      .notNull()
      .references(() => chatThreads.id, { onDelete: "cascade" }),
    role: text("role").$type<ChatMessageRole>().notNull(),
    content: text("content").notNull(),
    contextSourcesJson: text("context_sources_json"),
    modelUsed: text("model_used"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_chat_messages_thread_created").on(
      table.threadId,
      table.createdAt,
    ),
  ],
);

export type AiProviderRow = typeof aiProviders.$inferSelect;
export type NewAiProviderRow = typeof aiProviders.$inferInsert;

export type SpecificationRow = typeof specifications.$inferSelect;
export type NewSpecificationRow = typeof specifications.$inferInsert;

export type ChatThreadRow = typeof chatThreads.$inferSelect;
export type NewChatThreadRow = typeof chatThreads.$inferInsert;

export type ChatMessageRow = typeof chatMessages.$inferSelect;
export type NewChatMessageRow = typeof chatMessages.$inferInsert;

export const obsidianVaultMappings = sqliteTable(
  "obsidian_vault_mappings",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .unique()
      .references(() => projects.id, { onDelete: "cascade" }),
    vaultName: text("vault_name").notNull(),
    vaultRootPath: text("vault_root_path").notNull(),
    projectSubfolder: text("project_subfolder").notNull().default(""),
    autoIndex: integer("auto_index", { mode: "boolean" })
      .notNull()
      .default(true),
    lastSyncedAt: text("last_synced_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_vault_mappings_project_id").on(table.projectId),
    check("chk_vault_mappings_auto_index", sql`${table.autoIndex} IN (0, 1)`),
  ],
);

export const knowledgeNotes = sqliteTable(
  "knowledge_notes",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    vaultMappingId: text("vault_mapping_id")
      .notNull()
      .references(() => obsidianVaultMappings.id, { onDelete: "cascade" }),
    relativePath: text("relative_path").notNull(),
    title: text("title").notNull(),
    frontmatterJson: text("frontmatter_json"),
    tagsJson: text("tags_json").notNull().default("[]"),
    wikilinksJson: text("wikilinks_json").notNull().default("[]"),
    contentMd: text("content_md").notNull(),
    contentHash: text("content_hash").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_knowledge_notes_project_path").on(
      table.projectId,
      table.relativePath,
    ),
    index("idx_knowledge_notes_project_id").on(table.projectId),
  ],
);

export const memoryItems = sqliteTable(
  "memory_items",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id").references(() => projects.id, {
      onDelete: "cascade",
    }),
    category: text("category").$type<MemoryCategory>().notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    provenance: text("provenance").notNull().default("user:manual"),
    verificationStatus: text("verification_status")
      .$type<MemoryVerificationStatus>()
      .notNull()
      .default("unverified"),
    sourceNotePath: text("source_note_path"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_memory_items_project_category").on(
      table.projectId,
      table.category,
    ),
    index("idx_memory_items_updated_at").on(desc(table.updatedAt)),
  ],
);

export type ObsidianVaultMappingRow = typeof obsidianVaultMappings.$inferSelect;
export type KnowledgeNoteRow = typeof knowledgeNotes.$inferSelect;
export type MemoryItemRow = typeof memoryItems.$inferSelect;

export type MilestoneStatus = "planned" | "active" | "completed" | "archived";
export type TaskStatus =
  | "backlog"
  | "ready"
  | "in_progress"
  | "in_review"
  | "blocked"
  | "done"
  | "cancelled";
export type TaskPriority = "critical" | "high" | "medium" | "low";

export const milestones = sqliteTable(
  "milestones",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status")
      .$type<MilestoneStatus>()
      .notNull()
      .default("planned"),
    sortOrder: integer("sort_order").notNull().default(0),
    targetDate: text("target_date"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_milestones_project_order").on(table.projectId, table.sortOrder),
  ],
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    milestoneId: text("milestone_id").references(() => milestones.id, {
      onDelete: "set null",
    }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status").$type<TaskStatus>().notNull().default("backlog"),
    priority: text("priority")
      .$type<TaskPriority>()
      .notNull()
      .default("medium"),
    acceptanceCriteriaJson: text("acceptance_criteria_json")
      .notNull()
      .default("[]"),
    claimedBy: text("claimed_by"),
    claimedAt: text("claimed_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_tasks_project_status").on(table.projectId, table.status),
    index("idx_tasks_milestone_id").on(table.milestoneId),
    uniqueIndex("uq_tasks_project_code").on(table.projectId, table.code),
  ],
);

export const taskDependencies = sqliteTable(
  "task_dependencies",
  {
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    dependsOnTaskId: text("depends_on_task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.dependsOnTaskId] }),
    index("idx_task_deps_depends_on").on(table.dependsOnTaskId),
  ],
);

export type MilestoneRow = typeof milestones.$inferSelect;
export type TaskRow = typeof tasks.$inferSelect;
export type TaskDependencyRow = typeof taskDependencies.$inferSelect;

export type AgentSessionStatus =
  "idle" | "running" | "blocked" | "completed" | "failed";
export type AgentClientType = "zed" | "mcp" | "web" | "cli" | "subagent";
export type EvidenceKind =
  | "lint"
  | "typecheck"
  | "unit_test"
  | "integration_test"
  | "e2e_test"
  | "build"
  | "security_check"
  | "manual_review";
export type EvidenceStatus = "passed" | "failed" | "skipped";

export const agentSessions = sqliteTable(
  "agent_sessions",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id").references(() => projects.id, {
      onDelete: "cascade",
    }),
    agentName: text("agent_name").notNull(),
    role: text("role").notNull().default("developer"),
    clientType: text("client_type")
      .$type<AgentClientType>()
      .notNull()
      .default("zed"),
    status: text("status")
      .$type<AgentSessionStatus>()
      .notNull()
      .default("running"),
    currentTaskId: text("current_task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    summary: text("summary"),
    startedAt: text("started_at").notNull(),
    lastHeartbeatAt: text("last_heartbeat_at").notNull(),
    endedAt: text("ended_at"),
  },
  (table) => [
    index("idx_agent_sessions_project_status").on(
      table.projectId,
      table.status,
    ),
    index("idx_agent_sessions_heartbeat").on(desc(table.lastHeartbeatAt)),
  ],
);

export const skills = sqliteTable(
  "skills",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id").references(() => projects.id, {
      onDelete: "cascade",
    }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    instructionsMd: text("instructions_md").notNull(),
    tagsJson: text("tags_json").notNull().default("[]"),
    isEnabled: integer("is_enabled", { mode: "boolean" })
      .notNull()
      .default(true),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_skills_slug").on(table.slug),
    index("idx_skills_project_id").on(table.projectId),
    check("chk_skills_is_enabled", sql`${table.isEnabled} IN (0, 1)`),
  ],
);

export const verificationEvidence = sqliteTable(
  "verification_evidence",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    taskId: text("task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    kind: text("kind").$type<EvidenceKind>().notNull(),
    status: text("status").$type<EvidenceStatus>().notNull(),
    command: text("command"),
    summary: text("summary").notNull(),
    outputExcerpt: text("output_excerpt"),
    recordedBy: text("recorded_by").notNull().default("lead-agent"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_evidence_project_created").on(
      table.projectId,
      desc(table.createdAt),
    ),
    index("idx_evidence_task_id").on(table.taskId),
  ],
);

export type AgentSessionRow = typeof agentSessions.$inferSelect;
export type SkillRow = typeof skills.$inferSelect;
export type VerificationEvidenceRow = typeof verificationEvidence.$inferSelect;

export type WorkflowRunStatus =
  "active" | "paused" | "blocked" | "completed" | "cancelled";
export type CheckpointVerificationStatus =
  "verified" | "partial" | "unverified";

export const workflowRuns = sqliteTable(
  "workflow_runs",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    phase: text("phase").notNull().default("phase-6"),
    status: text("status")
      .$type<WorkflowRunStatus>()
      .notNull()
      .default("active"),
    currentStep: text("current_step"),
    resumeNotes: text("resume_notes"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_workflow_runs_project_updated").on(
      table.projectId,
      desc(table.updatedAt),
    ),
  ],
);

export const checkpoints = sqliteTable(
  "checkpoints",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    workflowRunId: text("workflow_run_id").references(() => workflowRuns.id, {
      onDelete: "set null",
    }),
    code: text("code").notNull(),
    phase: text("phase").notNull(),
    branch: text("branch"),
    commitSha: text("commit_sha"),
    summary: text("summary").notNull(),
    verificationStatus: text("verification_status")
      .$type<CheckpointVerificationStatus>()
      .notNull()
      .default("verified"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_checkpoints_project_created").on(
      table.projectId,
      desc(table.createdAt),
    ),
    uniqueIndex("uq_checkpoints_project_code").on(table.projectId, table.code),
  ],
);

export type WorkflowRunRow = typeof workflowRuns.$inferSelect;
export type CheckpointRow = typeof checkpoints.$inferSelect;

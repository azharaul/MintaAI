import {
  addTaskDependencyRow,
  createMilestoneRow,
  createTaskRow,
  deleteMilestoneRow,
  deleteTaskRow,
  getMilestoneById,
  getProjectById as getProjectByIdRepo,
  getTaskById as getTaskByIdRepo,
  listDependenciesForTasks,
  listMilestonesByProject,
  listTasksByProject,
  removeTaskDependencyRow,
  updateMilestoneRow,
  updateTaskRow,
  type AppDatabase,
  type TaskRow,
} from "@mintaai/database";
import {
  addTaskDependencyInputSchema,
  claimTaskInputSchema,
  createMilestoneInputSchema,
  createTaskInputSchema,
  generateId,
  nowUtc,
  scoreTaskForRecommendation,
  updateMilestoneInputSchema,
  updateTaskInputSchema,
  wouldCreateDependencyCycle,
  type CreateMilestoneInput,
  type CreateTaskInput,
  type Milestone,
  type TaskRecommendation,
  type TaskStatus,
  type TaskWithDependencies,
  type UpdateMilestoneInput,
  type UpdateTaskInput,
} from "@mintaai/shared";
import { ActivityService } from "./activity.service";
import { CoreServiceError } from "./errors";

function safeParseCriteria(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export class TaskService {
  private readonly activity: ActivityService;

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
  ) {
    this.activity = activityService ?? new ActivityService(db);
  }

  // --- Milestones ---

  async listMilestones(projectId: string): Promise<Milestone[]> {
    return listMilestonesByProject(this.db, projectId);
  }

  async createMilestone(
    projectId: string,
    input: CreateMilestoneInput,
  ): Promise<Milestone> {
    const parsed = createMilestoneInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid milestone payload",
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

    const created = await createMilestoneRow(this.db, {
      id: generateId("mls"),
      projectId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: parsed.data.status,
      sortOrder: parsed.data.sortOrder,
      targetDate: parsed.data.targetDate ?? null,
    });

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "milestone.created",
      entityType: "milestone",
      entityId: created.id,
      summary: `Created milestone "${created.title}"`,
    });

    return created;
  }

  async updateMilestone(
    id: string,
    input: UpdateMilestoneInput,
  ): Promise<Milestone> {
    const parsed = updateMilestoneInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid milestone update payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const existing = await getMilestoneById(this.db, id);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Milestone "${id}" was not found`,
        404,
      );
    }

    const updated = await updateMilestoneRow(this.db, id, parsed.data);
    if (!updated) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Milestone "${id}" was not found`,
        404,
      );
    }

    return updated;
  }

  async deleteMilestone(id: string): Promise<void> {
    const existing = await getMilestoneById(this.db, id);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Milestone "${id}" was not found`,
        404,
      );
    }
    await deleteMilestoneRow(this.db, id);
  }

  // --- Tasks ---

  private async hydrateTasks(
    projectId: string,
    rows: TaskRow[],
  ): Promise<TaskWithDependencies[]> {
    const allProjectTasks = await listTasksByProject(this.db, projectId);
    const statusById = new Map(allProjectTasks.map((t) => [t.id, t.status]));
    const allIds = allProjectTasks.map((t) => t.id);
    const deps = await listDependenciesForTasks(this.db, allIds);

    const depsByTask = new Map<string, string[]>();
    for (const d of deps) {
      const list = depsByTask.get(d.taskId) ?? [];
      list.push(d.dependsOnTaskId);
      depsByTask.set(d.taskId, list);
    }

    return rows.map((row) => {
      const dependsOn = depsByTask.get(row.id) ?? [];
      const blockedBy = dependsOn.filter(
        (depId) => statusById.get(depId) !== "done",
      );
      return {
        ...row,
        acceptanceCriteria: safeParseCriteria(row.acceptanceCriteriaJson),
        dependsOn,
        blockedBy,
      };
    });
  }

  async listTasks(
    projectId: string,
    options: { status?: TaskStatus; milestoneId?: string } = {},
  ): Promise<TaskWithDependencies[]> {
    const rows = await listTasksByProject(this.db, projectId, options);
    return this.hydrateTasks(projectId, rows);
  }

  async getTaskById(taskId: string): Promise<TaskWithDependencies | null> {
    const row = await getTaskByIdRepo(this.db, taskId);
    if (!row) return null;
    const [hydrated] = await this.hydrateTasks(row.projectId, [row]);
    return hydrated ?? null;
  }

  async createTask(
    projectId: string,
    input: CreateTaskInput,
  ): Promise<TaskWithDependencies> {
    const parsed = createTaskInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid task payload",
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

    if (parsed.data.milestoneId) {
      const ms = await getMilestoneById(this.db, parsed.data.milestoneId);
      if (!ms || ms.projectId !== projectId) {
        throw new CoreServiceError(
          "VALIDATION_ERROR",
          "Milestone does not exist in this project",
          400,
        );
      }
    }

    const existing = await listTasksByProject(this.db, projectId);
    let code = parsed.data.code?.toUpperCase();
    if (!code) {
      const existingCodes = new Set(existing.map((t) => t.code.toUpperCase()));
      let seq = existing.length + 1;
      while (existingCodes.has(`TSK-${String(seq).padStart(3, "0")}`)) {
        seq += 1;
      }
      code = `TSK-${String(seq).padStart(3, "0")}`;
    }

    const created = await createTaskRow(this.db, {
      id: generateId("tsk"),
      projectId,
      milestoneId: parsed.data.milestoneId ?? null,
      code,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: parsed.data.status,
      priority: parsed.data.priority,
      acceptanceCriteriaJson: JSON.stringify(parsed.data.acceptanceCriteria),
    });

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "task.created",
      entityType: "task",
      entityId: created.id,
      summary: `Created task ${created.code}: "${created.title}" (${created.priority})`,
    });

    const [hydrated] = await this.hydrateTasks(projectId, [created]);
    return hydrated!;
  }

  async updateTask(
    taskId: string,
    input: UpdateTaskInput,
  ): Promise<TaskWithDependencies> {
    const parsed = updateTaskInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid task update payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const existing = await getTaskByIdRepo(this.db, taskId);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Task "${taskId}" was not found`,
        404,
      );
    }

    const patch: Parameters<typeof updateTaskRow>[2] = {};
    if (parsed.data.milestoneId !== undefined)
      patch.milestoneId = parsed.data.milestoneId;
    if (parsed.data.title !== undefined) patch.title = parsed.data.title;
    if (parsed.data.description !== undefined)
      patch.description = parsed.data.description;
    if (parsed.data.status !== undefined) patch.status = parsed.data.status;
    if (parsed.data.priority !== undefined)
      patch.priority = parsed.data.priority;
    if (parsed.data.acceptanceCriteria !== undefined) {
      patch.acceptanceCriteriaJson = JSON.stringify(
        parsed.data.acceptanceCriteria,
      );
    }

    const updated = await updateTaskRow(this.db, taskId, patch);
    if (!updated) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Task "${taskId}" was not found`,
        404,
      );
    }

    await this.activity.record({
      projectId: updated.projectId,
      actorType: "user",
      action: "task.updated",
      entityType: "task",
      entityId: updated.id,
      summary: `Updated task ${updated.code} (status: ${updated.status}, priority: ${updated.priority})`,
    });

    const [hydrated] = await this.hydrateTasks(updated.projectId, [updated]);
    return hydrated!;
  }

  async deleteTask(taskId: string): Promise<void> {
    const existing = await getTaskByIdRepo(this.db, taskId);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Task "${taskId}" was not found`,
        404,
      );
    }
    await deleteTaskRow(this.db, taskId);
    await this.activity.record({
      projectId: existing.projectId,
      actorType: "user",
      action: "task.deleted",
      entityType: "task",
      entityId: existing.id,
      summary: `Deleted task ${existing.code}: "${existing.title}"`,
    });
  }

  // --- Single-Owner Claim & Release ---

  async claimTask(
    taskId: string,
    ownerInput: { owner: string },
  ): Promise<TaskWithDependencies> {
    const parsed = claimTaskInputSchema.safeParse(ownerInput);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Owner is required to claim a task",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const task = await this.getTaskById(taskId);
    if (!task) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Task "${taskId}" was not found`,
        404,
      );
    }

    if (task.status === "done" || task.status === "cancelled") {
      throw new CoreServiceError(
        "CONFLICT",
        `Cannot claim task ${task.code} because it is already ${task.status}`,
        409,
      );
    }

    if (task.claimedBy && task.claimedBy !== parsed.data.owner) {
      throw new CoreServiceError(
        "CONFLICT",
        `Task ${task.code} is already claimed by "${task.claimedBy}"`,
        409,
      );
    }

    if (task.blockedBy.length > 0) {
      throw new CoreServiceError(
        "CONFLICT",
        `Task ${task.code} is blocked by ${task.blockedBy.length} incomplete dependency task(s)`,
        409,
      );
    }

    const nextStatus: TaskStatus =
      task.status === "backlog" || task.status === "ready"
        ? "in_progress"
        : task.status;

    const updated = await updateTaskRow(this.db, taskId, {
      claimedBy: parsed.data.owner,
      claimedAt: nowUtc(),
      status: nextStatus,
    });

    await this.activity.record({
      projectId: task.projectId,
      actorType: "agent",
      action: "task.claimed",
      entityType: "task",
      entityId: task.id,
      summary: `${parsed.data.owner} claimed task ${task.code}`,
    });

    const [hydrated] = await this.hydrateTasks(task.projectId, [updated!]);
    return hydrated!;
  }

  async releaseTask(
    taskId: string,
    owner?: string,
  ): Promise<TaskWithDependencies> {
    const existing = await getTaskByIdRepo(this.db, taskId);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Task "${taskId}" was not found`,
        404,
      );
    }

    if (owner && existing.claimedBy && existing.claimedBy !== owner) {
      throw new CoreServiceError(
        "CONFLICT",
        `Task ${existing.code} is claimed by "${existing.claimedBy}", not "${owner}"`,
        409,
      );
    }

    const nextStatus: TaskStatus =
      existing.status === "in_progress" ? "ready" : existing.status;

    const updated = await updateTaskRow(this.db, taskId, {
      claimedBy: null,
      claimedAt: null,
      status: nextStatus,
    });

    await this.activity.record({
      projectId: existing.projectId,
      actorType: "user",
      action: "task.released",
      entityType: "task",
      entityId: existing.id,
      summary: `Released claim on task ${existing.code}`,
    });

    const [hydrated] = await this.hydrateTasks(existing.projectId, [updated!]);
    return hydrated!;
  }

  // --- DAG Dependencies ---

  async addDependency(
    taskId: string,
    input: { dependsOnTaskId: string },
  ): Promise<TaskWithDependencies> {
    const parsed = addTaskDependencyInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "dependsOnTaskId is required",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const task = await getTaskByIdRepo(this.db, taskId);
    const depTask = await getTaskByIdRepo(this.db, parsed.data.dependsOnTaskId);
    if (!task || !depTask) {
      throw new CoreServiceError(
        "NOT_FOUND",
        "Task or dependency task was not found",
        404,
      );
    }

    if (task.projectId !== depTask.projectId) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Dependencies must belong to the same project",
        400,
      );
    }

    const allProjectTasks = await listTasksByProject(this.db, task.projectId);
    const existingEdges = await listDependenciesForTasks(
      this.db,
      allProjectTasks.map((t) => t.id),
    );

    if (wouldCreateDependencyCycle(existingEdges, taskId, depTask.id)) {
      throw new CoreServiceError(
        "DEPENDENCY_CYCLE",
        `Adding dependency ${task.code} -> ${depTask.code} would create a dependency cycle`,
        409,
      );
    }

    await addTaskDependencyRow(this.db, taskId, depTask.id);
    const refreshed = await this.getTaskById(taskId);
    return refreshed!;
  }

  async removeDependency(
    taskId: string,
    dependsOnTaskId: string,
  ): Promise<TaskWithDependencies> {
    const existing = await getTaskByIdRepo(this.db, taskId);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Task "${taskId}" was not found`,
        404,
      );
    }
    await removeTaskDependencyRow(this.db, taskId, dependsOnTaskId);
    const refreshed = await this.getTaskById(taskId);
    return refreshed!;
  }

  // --- Deterministic Next-Task Recommendation ---

  async recommendNextTask(projectId: string): Promise<TaskRecommendation> {
    const [allTasks, allMilestones] = await Promise.all([
      this.listTasks(projectId),
      this.listMilestones(projectId),
    ]);
    const milestoneById = new Map(allMilestones.map((m) => [m.id, m]));

    const openTasks = allTasks.filter(
      (t) => t.status === "ready" || t.status === "backlog",
    );
    const blockedCount = openTasks.filter((t) => t.blockedBy.length > 0).length;
    const eligible = openTasks.filter(
      (t) => t.blockedBy.length === 0 && !t.claimedBy,
    );

    if (eligible.length === 0) {
      return {
        task: null,
        score: 0,
        reasons: [],
        eligibleCount: 0,
        blockedCount,
      };
    }

    const ranked = eligible
      .map((t) => {
        const ms = t.milestoneId
          ? (milestoneById.get(t.milestoneId) ?? null)
          : null;
        const { score, reasons } = scoreTaskForRecommendation(t, ms);
        return { task: t, score, reasons };
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.task.createdAt !== b.task.createdAt) {
          return a.task.createdAt.localeCompare(b.task.createdAt);
        }
        return a.task.code.localeCompare(b.task.code);
      });

    const winner = ranked[0]!;
    return {
      task: winner.task,
      score: winner.score,
      reasons: winner.reasons,
      eligibleCount: eligible.length,
      blockedCount,
    };
  }

  // --- Change-Impact Analysis (DAG Reverse Traversal) ---

  async analyzeTaskImpact(taskId: string): Promise<{
    taskId: string;
    taskCode: string;
    taskTitle: string;
    status: TaskStatus;
    priority: string;
    upstreamBlockers: Array<{
      id: string;
      code: string;
      title: string;
      status: TaskStatus;
    }>;
    directDependents: Array<{
      id: string;
      code: string;
      title: string;
      status: TaskStatus;
    }>;
    transitiveDependents: Array<{
      id: string;
      code: string;
      title: string;
      status: TaskStatus;
      depth: number;
    }>;
    impactLevel: "low" | "medium" | "high";
  }> {
    const target = await this.getTaskById(taskId);
    if (!target) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Task "${taskId}" was not found`,
        404,
      );
    }

    const allTasks = await this.listTasks(target.projectId);
    const byId = new Map(allTasks.map((t) => [t.id, t]));

    // Build reverse adjacency: prereqId -> list of tasks that depend on prereqId
    const reverseAdj = new Map<string, string[]>();
    for (const t of allTasks) {
      for (const prereqId of t.dependsOn) {
        const list = reverseAdj.get(prereqId) ?? [];
        list.push(t.id);
        reverseAdj.set(prereqId, list);
      }
    }

    const upstreamBlockers = target.blockedBy
      .map((id) => byId.get(id))
      .filter((t): t is TaskWithDependencies => Boolean(t))
      .map((t) => ({
        id: t.id,
        code: t.code,
        title: t.title,
        status: t.status,
      }));

    const directIds = reverseAdj.get(target.id) ?? [];
    const directDependents = directIds
      .map((id) => byId.get(id))
      .filter((t): t is TaskWithDependencies => Boolean(t))
      .map((t) => ({
        id: t.id,
        code: t.code,
        title: t.title,
        status: t.status,
      }));

    // BFS for all transitive downstream dependents
    const visited = new Set<string>([target.id]);
    const queue: Array<{ id: string; depth: number }> = directIds.map((id) => ({
      id,
      depth: 1,
    }));
    const transitiveDependents: Array<{
      id: string;
      code: string;
      title: string;
      status: TaskStatus;
      depth: number;
    }> = [];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current.id)) continue;
      visited.add(current.id);
      const node = byId.get(current.id);
      if (node) {
        transitiveDependents.push({
          id: node.id,
          code: node.code,
          title: node.title,
          status: node.status,
          depth: current.depth,
        });
      }
      for (const nextId of reverseAdj.get(current.id) ?? []) {
        if (!visited.has(nextId)) {
          queue.push({ id: nextId, depth: current.depth + 1 });
        }
      }
    }

    const impactLevel: "low" | "medium" | "high" =
      transitiveDependents.length >= 3 ||
      (transitiveDependents.length >= 1 && target.priority === "critical")
        ? "high"
        : transitiveDependents.length >= 1
          ? "medium"
          : "low";

    return {
      taskId: target.id,
      taskCode: target.code,
      taskTitle: target.title,
      status: target.status,
      priority: target.priority,
      upstreamBlockers,
      directDependents,
      transitiveDependents,
      impactLevel,
    };
  }
}

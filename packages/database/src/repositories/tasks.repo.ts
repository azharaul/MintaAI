import { and, asc, eq, inArray } from "drizzle-orm";
import { nowUtc } from "@mintaai/shared";
import type { AppDatabase } from "../client";
import {
  milestones,
  taskDependencies,
  tasks,
  type MilestoneRow,
  type MilestoneStatus,
  type TaskDependencyRow,
  type TaskPriority,
  type TaskRow,
  type TaskStatus,
} from "../schema";

// --- Milestones ---

export async function listMilestonesByProject(
  db: AppDatabase,
  projectId: string,
): Promise<MilestoneRow[]> {
  return db
    .select()
    .from(milestones)
    .where(eq(milestones.projectId, projectId))
    .orderBy(asc(milestones.sortOrder), asc(milestones.createdAt));
}

export async function getMilestoneById(
  db: AppDatabase,
  id: string,
): Promise<MilestoneRow | null> {
  const rows = await db
    .select()
    .from(milestones)
    .where(eq(milestones.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createMilestoneRow(
  db: AppDatabase,
  input: {
    id: string;
    projectId: string;
    title: string;
    description: string | null;
    status: MilestoneStatus;
    sortOrder: number;
    targetDate: string | null;
  },
): Promise<MilestoneRow> {
  const now = nowUtc();
  const row: MilestoneRow = {
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(milestones).values(row);
  return row;
}

export async function updateMilestoneRow(
  db: AppDatabase,
  id: string,
  patch: Partial<{
    title: string;
    description: string | null;
    status: MilestoneStatus;
    sortOrder: number;
    targetDate: string | null;
  }>,
): Promise<MilestoneRow | null> {
  const updatedAt = nowUtc();
  await db
    .update(milestones)
    .set({ ...patch, updatedAt })
    .where(eq(milestones.id, id));
  return getMilestoneById(db, id);
}

export async function deleteMilestoneRow(
  db: AppDatabase,
  id: string,
): Promise<void> {
  await db.delete(milestones).where(eq(milestones.id, id));
}

// --- Tasks ---

export async function listTasksByProject(
  db: AppDatabase,
  projectId: string,
  options: { status?: TaskStatus; milestoneId?: string } = {},
): Promise<TaskRow[]> {
  const conditions = [eq(tasks.projectId, projectId)];
  if (options.status) {
    conditions.push(eq(tasks.status, options.status));
  }
  if (options.milestoneId) {
    conditions.push(eq(tasks.milestoneId, options.milestoneId));
  }
  return db
    .select()
    .from(tasks)
    .where(and(...conditions))
    .orderBy(asc(tasks.createdAt));
}

export async function getTaskById(
  db: AppDatabase,
  id: string,
): Promise<TaskRow | null> {
  const rows = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function createTaskRow(
  db: AppDatabase,
  input: {
    id: string;
    projectId: string;
    milestoneId: string | null;
    code: string;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    acceptanceCriteriaJson: string;
  },
): Promise<TaskRow> {
  const now = nowUtc();
  const row: TaskRow = {
    ...input,
    claimedBy: null,
    claimedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(tasks).values(row);
  return row;
}

export async function updateTaskRow(
  db: AppDatabase,
  id: string,
  patch: Partial<{
    milestoneId: string | null;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    acceptanceCriteriaJson: string;
    claimedBy: string | null;
    claimedAt: string | null;
  }>,
): Promise<TaskRow | null> {
  const updatedAt = nowUtc();
  await db
    .update(tasks)
    .set({ ...patch, updatedAt })
    .where(eq(tasks.id, id));
  return getTaskById(db, id);
}

export async function deleteTaskRow(
  db: AppDatabase,
  id: string,
): Promise<void> {
  await db.delete(tasks).where(eq(tasks.id, id));
}

// --- Dependencies ---

export async function listDependenciesForTasks(
  db: AppDatabase,
  taskIds: string[],
): Promise<TaskDependencyRow[]> {
  if (taskIds.length === 0) return [];
  return db
    .select()
    .from(taskDependencies)
    .where(inArray(taskDependencies.taskId, taskIds));
}

export async function addTaskDependencyRow(
  db: AppDatabase,
  taskId: string,
  dependsOnTaskId: string,
): Promise<TaskDependencyRow> {
  const row: TaskDependencyRow = {
    taskId,
    dependsOnTaskId,
    createdAt: nowUtc(),
  };
  await db.insert(taskDependencies).values(row).onConflictDoNothing();
  return row;
}

export async function removeTaskDependencyRow(
  db: AppDatabase,
  taskId: string,
  dependsOnTaskId: string,
): Promise<void> {
  await db
    .delete(taskDependencies)
    .where(
      and(
        eq(taskDependencies.taskId, taskId),
        eq(taskDependencies.dependsOnTaskId, dependsOnTaskId),
      ),
    );
}

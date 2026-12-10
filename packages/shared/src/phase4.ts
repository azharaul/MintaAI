import { z } from 'zod';

// --- Phase 4: Task & Roadmap Management (Module D) ---

export const milestoneStatusSchema = z.enum([
  'planned',
  'active',
  'completed',
  'archived',
]);
export type MilestoneStatus = z.infer<typeof milestoneStatusSchema>;

export const milestoneSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().nullable(),
  status: milestoneStatusSchema,
  sortOrder: z.number().int(),
  targetDate: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Milestone = z.infer<typeof milestoneSchema>;

export const createMilestoneInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).optional().nullable(),
  status: milestoneStatusSchema.default('planned'),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  targetDate: z.string().trim().max(40).optional().nullable(),
});
export type CreateMilestoneInput = z.infer<typeof createMilestoneInputSchema>;

export const updateMilestoneInputSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(4000).optional().nullable(),
  status: milestoneStatusSchema.optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  targetDate: z.string().trim().max(40).optional().nullable(),
});
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneInputSchema>;

export const taskStatusSchema = z.enum([
  'backlog',
  'ready',
  'in_progress',
  'in_review',
  'blocked',
  'done',
  'cancelled',
]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const taskPrioritySchema = z.enum(['critical', 'high', 'medium', 'low']);
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export const taskSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  milestoneId: z.string().nullable(),
  code: z.string(),
  title: z.string().min(1).max(240),
  description: z.string().nullable(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  acceptanceCriteriaJson: z.string(),
  claimedBy: z.string().nullable(),
  claimedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Task = z.infer<typeof taskSchema>;

export const taskDependencySchema = z.object({
  taskId: z.string(),
  dependsOnTaskId: z.string(),
  createdAt: z.string(),
});
export type TaskDependency = z.infer<typeof taskDependencySchema>;

export const createTaskInputSchema = z.object({
  milestoneId: z.string().trim().min(1).optional().nullable(),
  code: z.string().trim().min(1).max(40).optional(),
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(10000).optional().nullable(),
  status: taskStatusSchema.default('backlog'),
  priority: taskPrioritySchema.default('medium'),
  acceptanceCriteria: z.array(z.string().trim().min(1).max(500)).max(50).default([]),
});
export type CreateTaskInput = z.infer<typeof createTaskInputSchema>;

export const updateTaskInputSchema = z.object({
  milestoneId: z.string().trim().min(1).optional().nullable(),
  title: z.string().trim().min(1).max(240).optional(),
  description: z.string().trim().max(10000).optional().nullable(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  acceptanceCriteria: z.array(z.string().trim().min(1).max(500)).max(50).optional(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskInputSchema>;

export const claimTaskInputSchema = z.object({
  owner: z.string().trim().min(1).max(120),
});
export type ClaimTaskInput = z.infer<typeof claimTaskInputSchema>;

export const addTaskDependencyInputSchema = z.object({
  dependsOnTaskId: z.string().trim().min(1),
});
export type AddTaskDependencyInput = z.infer<typeof addTaskDependencyInputSchema>;

export interface TaskWithDependencies extends Task {
  acceptanceCriteria: string[];
  dependsOn: string[];
  blockedBy: string[];
}

export interface TaskRecommendation {
  task: TaskWithDependencies | null;
  score: number;
  reasons: string[];
  eligibleCount: number;
  blockedCount: number;
}

/**
 * Checks whether adding an edge `taskId -> dependsOnTaskId` (meaning `taskId` depends on
 * `dependsOnTaskId`) introduces a cycle in the dependency DAG.
 * A cycle occurs iff `taskId === dependsOnTaskId` or `taskId` is reachable from `dependsOnTaskId`.
 */
export function wouldCreateDependencyCycle(
  existingEdges: ReadonlyArray<{ taskId: string; dependsOnTaskId: string }>,
  taskId: string,
  dependsOnTaskId: string,
): boolean {
  if (taskId === dependsOnTaskId) {
    return true;
  }

  const adj = new Map<string, string[]>();
  for (const edge of existingEdges) {
    const list = adj.get(edge.taskId) ?? [];
    list.push(edge.dependsOnTaskId);
    adj.set(edge.taskId, list);
  }

  const visited = new Set<string>();
  const stack: string[] = [dependsOnTaskId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === taskId) {
      return true;
    }
    if (visited.has(current)) continue;
    visited.add(current);
    const nexts = adj.get(current);
    if (nexts) {
      for (const n of nexts) {
        if (!visited.has(n)) {
          stack.push(n);
        }
      }
    }
  }
  return false;
}

const PRIORITY_WEIGHTS: Record<TaskPriority, number> = {
  critical: 100,
  high: 70,
  medium: 40,
  low: 15,
};

/**
 * Computes a deterministic recommendation score for an eligible unblocked task.
 */
export function scoreTaskForRecommendation(
  task: Pick<Task, 'priority' | 'status' | 'claimedBy'>,
  milestone?: Pick<Milestone, 'status' | 'sortOrder'> | null,
): { score: number; reasons: string[] } {
  let score = PRIORITY_WEIGHTS[task.priority];
  const reasons: string[] = [`priority:${task.priority} (+${PRIORITY_WEIGHTS[task.priority]})`];

  if (task.status === 'ready') {
    score += 20;
    reasons.push('status:ready (+20)');
  }

  if (milestone) {
    if (milestone.status === 'active') {
      score += 25;
      reasons.push('active milestone (+25)');
    }
    const orderBonus = Math.max(0, 10 - milestone.sortOrder);
    if (orderBonus > 0) {
      score += orderBonus;
      reasons.push(`milestone order #${milestone.sortOrder} (+${orderBonus})`);
    }
  }

  if (!task.claimedBy) {
    score += 5;
    reasons.push('unclaimed (+5)');
  }

  return { score, reasons };
}

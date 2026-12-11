import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import type { AppDatabase } from "../client";
import { activityLogs, type ActivityLogRow, type ActorType } from "../schema";

export interface RecordActivityInput {
  id?: string;
  projectId?: string | null;
  actorType: ActorType;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
  metadataJson?: string | null;
}

export interface ListRecentActivityOptions {
  projectId?: string;
  limit?: number;
}

export async function recordActivity(
  db: AppDatabase,
  input: RecordActivityInput,
): Promise<ActivityLogRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();
  const metadataJson =
    input.metadata !== undefined
      ? input.metadata === null
        ? null
        : JSON.stringify(input.metadata)
      : (input.metadataJson ?? null);

  const rows = await db
    .insert(activityLogs)
    .values({
      id,
      projectId: input.projectId ?? null,
      actorType: input.actorType,
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      summary: input.summary,
      metadataJson,
      createdAt: now,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to record activity log");
  }
  return created;
}

export async function listRecentActivity(
  db: AppDatabase,
  options: ListRecentActivityOptions = {},
): Promise<ActivityLogRow[]> {
  const limit = Math.max(1, Math.min(options.limit ?? 50, 500));

  if (options.projectId !== undefined) {
    return db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.projectId, options.projectId))
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit);
  }

  return db
    .select()
    .from(activityLogs)
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit);
}

export async function clearActivityLogs(
  db: AppDatabase,
  projectId?: string,
): Promise<number> {
  if (projectId) {
    const deleted = await db
      .delete(activityLogs)
      .where(eq(activityLogs.projectId, projectId))
      .returning({ id: activityLogs.id });
    return deleted.length;
  }

  const deleted = await db
    .delete(activityLogs)
    .returning({ id: activityLogs.id });
  return deleted.length;
}

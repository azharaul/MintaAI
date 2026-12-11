import {
  clearActivityLogs as clearActivityLogsRepo,
  listRecentActivity as listRecentActivityRepo,
  recordActivity as recordActivityRepo,
  type AppDatabase,
  type ListRecentActivityOptions,
} from "@mintaai/database";
import {
  createActivityLogInputSchema,
  generateId,
  type ActivityLog,
  type CreateActivityLogInput,
} from "@mintaai/shared";
import { CoreServiceError } from "./errors";

export class ActivityService {
  constructor(private readonly db: AppDatabase) {}

  async record(input: CreateActivityLogInput): Promise<ActivityLog> {
    const parsed = createActivityLogInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid activity log payload",
        400,
        { issues: parsed.error.issues },
      );
    }

    const row = await recordActivityRepo(this.db, {
      id: generateId("act"),
      projectId: parsed.data.projectId ?? null,
      actorType: parsed.data.actorType,
      actorId: parsed.data.actorId ?? null,
      action: parsed.data.action,
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId ?? null,
      summary: parsed.data.summary,
      metadataJson: parsed.data.metadataJson ?? null,
    });

    return row;
  }

  async listRecent(
    options: ListRecentActivityOptions = {},
  ): Promise<ActivityLog[]> {
    return listRecentActivityRepo(this.db, options);
  }

  async clear(projectId?: string): Promise<{ deletedCount: number }> {
    const deletedCount = await clearActivityLogsRepo(this.db, projectId);
    return { deletedCount };
  }
}

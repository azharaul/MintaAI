import {
  createProvider as createProviderRepo,
  deleteProvider as deleteProviderRepo,
  getDefaultProvider as getDefaultProviderRepo,
  getProviderById as getProviderByIdRepo,
  listProviders as listProvidersRepo,
  updateProvider as updateProviderRepo,
  type AiProviderRow,
  type AppDatabase,
} from "@mintaai/database";
import {
  createAiProviderInputSchema,
  generateId,
  redactSecret,
  updateAiProviderInputSchema,
  type AiProviderPublic,
  type AiProviderTestResult,
  type CreateAiProviderInput,
  type UpdateAiProviderInput,
} from "@mintaai/shared";
import { ActivityService } from "./activity.service";
import {
  normalizeAndValidateBaseUrl,
  testOpenAiCompatibleConnection,
} from "./ai-client";
import { CoreServiceError } from "./errors";

export function toPublicProvider(row: AiProviderRow): AiProviderPublic {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    baseUrl: row.baseUrl,
    defaultModel: row.defaultModel,
    hasApiKey: Boolean(row.apiKey && row.apiKey.trim().length > 0),
    apiKeyMasked: redactSecret(row.apiKey),
    isDefault: row.isDefault,
    isEnabled: row.isEnabled,
    lastTestedAt: row.lastTestedAt,
    lastTestStatus: row.lastTestStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class ProviderService {
  private readonly activity: ActivityService;

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
  ) {
    this.activity = activityService ?? new ActivityService(db);
  }

  async listProviders(): Promise<AiProviderPublic[]> {
    const rows = await listProvidersRepo(this.db);
    return rows.map(toPublicProvider);
  }

  async getProvider(id: string): Promise<AiProviderPublic | null> {
    const row = await getProviderByIdRepo(this.db, id);
    return row ? toPublicProvider(row) : null;
  }

  /**
   * Internal-only lookup that retains the raw API key for outbound provider requests.
   * Never return this object directly to API responses or logs.
   */
  async resolveExecutableProvider(providerId?: string): Promise<AiProviderRow> {
    const row = providerId
      ? await getProviderByIdRepo(this.db, providerId)
      : await getDefaultProviderRepo(this.db);

    if (!row) {
      throw new CoreServiceError(
        "NOT_FOUND",
        providerId
          ? `AI provider "${providerId}" was not found`
          : "No AI provider is configured yet. Add one in Settings -> AI Providers.",
        providerId ? 404 : 400,
      );
    }

    if (!row.isEnabled) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        `AI provider "${row.name}" is currently disabled`,
        400,
      );
    }

    return row;
  }

  async createProvider(
    input: CreateAiProviderInput,
  ): Promise<AiProviderPublic> {
    const parsed = createAiProviderInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid AI provider payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const safeBaseUrl = normalizeAndValidateBaseUrl(parsed.data.baseUrl);

    const created = await createProviderRepo(this.db, {
      id: generateId("prv"),
      name: parsed.data.name,
      kind: parsed.data.kind,
      baseUrl: safeBaseUrl,
      apiKey: parsed.data.apiKey ?? null,
      defaultModel: parsed.data.defaultModel,
      isDefault: parsed.data.isDefault,
      isEnabled: parsed.data.isEnabled ?? true,
    });

    await this.activity.record({
      actorType: "user",
      action: "provider.created",
      entityType: "ai_provider",
      entityId: created.id,
      summary: `Configured AI provider "${created.name}" (${created.kind})`,
      metadataJson: JSON.stringify({
        kind: created.kind,
        defaultModel: created.defaultModel,
        isDefault: created.isDefault,
      }),
    });

    return toPublicProvider(created);
  }

  async updateProvider(
    id: string,
    input: UpdateAiProviderInput,
  ): Promise<AiProviderPublic> {
    const parsed = updateAiProviderInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid AI provider update payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const safeBaseUrl =
      parsed.data.baseUrl !== undefined
        ? normalizeAndValidateBaseUrl(parsed.data.baseUrl)
        : undefined;

    const updated = await updateProviderRepo(this.db, id, {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.kind !== undefined ? { kind: parsed.data.kind } : {}),
      ...(safeBaseUrl !== undefined ? { baseUrl: safeBaseUrl } : {}),
      ...(parsed.data.apiKey !== undefined
        ? { apiKey: parsed.data.apiKey }
        : {}),
      ...(parsed.data.defaultModel !== undefined
        ? { defaultModel: parsed.data.defaultModel }
        : {}),
      ...(parsed.data.isDefault !== undefined
        ? { isDefault: parsed.data.isDefault }
        : {}),
      ...(parsed.data.isEnabled !== undefined
        ? { isEnabled: parsed.data.isEnabled }
        : {}),
    });

    if (!updated) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `AI provider "${id}" was not found`,
        404,
      );
    }

    await this.activity.record({
      actorType: "user",
      action: "provider.updated",
      entityType: "ai_provider",
      entityId: updated.id,
      summary: `Updated AI provider "${updated.name}"`,
    });

    return toPublicProvider(updated);
  }

  async deleteProvider(id: string): Promise<void> {
    const existing = await getProviderByIdRepo(this.db, id);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `AI provider "${id}" was not found`,
        404,
      );
    }

    await deleteProviderRepo(this.db, id);

    await this.activity.record({
      actorType: "user",
      action: "provider.deleted",
      entityType: "ai_provider",
      entityId: id,
      summary: `Removed AI provider "${existing.name}"`,
    });
  }

  async testConnection(id: string): Promise<AiProviderTestResult> {
    const row = await getProviderByIdRepo(this.db, id);
    if (!row) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `AI provider "${id}" was not found`,
        404,
      );
    }

    const result = await testOpenAiCompatibleConnection({
      baseUrl: row.baseUrl,
      apiKey: row.apiKey,
    });

    await updateProviderRepo(this.db, id, {
      lastTestedAt: result.testedAt,
      lastTestStatus: result.status,
    });

    await this.activity.record({
      actorType: "system",
      action: "provider.tested",
      entityType: "ai_provider",
      entityId: row.id,
      summary: `Tested AI provider "${row.name}": ${result.ok ? "OK" : "Error"}`,
      metadataJson: JSON.stringify({
        ok: result.ok,
        latencyMs: result.latencyMs,
        modelsCount: result.modelsFound.length,
      }),
    });

    return result;
  }
}

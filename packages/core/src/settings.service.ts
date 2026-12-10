import { z } from 'zod';
import {
  getSetting as getSettingRepo,
  listSettings as listSettingsRepo,
  upsertSetting as upsertSettingRepo,
  type AppDatabase,
} from '@mintaai/database';
import {
  SETTING_KEY_REGEX,
  settingScopeSchema,
  type ApplicationSetting,
  type SettingScope,
} from '@mintaai/shared';
import { ActivityService } from './activity.service';
import { CoreServiceError } from './errors';

export const upsertSettingInputSchema = z.object({
  key: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(SETTING_KEY_REGEX, 'Setting key must be dot-delimited (e.g. ui.theme)'),
  value: z.unknown(),
  scope: settingScopeSchema.optional(),
});

export type UpsertSettingRequest = z.infer<typeof upsertSettingInputSchema>;

export interface ParsedSetting {
  key: string;
  value: unknown;
  valueJson: string;
  scope: SettingScope;
  updatedAt: string;
}

function parseSettingRow(row: ApplicationSetting): ParsedSetting {
  let parsedValue: unknown = null;
  try {
    parsedValue = JSON.parse(row.valueJson);
  } catch {
    parsedValue = row.valueJson;
  }
  return {
    key: row.key,
    value: parsedValue,
    valueJson: row.valueJson,
    scope: row.scope,
    updatedAt: row.updatedAt,
  };
}

export class SettingsService {
  private readonly activity: ActivityService;

  constructor(private readonly db: AppDatabase, activityService?: ActivityService) {
    this.activity = activityService ?? new ActivityService(db);
  }

  async getSetting(key: string): Promise<ParsedSetting | null> {
    const row = await getSettingRepo(this.db, key);
    return row ? parseSettingRow(row) : null;
  }

  async listSettings(scope?: SettingScope): Promise<ParsedSetting[]> {
    const rows = await listSettingsRepo(this.db, scope);
    return rows.map(parseSettingRow);
  }

  async upsertSetting(input: UpsertSettingRequest): Promise<ParsedSetting> {
    const parsed = upsertSettingInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError('VALIDATION_ERROR', 'Invalid setting payload', 400, {
        issues: parsed.error.issues,
      });
    }

    let valueJson: string;
    try {
      valueJson = JSON.stringify(parsed.data.value ?? null);
    } catch {
      throw new CoreServiceError('VALIDATION_ERROR', 'Setting value must be JSON-serializable', 400);
    }

    const saved = await upsertSettingRepo(this.db, {
      key: parsed.data.key,
      valueJson,
      scope: parsed.data.scope ?? 'global',
    });

    await this.activity.record({
      actorType: 'user',
      action: 'settings.updated',
      entityType: 'application_setting',
      entityId: saved.key,
      summary: `Updated setting "${saved.key}" (${saved.scope})`,
      metadataJson: JSON.stringify({ key: saved.key, scope: saved.scope }),
    });

    return parseSettingRow(saved);
  }
}

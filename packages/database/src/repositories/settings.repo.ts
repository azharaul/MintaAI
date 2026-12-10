import { asc, eq } from "drizzle-orm";
import type { AppDatabase } from "../client";
import {
  applicationSettings,
  type ApplicationSettingRow,
  type SettingScope,
} from "../schema";

export interface UpsertSettingInput {
  key: string;
  valueJson: string;
  scope?: SettingScope;
}

export async function getSetting(
  db: AppDatabase,
  key: string,
): Promise<ApplicationSettingRow | null> {
  const rows = await db
    .select()
    .from(applicationSettings)
    .where(eq(applicationSettings.key, key))
    .limit(1);
  return rows[0] ?? null;
}

export async function listSettings(
  db: AppDatabase,
  scope?: SettingScope,
): Promise<ApplicationSettingRow[]> {
  if (scope !== undefined) {
    return db
      .select()
      .from(applicationSettings)
      .where(eq(applicationSettings.scope, scope))
      .orderBy(asc(applicationSettings.key));
  }

  return db
    .select()
    .from(applicationSettings)
    .orderBy(asc(applicationSettings.key));
}

export async function upsertSetting(
  db: AppDatabase,
  input: UpsertSettingInput,
): Promise<ApplicationSettingRow> {
  const now = new Date().toISOString();
  const scope: SettingScope = input.scope ?? "global";

  const rows = await db
    .insert(applicationSettings)
    .values({
      key: input.key,
      valueJson: input.valueJson,
      scope,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: applicationSettings.key,
      set: {
        valueJson: input.valueJson,
        scope,
        updatedAt: now,
      },
    })
    .returning();

  const saved = rows[0];
  if (!saved) {
    throw new Error(`Failed to upsert setting: ${input.key}`);
  }
  return saved;
}

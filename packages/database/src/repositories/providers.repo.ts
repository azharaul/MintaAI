import crypto from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import type { AppDatabase } from '../client';
import {
  aiProviders,
  type AiProviderKind,
  type AiProviderRow,
  type AiProviderTestStatus,
} from '../schema';

export interface CreateProviderRecordInput {
  id?: string;
  name: string;
  kind?: AiProviderKind;
  baseUrl: string;
  apiKey?: string | null;
  defaultModel: string;
  isDefault?: boolean;
  isEnabled?: boolean;
}

export interface UpdateProviderRecordInput {
  name?: string;
  kind?: AiProviderKind;
  baseUrl?: string;
  apiKey?: string | null;
  defaultModel?: string;
  isDefault?: boolean;
  isEnabled?: boolean;
  lastTestedAt?: string | null;
  lastTestStatus?: AiProviderTestStatus;
}

export async function listProviders(db: AppDatabase): Promise<AiProviderRow[]> {
  return db
    .select()
    .from(aiProviders)
    .orderBy(desc(aiProviders.isDefault), desc(aiProviders.updatedAt));
}

export async function getProviderById(
  db: AppDatabase,
  id: string,
): Promise<AiProviderRow | null> {
  const rows = await db
    .select()
    .from(aiProviders)
    .where(eq(aiProviders.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getDefaultProvider(
  db: AppDatabase,
): Promise<AiProviderRow | null> {
  const rows = await db
    .select()
    .from(aiProviders)
    .where(eq(aiProviders.isDefault, true))
    .limit(1);
  if (rows[0]) return rows[0];
  const fallback = await db
    .select()
    .from(aiProviders)
    .where(eq(aiProviders.isEnabled, true))
    .orderBy(desc(aiProviders.updatedAt))
    .limit(1);
  return fallback[0] ?? null;
}

export async function createProvider(
  db: AppDatabase,
  input: CreateProviderRecordInput,
): Promise<AiProviderRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  return db.transaction(async (tx) => {
    const existing = await tx.select({ id: aiProviders.id }).from(aiProviders).limit(1);
    const shouldBeDefault = input.isDefault ?? existing.length === 0;

    if (shouldBeDefault) {
      await tx
        .update(aiProviders)
        .set({ isDefault: false, updatedAt: now })
        .where(eq(aiProviders.isDefault, true));
    }

    const rows = await tx
      .insert(aiProviders)
      .values({
        id,
        name: input.name,
        kind: input.kind ?? 'openai_compatible',
        baseUrl: input.baseUrl,
        apiKey: input.apiKey ?? null,
        defaultModel: input.defaultModel,
        isDefault: shouldBeDefault,
        isEnabled: input.isEnabled ?? true,
        lastTestedAt: null,
        lastTestStatus: 'untested',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const created = rows[0];
    if (!created) {
      throw new Error('Failed to create AI provider');
    }
    return created;
  });
}

export async function updateProvider(
  db: AppDatabase,
  id: string,
  input: UpdateProviderRecordInput,
): Promise<AiProviderRow | null> {
  const existing = await getProviderById(db, id);
  if (!existing) return null;
  const now = new Date().toISOString();

  return db.transaction(async (tx) => {
    if (input.isDefault === true) {
      await tx
        .update(aiProviders)
        .set({ isDefault: false, updatedAt: now })
        .where(eq(aiProviders.isDefault, true));
    }

    const rows = await tx
      .update(aiProviders)
      .set({
        name: input.name ?? existing.name,
        kind: input.kind ?? existing.kind,
        baseUrl: input.baseUrl ?? existing.baseUrl,
        apiKey: input.apiKey !== undefined ? input.apiKey : existing.apiKey,
        defaultModel: input.defaultModel ?? existing.defaultModel,
        isDefault: input.isDefault !== undefined ? input.isDefault : existing.isDefault,
        isEnabled: input.isEnabled !== undefined ? input.isEnabled : existing.isEnabled,
        lastTestedAt:
          input.lastTestedAt !== undefined ? input.lastTestedAt : existing.lastTestedAt,
        lastTestStatus: input.lastTestStatus ?? existing.lastTestStatus,
        updatedAt: now,
      })
      .where(eq(aiProviders.id, id))
      .returning();

    return rows[0] ?? null;
  });
}

export async function deleteProvider(db: AppDatabase, id: string): Promise<boolean> {
  const rows = await db
    .delete(aiProviders)
    .where(eq(aiProviders.id, id))
    .returning({ id: aiProviders.id });
  return rows.length > 0;
}

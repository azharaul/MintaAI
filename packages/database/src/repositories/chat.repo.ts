import crypto from 'node:crypto';
import { asc, desc, eq } from 'drizzle-orm';
import type { AppDatabase } from '../client';
import {
  chatMessages,
  chatThreads,
  type ChatMessageRole,
  type ChatMessageRow,
  type ChatMode,
  type ChatThreadRow,
} from '../schema';

export interface CreateChatThreadRecordInput {
  id?: string;
  projectId?: string | null;
  providerId?: string | null;
  title: string;
  mode?: ChatMode;
  modelOverride?: string | null;
}

export interface AppendChatMessageRecordInput {
  id?: string;
  threadId: string;
  role: ChatMessageRole;
  content: string;
  contextSourcesJson?: string | null;
  modelUsed?: string | null;
}

export async function listChatThreads(
  db: AppDatabase,
  projectId?: string,
): Promise<ChatThreadRow[]> {
  if (projectId) {
    return db
      .select()
      .from(chatThreads)
      .where(eq(chatThreads.projectId, projectId))
      .orderBy(desc(chatThreads.updatedAt));
  }
  return db.select().from(chatThreads).orderBy(desc(chatThreads.updatedAt));
}

export async function getChatThreadById(
  db: AppDatabase,
  id: string,
): Promise<ChatThreadRow | null> {
  const rows = await db
    .select()
    .from(chatThreads)
    .where(eq(chatThreads.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createChatThread(
  db: AppDatabase,
  input: CreateChatThreadRecordInput,
): Promise<ChatThreadRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();
  const rows = await db
    .insert(chatThreads)
    .values({
      id,
      projectId: input.projectId ?? null,
      providerId: input.providerId ?? null,
      title: input.title,
      mode: input.mode ?? 'general',
      modelOverride: input.modelOverride ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error('Failed to create chat thread');
  }
  return created;
}

export async function listChatMessages(
  db: AppDatabase,
  threadId: string,
): Promise<ChatMessageRow[]> {
  return db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.threadId, threadId))
    .orderBy(asc(chatMessages.createdAt));
}

export async function appendChatMessage(
  db: AppDatabase,
  input: AppendChatMessageRecordInput,
): Promise<ChatMessageRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  return db.transaction(async (tx) => {
    const rows = await tx
      .insert(chatMessages)
      .values({
        id,
        threadId: input.threadId,
        role: input.role,
        content: input.content,
        contextSourcesJson: input.contextSourcesJson ?? null,
        modelUsed: input.modelUsed ?? null,
        createdAt: now,
      })
      .returning();

    await tx
      .update(chatThreads)
      .set({ updatedAt: now })
      .where(eq(chatThreads.id, input.threadId));

    const created = rows[0];
    if (!created) {
      throw new Error('Failed to append chat message');
    }
    return created;
  });
}

export async function deleteChatThread(
  db: AppDatabase,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(chatThreads)
    .where(eq(chatThreads.id, id))
    .returning({ id: chatThreads.id });
  return rows.length > 0;
}

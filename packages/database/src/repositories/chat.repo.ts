import crypto from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { AppDatabase } from "../client";
import {
  chatMessages,
  chatThreads,
  type ChatMessageRole,
  type ChatMessageRow,
  type ChatMode,
  type ChatThreadRow,
} from "../schema";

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

export interface UpdateChatThreadRecordInput {
  title?: string;
  archivedAt?: string | null;
}

export interface ListChatThreadsOptions {
  includeArchived?: boolean;
}

export async function listChatThreads(
  db: AppDatabase,
  projectId?: string,
  options?: ListChatThreadsOptions,
): Promise<ChatThreadRow[]> {
  const includeArchived = options?.includeArchived ?? true;
  const conditions = [];
  if (projectId) {
    conditions.push(eq(chatThreads.projectId, projectId));
  }
  if (!includeArchived) {
    conditions.push(isNull(chatThreads.archivedAt));
  }

  if (conditions.length === 1) {
    return db
      .select()
      .from(chatThreads)
      .where(conditions[0])
      .orderBy(desc(chatThreads.updatedAt));
  }
  if (conditions.length > 1) {
    return db
      .select()
      .from(chatThreads)
      .where(and(...conditions))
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
      mode: input.mode ?? "general",
      modelOverride: input.modelOverride ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create chat thread");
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
    .orderBy(asc(chatMessages.createdAt), sql`rowid ASC`);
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
      throw new Error("Failed to append chat message");
    }
    return created;
  });
}

export async function updateChatThread(
  db: AppDatabase,
  id: string,
  input: UpdateChatThreadRecordInput,
): Promise<ChatThreadRow | null> {
  const now = new Date().toISOString();
  const patch: Partial<typeof chatThreads.$inferInsert> = {
    updatedAt: now,
  };
  if (input.title !== undefined) {
    patch.title = input.title;
  }
  if (input.archivedAt !== undefined) {
    patch.archivedAt = input.archivedAt;
  }

  const rows = await db
    .update(chatThreads)
    .set(patch)
    .where(eq(chatThreads.id, id))
    .returning();
  return rows[0] ?? null;
}

export async function getChatMessageById(
  db: AppDatabase,
  id: string,
): Promise<ChatMessageRow | null> {
  const rows = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function updateChatMessageAndPruneAfter(
  db: AppDatabase,
  threadId: string,
  messageId: string,
  newContent: string,
  contextSourcesJson?: string | null,
): Promise<{
  updatedMessage: ChatMessageRow;
  prunedCount: number;
} | null> {
  const now = new Date().toISOString();
  return db.transaction(async (tx) => {
    const allMessages = await tx
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.threadId, threadId))
      .orderBy(asc(chatMessages.createdAt), sql`rowid ASC`);

    const targetIdx = allMessages.findIndex((m) => m.id === messageId);
    if (targetIdx === -1) {
      return null;
    }

    const idsToDelete = allMessages.slice(targetIdx + 1).map((m) => m.id);
    if (idsToDelete.length > 0) {
      await tx
        .delete(chatMessages)
        .where(
          and(
            eq(chatMessages.threadId, threadId),
            inArray(chatMessages.id, idsToDelete),
          ),
        );
    }

    const updatedRows = await tx
      .update(chatMessages)
      .set({
        content: newContent,
        ...(contextSourcesJson !== undefined ? { contextSourcesJson } : {}),
      })
      .where(eq(chatMessages.id, messageId))
      .returning();

    await tx
      .update(chatThreads)
      .set({ updatedAt: now })
      .where(eq(chatThreads.id, threadId));

    const updatedMessage = updatedRows[0];
    if (!updatedMessage) {
      return null;
    }

    return {
      updatedMessage,
      prunedCount: idsToDelete.length,
    };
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

import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import type { AppDatabase } from "../client";
import {
  knowledgeNotes,
  memoryItems,
  obsidianVaultMappings,
  type KnowledgeNoteRow,
  type MemoryCategory,
  type MemoryItemRow,
  type MemoryVerificationStatus,
  type ObsidianVaultMappingRow,
} from "../schema";

export interface UpsertVaultMappingRecordInput {
  id?: string;
  projectId: string;
  vaultName: string;
  vaultRootPath: string;
  projectSubfolder: string;
  autoIndex: boolean;
}

export interface UpsertKnowledgeNoteRecordInput {
  id?: string;
  projectId: string;
  vaultMappingId: string;
  relativePath: string;
  title: string;
  frontmatterJson: string | null;
  tagsJson: string;
  wikilinksJson: string;
  contentMd: string;
  contentHash: string;
}

export interface FtsSearchRow {
  noteId: string;
  projectId: string;
  relativePath: string;
  title: string;
  tagsJson: string;
  wikilinksJson: string;
  snippet: string;
  vaultName: string | null;
  projectSubfolder: string | null;
  updatedAt: string;
}

export interface CreateMemoryRecordInput {
  id?: string;
  projectId?: string | null;
  category: MemoryCategory;
  title: string;
  content: string;
  provenance: string;
  verificationStatus: MemoryVerificationStatus;
  sourceNotePath?: string | null;
}

export interface UpdateMemoryRecordInput {
  title?: string;
  content?: string;
  category?: MemoryCategory;
  verificationStatus?: MemoryVerificationStatus;
}

export async function getVaultMappingByProject(
  db: AppDatabase,
  projectId: string,
): Promise<ObsidianVaultMappingRow | null> {
  const rows = await db
    .select()
    .from(obsidianVaultMappings)
    .where(eq(obsidianVaultMappings.projectId, projectId))
    .limit(1);
  return rows[0] ?? null;
}

export async function upsertVaultMapping(
  db: AppDatabase,
  input: UpsertVaultMappingRecordInput,
): Promise<ObsidianVaultMappingRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();
  const rows = await db
    .insert(obsidianVaultMappings)
    .values({
      id,
      projectId: input.projectId,
      vaultName: input.vaultName,
      vaultRootPath: input.vaultRootPath,
      projectSubfolder: input.projectSubfolder,
      autoIndex: input.autoIndex,
      lastSyncedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: obsidianVaultMappings.projectId,
      set: {
        vaultName: input.vaultName,
        vaultRootPath: input.vaultRootPath,
        projectSubfolder: input.projectSubfolder,
        autoIndex: input.autoIndex,
        updatedAt: now,
      },
    })
    .returning();

  const saved = rows[0];
  if (!saved) {
    throw new Error("Failed to upsert vault mapping");
  }
  return saved;
}

export async function markVaultSynced(
  db: AppDatabase,
  vaultMappingId: string,
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .update(obsidianVaultMappings)
    .set({ lastSyncedAt: now, updatedAt: now })
    .where(eq(obsidianVaultMappings.id, vaultMappingId));
}

export async function listKnowledgeNotesByProject(
  db: AppDatabase,
  projectId: string,
): Promise<KnowledgeNoteRow[]> {
  return db
    .select()
    .from(knowledgeNotes)
    .where(eq(knowledgeNotes.projectId, projectId))
    .orderBy(desc(knowledgeNotes.updatedAt));
}

export async function upsertKnowledgeNoteAndIndex(
  db: AppDatabase,
  input: UpsertKnowledgeNoteRecordInput,
): Promise<KnowledgeNoteRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();

  const rows = await db
    .insert(knowledgeNotes)
    .values({
      id,
      projectId: input.projectId,
      vaultMappingId: input.vaultMappingId,
      relativePath: input.relativePath,
      title: input.title,
      frontmatterJson: input.frontmatterJson,
      tagsJson: input.tagsJson,
      wikilinksJson: input.wikilinksJson,
      contentMd: input.contentMd,
      contentHash: input.contentHash,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [knowledgeNotes.projectId, knowledgeNotes.relativePath],
      set: {
        title: input.title,
        frontmatterJson: input.frontmatterJson,
        tagsJson: input.tagsJson,
        wikilinksJson: input.wikilinksJson,
        contentMd: input.contentMd,
        contentHash: input.contentHash,
        updatedAt: now,
      },
    })
    .returning();

  const saved = rows[0];
  if (!saved) {
    throw new Error("Failed to upsert knowledge note");
  }

  let tagsText = "";
  try {
    const parsedTags = JSON.parse(saved.tagsJson);
    if (Array.isArray(parsedTags)) {
      tagsText = parsedTags.join(" ");
    }
  } catch {
    tagsText = "";
  }

  await db.$client.execute({
    sql: "DELETE FROM knowledge_notes_fts WHERE note_id = ?;",
    args: [saved.id],
  });
  await db.$client.execute({
    sql: "INSERT INTO knowledge_notes_fts (note_id, project_id, title, tags, content_md) VALUES (?, ?, ?, ?, ?);",
    args: [saved.id, saved.projectId, saved.title, tagsText, saved.contentMd],
  });

  return saved;
}

export async function deleteKnowledgeNoteAndIndex(
  db: AppDatabase,
  noteId: string,
): Promise<void> {
  await db.delete(knowledgeNotes).where(eq(knowledgeNotes.id, noteId));
  await db.$client.execute({
    sql: "DELETE FROM knowledge_notes_fts WHERE note_id = ?;",
    args: [noteId],
  });
}

const MAX_FTS_TOKENS = 16;

export function buildSafeFtsQuery(rawQuery: string): string | null {
  const tokens = rawQuery
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/["'*():^{}\[\]\\]/g, ""))
    .filter((t) => t.length > 0)
    .slice(0, MAX_FTS_TOKENS);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `"${t}"*`).join(" AND ");
}

export async function searchKnowledgeNotesFts(
  db: AppDatabase,
  rawQuery: string,
  projectId?: string,
  limit = 25,
): Promise<FtsSearchRow[]> {
  const ftsQuery = buildSafeFtsQuery(rawQuery);
  if (!ftsQuery) return [];
  const safeLimit = Math.max(1, Math.min(limit, 100));

  const sql = projectId
    ? `SELECT
         n.id AS note_id,
         n.project_id AS project_id,
         n.relative_path AS relative_path,
         n.title AS title,
         n.tags_json AS tags_json,
         n.wikilinks_json AS wikilinks_json,
         snippet(knowledge_notes_fts, 4, '[', ']', '...', 24) AS snippet,
         v.vault_name AS vault_name,
         v.project_subfolder AS project_subfolder,
         n.updated_at AS updated_at
       FROM knowledge_notes_fts f
       JOIN knowledge_notes n ON n.id = f.note_id
       LEFT JOIN obsidian_vault_mappings v ON v.id = n.vault_mapping_id
       WHERE knowledge_notes_fts MATCH ? AND f.project_id = ?
       ORDER BY bm25(knowledge_notes_fts)
       LIMIT ?;`
    : `SELECT
         n.id AS note_id,
         n.project_id AS project_id,
         n.relative_path AS relative_path,
         n.title AS title,
         n.tags_json AS tags_json,
         n.wikilinks_json AS wikilinks_json,
         snippet(knowledge_notes_fts, 4, '[', ']', '...', 24) AS snippet,
         v.vault_name AS vault_name,
         v.project_subfolder AS project_subfolder,
         n.updated_at AS updated_at
       FROM knowledge_notes_fts f
       JOIN knowledge_notes n ON n.id = f.note_id
       LEFT JOIN obsidian_vault_mappings v ON v.id = n.vault_mapping_id
       WHERE knowledge_notes_fts MATCH ?
       ORDER BY bm25(knowledge_notes_fts)
       LIMIT ?;`;

  const result = await db.$client.execute({
    sql,
    args: projectId ? [ftsQuery, projectId, safeLimit] : [ftsQuery, safeLimit],
  });

  return result.rows.map((row) => ({
    noteId: String(row.note_id),
    projectId: String(row.project_id),
    relativePath: String(row.relative_path),
    title: String(row.title),
    tagsJson: String(row.tags_json ?? "[]"),
    wikilinksJson: String(row.wikilinks_json ?? "[]"),
    snippet: String(row.snippet ?? ""),
    vaultName: row.vault_name ? String(row.vault_name) : null,
    projectSubfolder: row.project_subfolder
      ? String(row.project_subfolder)
      : null,
    updatedAt: String(row.updated_at),
  }));
}

export async function listMemoryItems(
  db: AppDatabase,
  options: { projectId?: string; category?: MemoryCategory } = {},
): Promise<MemoryItemRow[]> {
  if (options.projectId && options.category) {
    return db
      .select()
      .from(memoryItems)
      .where(
        and(
          eq(memoryItems.projectId, options.projectId),
          eq(memoryItems.category, options.category),
        ),
      )
      .orderBy(desc(memoryItems.updatedAt));
  }
  if (options.projectId) {
    return db
      .select()
      .from(memoryItems)
      .where(eq(memoryItems.projectId, options.projectId))
      .orderBy(desc(memoryItems.updatedAt));
  }
  if (options.category) {
    return db
      .select()
      .from(memoryItems)
      .where(eq(memoryItems.category, options.category))
      .orderBy(desc(memoryItems.updatedAt));
  }
  return db.select().from(memoryItems).orderBy(desc(memoryItems.updatedAt));
}

export async function createMemoryItem(
  db: AppDatabase,
  input: CreateMemoryRecordInput,
): Promise<MemoryItemRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();
  const rows = await db
    .insert(memoryItems)
    .values({
      id,
      projectId: input.projectId ?? null,
      category: input.category,
      title: input.title,
      content: input.content,
      provenance: input.provenance,
      verificationStatus: input.verificationStatus,
      sourceNotePath: input.sourceNotePath ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create memory item");
  }
  return created;
}

export async function updateMemoryItem(
  db: AppDatabase,
  id: string,
  input: UpdateMemoryRecordInput,
): Promise<MemoryItemRow | null> {
  const existingRows = await db
    .select()
    .from(memoryItems)
    .where(eq(memoryItems.id, id))
    .limit(1);
  const existing = existingRows[0];
  if (!existing) return null;

  const now = new Date().toISOString();
  const rows = await db
    .update(memoryItems)
    .set({
      title: input.title ?? existing.title,
      content: input.content ?? existing.content,
      category: input.category ?? existing.category,
      verificationStatus:
        input.verificationStatus ?? existing.verificationStatus,
      updatedAt: now,
    })
    .where(eq(memoryItems.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function deleteMemoryItem(
  db: AppDatabase,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(memoryItems)
    .where(eq(memoryItems.id, id))
    .returning({ id: memoryItems.id });
  return rows.length > 0;
}

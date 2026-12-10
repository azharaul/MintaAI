import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import type { AppDatabase } from '../client';
import {
  specifications,
  type SpecDocStatus,
  type SpecDocType,
  type SpecificationRow,
} from '../schema';

export interface CreateSpecificationRecordInput {
  id?: string;
  projectId: string;
  docType: SpecDocType;
  title: string;
  slug: string;
  version?: number;
  status?: SpecDocStatus;
  contentMd: string;
  filePath?: string | null;
  approvedAt?: string | null;
}

export interface UpdateSpecificationRecordInput {
  title?: string;
  contentMd?: string;
  status?: SpecDocStatus;
  filePath?: string | null;
  approvedAt?: string | null;
}

export async function listSpecificationsByProject(
  db: AppDatabase,
  projectId: string,
  docType?: SpecDocType,
): Promise<SpecificationRow[]> {
  if (docType) {
    return db
      .select()
      .from(specifications)
      .where(
        and(
          eq(specifications.projectId, projectId),
          eq(specifications.docType, docType),
        ),
      )
      .orderBy(desc(specifications.updatedAt), desc(specifications.version));
  }

  return db
    .select()
    .from(specifications)
    .where(eq(specifications.projectId, projectId))
    .orderBy(desc(specifications.updatedAt), desc(specifications.version));
}

export async function getSpecificationById(
  db: AppDatabase,
  id: string,
): Promise<SpecificationRow | null> {
  const rows = await db
    .select()
    .from(specifications)
    .where(eq(specifications.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getLatestSpecificationVersion(
  db: AppDatabase,
  projectId: string,
  slug: string,
): Promise<number> {
  const rows = await db
    .select({ version: specifications.version })
    .from(specifications)
    .where(
      and(eq(specifications.projectId, projectId), eq(specifications.slug, slug)),
    )
    .orderBy(desc(specifications.version))
    .limit(1);
  return rows[0]?.version ?? 0;
}

export async function createSpecification(
  db: AppDatabase,
  input: CreateSpecificationRecordInput,
): Promise<SpecificationRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();
  const status: SpecDocStatus = input.status ?? 'draft';

  const rows = await db
    .insert(specifications)
    .values({
      id,
      projectId: input.projectId,
      docType: input.docType,
      title: input.title,
      slug: input.slug,
      version: input.version ?? 1,
      status,
      contentMd: input.contentMd,
      filePath: input.filePath ?? null,
      approvedAt:
        input.approvedAt !== undefined
          ? input.approvedAt
          : status === 'approved'
            ? now
            : null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error('Failed to create specification');
  }
  return created;
}

export async function updateSpecification(
  db: AppDatabase,
  id: string,
  input: UpdateSpecificationRecordInput,
): Promise<SpecificationRow | null> {
  const existing = await getSpecificationById(db, id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const nextStatus = input.status ?? existing.status;

  let nextApprovedAt = existing.approvedAt;
  if (input.approvedAt !== undefined) {
    nextApprovedAt = input.approvedAt;
  } else if (nextStatus === 'approved' && existing.status !== 'approved') {
    nextApprovedAt = now;
  }

  const rows = await db
    .update(specifications)
    .set({
      title: input.title ?? existing.title,
      contentMd: input.contentMd ?? existing.contentMd,
      status: nextStatus,
      filePath: input.filePath !== undefined ? input.filePath : existing.filePath,
      approvedAt: nextApprovedAt,
      updatedAt: now,
    })
    .where(eq(specifications.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function deleteSpecification(
  db: AppDatabase,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(specifications)
    .where(eq(specifications.id, id))
    .returning({ id: specifications.id });
  return rows.length > 0;
}

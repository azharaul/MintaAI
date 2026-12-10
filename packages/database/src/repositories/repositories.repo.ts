import crypto from "node:crypto";
import path from "node:path";
import { and, asc, desc, eq } from "drizzle-orm";
import type { AppDatabase } from "../client";
import { projectRepositories, type ProjectRepositoryRow } from "../schema";

export interface AssociateRepositoryInput {
  id?: string;
  projectId: string;
  name: string;
  localPath: string;
  defaultBranch?: string;
  remoteUrl?: string | null;
  isPrimary?: boolean;
}

export async function listByProject(
  db: AppDatabase,
  projectId: string,
): Promise<ProjectRepositoryRow[]> {
  return db
    .select()
    .from(projectRepositories)
    .where(eq(projectRepositories.projectId, projectId))
    .orderBy(
      desc(projectRepositories.isPrimary),
      asc(projectRepositories.createdAt),
    );
}

export async function findById(
  db: AppDatabase,
  id: string,
): Promise<ProjectRepositoryRow | null> {
  const rows = await db
    .select()
    .from(projectRepositories)
    .where(eq(projectRepositories.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function associateRepository(
  db: AppDatabase,
  input: AssociateRepositoryInput,
): Promise<ProjectRepositoryRow> {
  const now = new Date().toISOString();
  const id = input.id ?? crypto.randomUUID();
  const normalizedPath = path.resolve(input.localPath);
  const isPrimary = input.isPrimary ?? false;

  return db.transaction(async (tx) => {
    if (isPrimary) {
      await tx
        .update(projectRepositories)
        .set({ isPrimary: false, updatedAt: now })
        .where(
          and(
            eq(projectRepositories.projectId, input.projectId),
            eq(projectRepositories.isPrimary, true),
          ),
        );
    }

    const rows = await tx
      .insert(projectRepositories)
      .values({
        id,
        projectId: input.projectId,
        name: input.name,
        localPath: normalizedPath,
        defaultBranch: input.defaultBranch ?? "main",
        remoteUrl: input.remoteUrl ?? null,
        isPrimary,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const created = rows[0];
    if (!created) {
      throw new Error("Failed to associate repository");
    }
    return created;
  });
}

export async function removeRepository(
  db: AppDatabase,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(projectRepositories)
    .where(eq(projectRepositories.id, id))
    .returning({ id: projectRepositories.id });
  return rows.length > 0;
}

export async function setPrimaryRepository(
  db: AppDatabase,
  projectId: string,
  repositoryId: string,
): Promise<ProjectRepositoryRow | null> {
  const now = new Date().toISOString();

  return db.transaction(async (tx) => {
    const targetRows = await tx
      .select()
      .from(projectRepositories)
      .where(
        and(
          eq(projectRepositories.id, repositoryId),
          eq(projectRepositories.projectId, projectId),
        ),
      )
      .limit(1);

    if (!targetRows[0]) {
      return null;
    }

    await tx
      .update(projectRepositories)
      .set({ isPrimary: false, updatedAt: now })
      .where(
        and(
          eq(projectRepositories.projectId, projectId),
          eq(projectRepositories.isPrimary, true),
        ),
      );

    const updatedRows = await tx
      .update(projectRepositories)
      .set({ isPrimary: true, updatedAt: now })
      .where(
        and(
          eq(projectRepositories.id, repositoryId),
          eq(projectRepositories.projectId, projectId),
        ),
      )
      .returning();

    return updatedRows[0] ?? null;
  });
}

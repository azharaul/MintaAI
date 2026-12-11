import crypto from "node:crypto";
import { desc, eq, ne } from "drizzle-orm";
import type { AppDatabase } from "../client";
import { projects, type ProjectRow, type ProjectStatus } from "../schema";

export interface ListProjectsOptions {
  status?: ProjectStatus;
  includeArchived?: boolean;
}

export interface CreateProjectInput {
  id?: string;
  slug: string;
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  localWorkspacePath?: string | null;
}

export interface UpdateProjectInput {
  slug?: string;
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  localWorkspacePath?: string | null;
}

export async function listProjects(
  db: AppDatabase,
  options: ListProjectsOptions = {},
): Promise<ProjectRow[]> {
  if (options.status !== undefined) {
    return db
      .select()
      .from(projects)
      .where(eq(projects.status, options.status))
      .orderBy(desc(projects.updatedAt));
  }

  if (!options.includeArchived) {
    return db
      .select()
      .from(projects)
      .where(ne(projects.status, "archived"))
      .orderBy(desc(projects.updatedAt));
  }

  return db.select().from(projects).orderBy(desc(projects.updatedAt));
}

export async function getProjectById(
  db: AppDatabase,
  id: string,
): Promise<ProjectRow | null> {
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getProjectBySlug(
  db: AppDatabase,
  slug: string,
): Promise<ProjectRow | null> {
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function createProject(
  db: AppDatabase,
  input: CreateProjectInput,
): Promise<ProjectRow> {
  const now = new Date().toISOString();
  const status: ProjectStatus = input.status ?? "active";
  const id = input.id ?? crypto.randomUUID();

  const rows = await db
    .insert(projects)
    .values({
      id,
      slug: input.slug,
      name: input.name,
      description: input.description ?? null,
      status,
      localWorkspacePath: input.localWorkspacePath ?? null,
      createdAt: now,
      updatedAt: now,
      archivedAt: status === "archived" ? now : null,
    })
    .returning();

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create project");
  }
  return created;
}

export async function updateProject(
  db: AppDatabase,
  id: string,
  input: UpdateProjectInput,
): Promise<ProjectRow | null> {
  const existing = await getProjectById(db, id);
  if (!existing) {
    return null;
  }

  const now = new Date().toISOString();
  const nextStatus = input.status ?? existing.status;
  let nextArchivedAt = existing.archivedAt;

  if (input.status !== undefined) {
    if (nextStatus === "archived" && existing.status !== "archived") {
      nextArchivedAt = now;
    } else if (nextStatus !== "archived") {
      nextArchivedAt = null;
    }
  }

  const rows = await db
    .update(projects)
    .set({
      slug: input.slug ?? existing.slug,
      name: input.name ?? existing.name,
      description:
        input.description !== undefined
          ? input.description
          : existing.description,
      status: nextStatus,
      localWorkspacePath:
        input.localWorkspacePath !== undefined
          ? input.localWorkspacePath
          : existing.localWorkspacePath,
      updatedAt: now,
      archivedAt: nextArchivedAt,
    })
    .where(eq(projects.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function archiveProject(
  db: AppDatabase,
  id: string,
): Promise<ProjectRow | null> {
  const existing = await getProjectById(db, id);
  if (!existing) {
    return null;
  }

  const now = new Date().toISOString();
  const rows = await db
    .update(projects)
    .set({
      status: "archived",
      archivedAt: existing.archivedAt ?? now,
      updatedAt: now,
    })
    .where(eq(projects.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function deleteProjectPermanently(
  db: AppDatabase,
  id: string,
): Promise<ProjectRow | null> {
  const existing = await getProjectById(db, id);
  if (!existing) {
    return null;
  }

  // Clean up FTS5 virtual table rows (not governed by SQLite foreign key cascade)
  await db.$client.execute({
    sql: "DELETE FROM knowledge_notes_fts WHERE project_id = ?;",
    args: [id],
  });

  await db.delete(projects).where(eq(projects.id, id));
  return existing;
}

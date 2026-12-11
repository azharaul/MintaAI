import path from "node:path";
import {
  archiveProject as archiveProjectRepo,
  associateRepository as associateRepositoryRepo,
  createProject as createProjectRepo,
  deleteProjectPermanently as deleteProjectPermanentlyRepo,
  findById as findRepositoryByIdRepo,
  getProjectById as getProjectByIdRepo,
  getProjectBySlug as getProjectBySlugRepo,
  listByProject as listRepositoriesByProjectRepo,
  listProjects as listProjectsRepo,
  removeRepository as removeRepositoryRepo,
  setPrimaryRepository as setPrimaryRepositoryRepo,
  updateProject as updateProjectRepo,
  type AppDatabase,
  type ListProjectsOptions,
} from "@mintaai/database";
import {
  associateRepositoryInputSchema,
  createProjectInputSchema,
  generateId,
  sanitizeGitRemoteUrl,
  updateProjectInputSchema,
  type AssociateRepositoryInput,
  type CreateProjectInput,
  type GitRepoInfo,
  type Project,
  type ProjectRepository,
  type UpdateProjectInput,
} from "@mintaai/shared";
import { ActivityService } from "./activity.service";
import { CoreServiceError } from "./errors";
import { detectGitRepository, resolveExistingDirectory } from "./git-detector";

export interface ProjectWithRepositories extends Project {
  repositories: ProjectRepository[];
}

export interface AssociateRepositoryResult {
  repository: ProjectRepository;
  gitInfo: GitRepoInfo;
}

export function slugifyProjectName(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return slug.length > 0 ? slug : `project-${Date.now().toString(36)}`;
}

function isUniqueConstraintError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("unique constraint") ||
    msg.includes("sqlite_constraint_unique")
  );
}

export class ProjectService {
  private readonly activity: ActivityService;

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
  ) {
    this.activity = activityService ?? new ActivityService(db);
  }

  async listProjects(options: ListProjectsOptions = {}): Promise<Project[]> {
    return listProjectsRepo(this.db, options);
  }

  async listProjectsWithRepositories(
    options: ListProjectsOptions = {},
  ): Promise<ProjectWithRepositories[]> {
    const projectRows = await listProjectsRepo(this.db, options);
    const enriched = await Promise.all(
      projectRows.map(async (project) => ({
        ...project,
        repositories: await listRepositoriesByProjectRepo(this.db, project.id),
      })),
    );
    return enriched;
  }

  async getProjectById(id: string): Promise<Project | null> {
    return getProjectByIdRepo(this.db, id);
  }

  async getProjectWithRepositories(
    id: string,
  ): Promise<ProjectWithRepositories | null> {
    const project = await getProjectByIdRepo(this.db, id);
    if (!project) return null;
    const repositories = await listRepositoriesByProjectRepo(
      this.db,
      project.id,
    );
    return { ...project, repositories };
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const parsed = createProjectInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid project payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const slug = parsed.data.slug ?? slugifyProjectName(parsed.data.name);
    const existing = await getProjectBySlugRepo(this.db, slug);
    if (existing) {
      throw new CoreServiceError(
        "CONFLICT",
        `A project with slug "${slug}" already exists`,
        409,
        { field: "slug", slug },
      );
    }

    let canonicalWorkspacePath: string | null = null;
    if (parsed.data.localWorkspacePath) {
      canonicalWorkspacePath = await resolveExistingDirectory(
        parsed.data.localWorkspacePath,
      );
    }

    try {
      const created = await createProjectRepo(this.db, {
        id: generateId("prj"),
        slug,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        status: parsed.data.status ?? "active",
        localWorkspacePath: canonicalWorkspacePath,
      });

      await this.activity.record({
        projectId: created.id,
        actorType: "user",
        action: "project.created",
        entityType: "project",
        entityId: created.id,
        summary: `Created project "${created.name}" (${created.slug})`,
        metadataJson: JSON.stringify({
          slug: created.slug,
          status: created.status,
          hasWorkspacePath: created.localWorkspacePath !== null,
        }),
      });

      return created;
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new CoreServiceError(
          "CONFLICT",
          `A project with slug "${slug}" already exists`,
          409,
        );
      }
      throw err;
    }
  }

  async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
    const parsed = updateProjectInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid project update payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const existing = await getProjectByIdRepo(this.db, id);
    if (!existing) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${id}" was not found`,
        404,
      );
    }

    if (parsed.data.slug && parsed.data.slug !== existing.slug) {
      const conflict = await getProjectBySlugRepo(this.db, parsed.data.slug);
      if (conflict && conflict.id !== id) {
        throw new CoreServiceError(
          "CONFLICT",
          `A project with slug "${parsed.data.slug}" already exists`,
          409,
        );
      }
    }

    let canonicalWorkspacePath: string | null | undefined = undefined;
    if (parsed.data.localWorkspacePath !== undefined) {
      canonicalWorkspacePath =
        parsed.data.localWorkspacePath === null
          ? null
          : await resolveExistingDirectory(parsed.data.localWorkspacePath);
    }

    const updated = await updateProjectRepo(this.db, id, {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.slug !== undefined ? { slug: parsed.data.slug } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
      ...(parsed.data.status !== undefined
        ? { status: parsed.data.status }
        : {}),
      ...(canonicalWorkspacePath !== undefined
        ? { localWorkspacePath: canonicalWorkspacePath }
        : {}),
    });

    if (!updated) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${id}" was not found`,
        404,
      );
    }

    await this.activity.record({
      projectId: updated.id,
      actorType: "user",
      action: "project.updated",
      entityType: "project",
      entityId: updated.id,
      summary: `Updated project "${updated.name}"`,
      metadataJson: JSON.stringify({
        updatedFields: Object.keys(parsed.data),
        status: updated.status,
      }),
    });

    return updated;
  }

  async archiveProject(id: string): Promise<Project> {
    const archived = await archiveProjectRepo(this.db, id);
    if (!archived) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${id}" was not found`,
        404,
      );
    }

    await this.activity.record({
      projectId: archived.id,
      actorType: "user",
      action: "project.archived",
      entityType: "project",
      entityId: archived.id,
      summary: `Archived project "${archived.name}"`,
    });

    return archived;
  }

  async deleteProjectPermanently(id: string): Promise<Project> {
    const deleted = await deleteProjectPermanentlyRepo(this.db, id);
    if (!deleted) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${id}" was not found`,
        404,
      );
    }

    await this.activity.record({
      projectId: null,
      actorType: "user",
      action: "project.deleted",
      entityType: "project",
      entityId: deleted.id,
      summary: `Permanently deleted project "${deleted.name}" (${deleted.slug}) from MintaAI database`,
    });

    return deleted;
  }

  async listRepositories(projectId: string): Promise<ProjectRepository[]> {
    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }
    return listRepositoriesByProjectRepo(this.db, projectId);
  }

  async associateRepository(
    projectId: string,
    input: AssociateRepositoryInput,
  ): Promise<AssociateRepositoryResult> {
    const parsed = associateRepositoryInputSchema.safeParse({
      ...input,
      projectId,
    });
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid repository payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }

    const gitInfo = await detectGitRepository(parsed.data.localPath);
    const repoPath = gitInfo.rootPath;
    const repoName = parsed.data.name ?? path.basename(repoPath);
    const defaultBranch =
      parsed.data.defaultBranch ?? gitInfo.defaultBranch ?? "main";
    const remoteUrl =
      parsed.data.remoteUrl !== undefined
        ? sanitizeGitRemoteUrl(parsed.data.remoteUrl)
        : gitInfo.remoteUrl;

    const existingRepos = await listRepositoriesByProjectRepo(
      this.db,
      projectId,
    );
    const isPrimary = parsed.data.isPrimary ?? existingRepos.length === 0;

    try {
      const repository = await associateRepositoryRepo(this.db, {
        id: generateId("repo"),
        projectId,
        name: repoName,
        localPath: repoPath,
        defaultBranch,
        remoteUrl,
        isPrimary,
      });

      await this.activity.record({
        projectId,
        actorType: "user",
        action: "repository.associated",
        entityType: "project_repository",
        entityId: repository.id,
        summary: `Associated repository "${repository.name}" with project "${project.name}"`,
        metadataJson: JSON.stringify({
          isGitRepo: gitInfo.isGitRepo,
          defaultBranch: repository.defaultBranch,
          isPrimary: repository.isPrimary,
        }),
      });

      return { repository, gitInfo };
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new CoreServiceError(
          "CONFLICT",
          `Repository at "${repoPath}" is already associated with this project`,
          409,
        );
      }
      throw err;
    }
  }

  async removeRepository(
    projectId: string,
    repositoryId: string,
  ): Promise<void> {
    const repo = await findRepositoryByIdRepo(this.db, repositoryId);
    if (!repo || repo.projectId !== projectId) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Repository "${repositoryId}" was not found for project "${projectId}"`,
        404,
      );
    }

    await removeRepositoryRepo(this.db, repositoryId);

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "repository.removed",
      entityType: "project_repository",
      entityId: repositoryId,
      summary: `Removed repository "${repo.name}"`,
    });
  }

  async setPrimaryRepository(
    projectId: string,
    repositoryId: string,
  ): Promise<ProjectRepository> {
    const updated = await setPrimaryRepositoryRepo(
      this.db,
      projectId,
      repositoryId,
    );
    if (!updated) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Repository "${repositoryId}" was not found for project "${projectId}"`,
        404,
      );
    }

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "repository.primary_changed",
      entityType: "project_repository",
      entityId: updated.id,
      summary: `Set "${updated.name}" as primary repository`,
    });

    return updated;
  }
}

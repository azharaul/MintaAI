import fs from 'node:fs';
import path from 'node:path';
import {
  createSpecification as createSpecificationRepo,
  deleteSpecification as deleteSpecificationRepo,
  getLatestSpecificationVersion,
  getProjectById as getProjectByIdRepo,
  getSpecificationById as getSpecificationByIdRepo,
  listSpecificationsByProject,
  updateSpecification as updateSpecificationRepo,
  type AppDatabase,
} from '@mintaai/database';
import {
  createSpecDocInputSchema,
  generateId,
  nowUtc,
  updateSpecDocInputSchema,
  validatePathWithinRoot,
  type CreateSpecDocInput,
  type SpecDocType,
  type SpecificationDocument,
  type UpdateSpecDocInput,
} from '@mintaai/shared';
import { ActivityService } from './activity.service';
import { CoreServiceError } from './errors';
import { slugifyProjectName } from './project.service';

function sanitizeYamlSingleLineScalar(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeYamlDoubleQuoted(value: string): string {
  return sanitizeYamlSingleLineScalar(value)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
}

export class SpecificationService {
  private readonly activity: ActivityService;

  constructor(private readonly db: AppDatabase, activityService?: ActivityService) {
    this.activity = activityService ?? new ActivityService(db);
  }

  async listByProject(
    projectId: string,
    docType?: SpecDocType,
  ): Promise<SpecificationDocument[]> {
    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError('NOT_FOUND', `Project "${projectId}" was not found`, 404);
    }
    return listSpecificationsByProject(this.db, projectId, docType);
  }

  async getById(id: string): Promise<SpecificationDocument | null> {
    return getSpecificationByIdRepo(this.db, id);
  }

  async createSpecification(
    projectId: string,
    input: CreateSpecDocInput,
  ): Promise<SpecificationDocument> {
    const parsed = createSpecDocInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError('VALIDATION_ERROR', 'Invalid specification payload', 400, {
        issues: parsed.error.issues,
      });
    }

    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError('NOT_FOUND', `Project "${projectId}" was not found`, 404);
    }

    const slug = parsed.data.slug ?? slugifyProjectName(parsed.data.title);
    const latestVersion = await getLatestSpecificationVersion(this.db, projectId, slug);
    const nextVersion = latestVersion + 1;

    const created = await createSpecificationRepo(this.db, {
      id: generateId('spc'),
      projectId,
      docType: parsed.data.docType,
      title: parsed.data.title,
      slug,
      version: nextVersion,
      status: parsed.data.status ?? 'draft',
      contentMd: parsed.data.contentMd,
    });

    await this.activity.record({
      projectId,
      actorType: 'user',
      action: 'specification.created',
      entityType: 'specification',
      entityId: created.id,
      summary: `Created ${created.docType} specification "${created.title}" (v${created.version})`,
    });

    return created;
  }

  async updateSpecification(
    projectId: string,
    specId: string,
    input: UpdateSpecDocInput,
  ): Promise<SpecificationDocument> {
    const parsed = updateSpecDocInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError('VALIDATION_ERROR', 'Invalid specification update payload', 400, {
        issues: parsed.error.issues,
      });
    }

    const existing = await getSpecificationByIdRepo(this.db, specId);
    if (!existing || existing.projectId !== projectId) {
      throw new CoreServiceError('NOT_FOUND', `Specification "${specId}" was not found`, 404);
    }

    // Protect approved specs from silent content overwrite unless creating a new draft version
    if (
      existing.status === 'approved' &&
      parsed.data.contentMd !== undefined &&
      parsed.data.contentMd !== existing.contentMd
    ) {
      if (parsed.data.createNewVersion) {
        const latestVersion = await getLatestSpecificationVersion(
          this.db,
          projectId,
          existing.slug,
        );
        const nextDraft = await createSpecificationRepo(this.db, {
          id: generateId('spc'),
          projectId,
          docType: existing.docType,
          title: parsed.data.title ?? existing.title,
          slug: existing.slug,
          version: latestVersion + 1,
          status: 'draft',
          contentMd: parsed.data.contentMd,
        });

        await this.activity.record({
          projectId,
          actorType: 'user',
          action: 'specification.version_created',
          entityType: 'specification',
          entityId: nextDraft.id,
          summary: `Created draft v${nextDraft.version} of "${nextDraft.title}"`,
        });

        return nextDraft;
      }

      throw new CoreServiceError(
        'CONFLICT',
        'Approved specifications cannot be silently overwritten. Pass createNewVersion: true to create a new draft version.',
        409,
      );
    }

    const updated = await updateSpecificationRepo(this.db, specId, {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.contentMd !== undefined ? { contentMd: parsed.data.contentMd } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    });

    if (!updated) {
      throw new CoreServiceError('NOT_FOUND', `Specification "${specId}" was not found`, 404);
    }

    await this.activity.record({
      projectId,
      actorType: 'user',
      action: 'specification.updated',
      entityType: 'specification',
      entityId: updated.id,
      summary: `Updated specification "${updated.title}" (v${updated.version})`,
    });

    return updated;
  }

  async approveSpecification(
    projectId: string,
    specId: string,
    options: { exportToWorkspace?: boolean } = {},
  ): Promise<SpecificationDocument> {
    const existing = await getSpecificationByIdRepo(this.db, specId);
    if (!existing || existing.projectId !== projectId) {
      throw new CoreServiceError('NOT_FOUND', `Specification "${specId}" was not found`, 404);
    }

    let exportedFilePath: string | null = existing.filePath;
    if (options.exportToWorkspace) {
      const project = await getProjectByIdRepo(this.db, projectId);
      if (project?.localWorkspacePath) {
        const relativeTarget = path.join(
          'docs',
          'mintaai',
          `${existing.docType}-${existing.slug}.md`,
        );
        const safeTarget = await validatePathWithinRoot(
          project.localWorkspacePath,
          relativeTarget,
        );
        await fs.promises.mkdir(path.dirname(safeTarget), { recursive: true });
        const frontmatter = [
          '---',
          `id: ${sanitizeYamlSingleLineScalar(existing.id)}`,
          `title: "${escapeYamlDoubleQuoted(existing.title)}"`,
          `type: ${sanitizeYamlSingleLineScalar(existing.docType)}`,
          `version: ${existing.version}`,
          `status: approved`,
          `updated: ${sanitizeYamlSingleLineScalar(nowUtc())}`,
          '---',
          '',
        ].join('\n');
        await fs.promises.writeFile(safeTarget, `${frontmatter}${existing.contentMd}\n`, 'utf8');
        exportedFilePath = safeTarget;
      }
    }

    const approved = await updateSpecificationRepo(this.db, specId, {
      status: 'approved',
      approvedAt: nowUtc(),
      filePath: exportedFilePath,
    });

    if (!approved) {
      throw new CoreServiceError('NOT_FOUND', `Specification "${specId}" was not found`, 404);
    }

    await this.activity.record({
      projectId,
      actorType: 'user',
      action: 'specification.approved',
      entityType: 'specification',
      entityId: approved.id,
      summary: `Approved ${approved.docType} specification "${approved.title}" (v${approved.version})`,
      metadataJson: JSON.stringify({
        exported: exportedFilePath !== null,
      }),
    });

    return approved;
  }

  async deleteSpecification(projectId: string, specId: string): Promise<void> {
    const existing = await getSpecificationByIdRepo(this.db, specId);
    if (!existing || existing.projectId !== projectId) {
      throw new CoreServiceError('NOT_FOUND', `Specification "${specId}" was not found`, 404);
    }

    await deleteSpecificationRepo(this.db, specId);

    await this.activity.record({
      projectId,
      actorType: 'user',
      action: 'specification.deleted',
      entityType: 'specification',
      entityId: specId,
      summary: `Deleted specification "${existing.title}" (v${existing.version})`,
    });
  }
}

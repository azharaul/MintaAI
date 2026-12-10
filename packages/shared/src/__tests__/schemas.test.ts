import { describe, expect, it } from 'vitest';
import {
  activityLogSchema,
  applicationSettingSchema,
  associateRepositoryInputSchema,
  createActivityLogInputSchema,
  createId,
  createProjectInputSchema,
  generateId,
  gitRepoInfoSchema,
  nowUtc,
  projectRepositorySchema,
  projectSchema,
  safeErrorResponseSchema,
  updateProjectInputSchema,
} from '../index';

describe('ids and timestamps', () => {
  it('generates UTC ISO-8601 timestamps ending in Z', () => {
    const ts = nowUtc();
    expect(ts).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(Number.isNaN(Date.parse(ts))).toBe(false);
  });

  it('generates unique, prefixed ULID-style IDs', () => {
    const a = generateId();
    const b = createId('prj');
    expect(a).toHaveLength(26);
    expect(b).toMatch(/^prj_[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(a).not.toBe(b);
  });
});

describe('domain schemas', () => {
  const ts = '2026-12-10T16:45:00.000Z';

  it('validates Project and ProjectStatus', () => {
    const parsed = projectSchema.parse({
      id: generateId('prj'),
      slug: 'minta-ai',
      name: 'MintaAI',
      description: 'Local-first project hub',
      status: 'active',
      localWorkspacePath: 'C:\\Projects\\MintaAI',
      createdAt: ts,
      updatedAt: ts,
      archivedAt: null,
    });
    expect(parsed.status).toBe('active');

    expect(() =>
      projectSchema.parse({
        ...parsed,
        status: 'deleted',
      }),
    ).toThrow();
  });

  it('validates CreateProjectInput and UpdateProjectInput', () => {
    const createOk = createProjectInputSchema.parse({
      name: '  New Project  ',
      slug: 'new-project',
    });
    expect(createOk.name).toBe('New Project');

    expect(() => createProjectInputSchema.parse({ name: '   ' })).toThrow();
    expect(() =>
      createProjectInputSchema.parse({ name: 'Test', slug: 'Invalid Slug!' }),
    ).toThrow();

    expect(() => updateProjectInputSchema.parse({})).toThrow();
    const updateOk = updateProjectInputSchema.parse({ status: 'paused' });
    expect(updateOk.status).toBe('paused');
  });

  it('validates ProjectRepository and AssociateRepositoryInput', () => {
    const repo = projectRepositorySchema.parse({
      id: generateId('repo'),
      projectId: generateId('prj'),
      name: 'core',
      localPath: '/tmp/minta',
      defaultBranch: 'main',
      remoteUrl: 'https://github.com/org/minta.git',
      isPrimary: true,
      createdAt: ts,
      updatedAt: ts,
    });
    expect(repo.isPrimary).toBe(true);

    const assoc = associateRepositoryInputSchema.parse({
      localPath: '/tmp/minta',
      isPrimary: false,
    });
    expect(assoc.localPath).toBe('/tmp/minta');
  });

  it('validates ActivityLog and CreateActivityLogInput', () => {
    const log = activityLogSchema.parse({
      id: generateId('act'),
      projectId: null,
      actorType: 'user',
      actorId: null,
      action: 'project.created',
      entityType: 'project',
      entityId: 'prj_123',
      summary: 'Created project MintaAI',
      metadataJson: JSON.stringify({ source: 'ui' }),
      createdAt: ts,
    });
    expect(log.action).toBe('project.created');

    expect(() =>
      createActivityLogInputSchema.parse({
        actorType: 'system',
        action: 'invalid_action',
        entityType: 'project',
        summary: 'Bad action format',
      }),
    ).toThrow();

    expect(() =>
      createActivityLogInputSchema.parse({
        actorType: 'system',
        action: 'project.created',
        entityType: 'project',
        summary: 'Bad JSON metadata',
        metadataJson: '{not-json',
      }),
    ).toThrow();
  });

  it('validates ApplicationSetting, GitRepoInfo, and SafeErrorResponse', () => {
    const setting = applicationSettingSchema.parse({
      key: 'ui.theme',
      valueJson: '"dark"',
      scope: 'ui',
      updatedAt: ts,
    });
    expect(setting.scope).toBe('ui');

    const gitInfo = gitRepoInfoSchema.parse({
      isGitRepo: true,
      rootPath: '/tmp/repo',
      currentBranch: 'develop',
      defaultBranch: 'main',
      remoteUrl: null,
      isDirty: false,
      headCommit: '7fc8c9c',
    });
    expect(gitInfo.headCommit).toBe('7fc8c9c');

    const err = safeErrorResponseSchema.parse({
      code: 'VALIDATION_ERROR',
      message: 'Invalid request payload',
      statusCode: 400,
      details: { field: 'name' },
    });
    expect(err.statusCode).toBe(400);
  });
});

import { z } from 'zod';
import type {
  ActivityLog,
  ApplicationSetting,
  AssociateRepositoryInput,
  CreateActivityLogInput,
  CreateProjectInput,
  GitRepoInfo,
  Project,
  ProjectRepository,
  SafeErrorResponse,
  UpdateProjectInput,
} from './types';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ACTION_KEY_REGEX = /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/;
export const SETTING_KEY_REGEX = /^[a-z][a-z0-9_]*(?:\.[a-z0-9_-]+)+$/;

export const utcIsoTimestampSchema = z
  .string()
  .datetime({ offset: false, message: 'Expected UTC ISO-8601 timestamp ending in Z' });

export const projectStatusSchema = z.enum(['active', 'paused', 'archived']);
export const actorTypeSchema = z.enum(['user', 'system', 'agent']);
export const settingScopeSchema = z.enum(['global', 'ui', 'workspace', 'security']);

export const slugSchema = z
  .string()
  .trim()
  .min(1, 'Slug cannot be empty')
  .max(100, 'Slug must be at most 100 characters')
  .regex(SLUG_REGEX, 'Slug must be lowercase alphanumeric with single hyphens');

export const nonEmptyTrimmedString = (fieldName: string, maxLength = 255) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} must be at most ${maxLength} characters`);

export const projectSchema: z.ZodType<Project> = z.object({
  id: nonEmptyTrimmedString('id', 128),
  slug: slugSchema,
  name: nonEmptyTrimmedString('name', 120),
  description: z.string().trim().max(2000).nullable(),
  status: projectStatusSchema,
  localWorkspacePath: z.string().trim().min(1).max(1024).nullable(),
  createdAt: utcIsoTimestampSchema,
  updatedAt: utcIsoTimestampSchema,
  archivedAt: utcIsoTimestampSchema.nullable(),
});

export const createProjectInputSchema: z.ZodType<CreateProjectInput> = z.object({
  name: nonEmptyTrimmedString('name', 120),
  slug: slugSchema.optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  status: projectStatusSchema.optional(),
  localWorkspacePath: z.string().trim().min(1).max(1024).nullable().optional(),
});

export const updateProjectInputSchema: z.ZodType<UpdateProjectInput> = z
  .object({
    name: nonEmptyTrimmedString('name', 120).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    status: projectStatusSchema.optional(),
    localWorkspacePath: z.string().trim().min(1).max(1024).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for project update',
  });

export const projectRepositorySchema: z.ZodType<ProjectRepository> = z.object({
  id: nonEmptyTrimmedString('id', 128),
  projectId: nonEmptyTrimmedString('projectId', 128),
  name: nonEmptyTrimmedString('name', 120),
  localPath: nonEmptyTrimmedString('localPath', 1024),
  defaultBranch: nonEmptyTrimmedString('defaultBranch', 120),
  remoteUrl: z.string().trim().max(1024).nullable(),
  isPrimary: z.boolean(),
  createdAt: utcIsoTimestampSchema,
  updatedAt: utcIsoTimestampSchema,
});

export const associateRepositoryInputSchema: z.ZodType<AssociateRepositoryInput> = z.object({
  projectId: nonEmptyTrimmedString('projectId', 128).optional(),
  name: nonEmptyTrimmedString('name', 120).optional(),
  localPath: nonEmptyTrimmedString('localPath', 1024),
  defaultBranch: nonEmptyTrimmedString('defaultBranch', 120).optional(),
  remoteUrl: z.string().trim().max(1024).nullable().optional(),
  isPrimary: z.boolean().optional(),
});

export const jsonStringSchema = z.string().refine(
  (val) => {
    try {
      JSON.parse(val);
      return true;
    } catch {
      return false;
    }
  },
  { message: 'Must be valid JSON string' },
);

export const activityLogSchema: z.ZodType<ActivityLog> = z.object({
  id: nonEmptyTrimmedString('id', 128),
  projectId: nonEmptyTrimmedString('projectId', 128).nullable(),
  actorType: actorTypeSchema,
  actorId: nonEmptyTrimmedString('actorId', 128).nullable(),
  action: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(ACTION_KEY_REGEX, 'Action must be dot-delimited (e.g. project.created)'),
  entityType: nonEmptyTrimmedString('entityType', 64),
  entityId: nonEmptyTrimmedString('entityId', 128).nullable(),
  summary: nonEmptyTrimmedString('summary', 500),
  metadataJson: jsonStringSchema.nullable(),
  createdAt: utcIsoTimestampSchema,
});

export const createActivityLogInputSchema: z.ZodType<CreateActivityLogInput> = z.object({
  projectId: nonEmptyTrimmedString('projectId', 128).nullable().optional(),
  actorType: actorTypeSchema,
  actorId: nonEmptyTrimmedString('actorId', 128).nullable().optional(),
  action: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(ACTION_KEY_REGEX, 'Action must be dot-delimited (e.g. project.created)'),
  entityType: nonEmptyTrimmedString('entityType', 64),
  entityId: nonEmptyTrimmedString('entityId', 128).nullable().optional(),
  summary: nonEmptyTrimmedString('summary', 500),
  metadataJson: jsonStringSchema.nullable().optional(),
});

export const applicationSettingSchema: z.ZodType<ApplicationSetting> = z.object({
  key: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(SETTING_KEY_REGEX, 'Setting key must be dot-delimited (e.g. ui.theme)'),
  valueJson: jsonStringSchema,
  scope: settingScopeSchema,
  updatedAt: utcIsoTimestampSchema,
});

export const gitRepoInfoSchema: z.ZodType<GitRepoInfo> = z.object({
  isGitRepo: z.boolean(),
  rootPath: nonEmptyTrimmedString('rootPath', 1024),
  currentBranch: nonEmptyTrimmedString('currentBranch', 120).nullable(),
  defaultBranch: nonEmptyTrimmedString('defaultBranch', 120).nullable(),
  remoteUrl: z.string().trim().max(1024).nullable(),
  isDirty: z.boolean(),
  headCommit: z.string().trim().max(64).nullable(),
});

export const safeErrorResponseSchema: z.ZodType<SafeErrorResponse> = z.object({
  code: nonEmptyTrimmedString('code', 64),
  message: nonEmptyTrimmedString('message', 1000),
  statusCode: z.number().int().min(400).max(599).optional(),
  details: z.record(z.unknown()).optional(),
  requestId: nonEmptyTrimmedString('requestId', 128).optional(),
});

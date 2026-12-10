import { desc, sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export type ProjectStatus = 'active' | 'paused' | 'archived';
export type ActorType = 'user' | 'system' | 'agent';
export type SettingScope = 'global' | 'ui' | 'workspace' | 'security';

export const projects = sqliteTable(
  'projects',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    status: text('status').$type<ProjectStatus>().notNull().default('active'),
    localWorkspacePath: text('local_workspace_path'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    archivedAt: text('archived_at'),
  },
  (table) => [
    index('idx_projects_status').on(table.status),
    index('idx_projects_updated_at').on(desc(table.updatedAt)),
    check(
      'chk_projects_status',
      sql`${table.status} IN ('active', 'paused', 'archived')`,
    ),
  ],
);

export const projectRepositories = sqliteTable(
  'project_repositories',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    localPath: text('local_path').notNull(),
    defaultBranch: text('default_branch').notNull().default('main'),
    remoteUrl: text('remote_url'),
    isPrimary: integer('is_primary', { mode: 'boolean' })
      .notNull()
      .default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('uq_project_repositories_project_path').on(
      table.projectId,
      table.localPath,
    ),
    index('idx_project_repositories_project_id').on(table.projectId),
    uniqueIndex('uq_project_repositories_primary')
      .on(table.projectId)
      .where(sql`${table.isPrimary} = 1`),
    check(
      'chk_project_repositories_is_primary',
      sql`${table.isPrimary} IN (0, 1)`,
    ),
  ],
);

export const activityLogs = sqliteTable(
  'activity_logs',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').references(() => projects.id, {
      onDelete: 'set null',
    }),
    actorType: text('actor_type').$type<ActorType>().notNull(),
    actorId: text('actor_id'),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    summary: text('summary').notNull(),
    metadataJson: text('metadata_json'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('idx_activity_logs_project_created').on(
      table.projectId,
      desc(table.createdAt),
    ),
    index('idx_activity_logs_entity').on(table.entityType, table.entityId),
    index('idx_activity_logs_created_at').on(desc(table.createdAt)),
    check(
      'chk_activity_logs_actor_type',
      sql`${table.actorType} IN ('user', 'system', 'agent')`,
    ),
  ],
);

export const applicationSettings = sqliteTable(
  'application_settings',
  {
    key: text('key').primaryKey(),
    valueJson: text('value_json').notNull(),
    scope: text('scope').$type<SettingScope>().notNull().default('global'),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('idx_application_settings_scope').on(table.scope),
    check(
      'chk_application_settings_scope',
      sql`${table.scope} IN ('global', 'ui', 'workspace', 'security')`,
    ),
  ],
);

export type ProjectRow = typeof projects.$inferSelect;
export type NewProjectRow = typeof projects.$inferInsert;

export type ProjectRepositoryRow = typeof projectRepositories.$inferSelect;
export type NewProjectRepositoryRow = typeof projectRepositories.$inferInsert;

export type ActivityLogRow = typeof activityLogs.$inferSelect;
export type NewActivityLogRow = typeof activityLogs.$inferInsert;

export type ApplicationSettingRow = typeof applicationSettings.$inferSelect;
export type NewApplicationSettingRow = typeof applicationSettings.$inferInsert;

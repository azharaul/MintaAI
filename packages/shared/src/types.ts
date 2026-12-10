export type ProjectStatus = 'active' | 'paused' | 'archived';

export type ActorType = 'user' | 'system' | 'agent';

export type SettingScope = 'global' | 'ui' | 'workspace' | 'security';

export interface Project {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  localWorkspacePath: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface CreateProjectInput {
  name: string;
  slug?: string;
  description?: string | null;
  status?: ProjectStatus;
  localWorkspacePath?: string | null;
}

export interface UpdateProjectInput {
  name?: string;
  slug?: string;
  description?: string | null;
  status?: ProjectStatus;
  localWorkspacePath?: string | null;
}

export interface ProjectRepository {
  id: string;
  projectId: string;
  name: string;
  localPath: string;
  defaultBranch: string;
  remoteUrl: string | null;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AssociateRepositoryInput {
  projectId?: string;
  name?: string;
  localPath: string;
  defaultBranch?: string;
  remoteUrl?: string | null;
  isPrimary?: boolean;
}

export interface ActivityLog {
  id: string;
  projectId: string | null;
  actorType: ActorType;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  metadataJson: string | null;
  createdAt: string;
}

export interface CreateActivityLogInput {
  projectId?: string | null;
  actorType: ActorType;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadataJson?: string | null;
}

export interface ApplicationSetting {
  key: string;
  valueJson: string;
  scope: SettingScope;
  updatedAt: string;
}

export interface GitRepoInfo {
  isGitRepo: boolean;
  rootPath: string;
  currentBranch: string | null;
  defaultBranch: string | null;
  remoteUrl: string | null;
  isDirty: boolean;
  headCommit: string | null;
}

export interface SafeErrorResponse {
  code: string;
  message: string;
  statusCode?: number;
  details?: Record<string, unknown>;
  requestId?: string;
}

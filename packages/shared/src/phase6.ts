import { z } from 'zod';

// --- Phase 6: Persistent Workflow, Checkpoints & Integrations Hub ---

export const workflowRunStatusSchema = z.enum([
  'active',
  'paused',
  'blocked',
  'completed',
  'cancelled',
]);
export type WorkflowRunStatus = z.infer<typeof workflowRunStatusSchema>;

export const workflowRunSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  title: z.string().min(1).max(200),
  phase: z.string().min(1).max(80),
  status: workflowRunStatusSchema,
  currentStep: z.string().nullable(),
  resumeNotes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type WorkflowRun = z.infer<typeof workflowRunSchema>;

export const createWorkflowRunInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  phase: z.string().trim().min(1).max(80).default('phase-6'),
  status: workflowRunStatusSchema.default('active'),
  currentStep: z.string().trim().max(400).optional().nullable(),
  resumeNotes: z.string().trim().max(4000).optional().nullable(),
});
export type CreateWorkflowRunInput = z.infer<typeof createWorkflowRunInputSchema>;

export const updateWorkflowRunInputSchema = z.object({
  phase: z.string().trim().min(1).max(80).optional(),
  status: workflowRunStatusSchema.optional(),
  currentStep: z.string().trim().max(400).optional().nullable(),
  resumeNotes: z.string().trim().max(4000).optional().nullable(),
});
export type UpdateWorkflowRunInput = z.infer<typeof updateWorkflowRunInputSchema>;

export const checkpointRecordSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  workflowRunId: z.string().nullable(),
  code: z.string().min(1).max(40),
  phase: z.string().min(1).max(80),
  branch: z.string().nullable(),
  commitSha: z.string().nullable(),
  summary: z.string().min(1).max(2000),
  verificationStatus: z.enum(['verified', 'partial', 'unverified']),
  createdAt: z.string(),
});
export type CheckpointRecord = z.infer<typeof checkpointRecordSchema>;

export const createCheckpointInputSchema = z.object({
  workflowRunId: z.string().trim().min(1).optional().nullable(),
  code: z.string().trim().min(1).max(40).optional(),
  phase: z.string().trim().min(1).max(80),
  branch: z.string().trim().max(120).optional().nullable(),
  commitSha: z.string().trim().max(80).optional().nullable(),
  summary: z.string().trim().min(1).max(2000),
  verificationStatus: z.enum(['verified', 'partial', 'unverified']).default('verified'),
});
export type CreateCheckpointInput = z.infer<typeof createCheckpointInputSchema>;

export interface IntegrationHealthItem {
  id: string;
  name: string;
  category: 'storage' | 'ai' | 'knowledge' | 'editor' | 'git';
  status: 'healthy' | 'configured' | 'unconfigured' | 'degraded';
  summary: string;
  endpointOrPath?: string;
}

export interface IntegrationsOverview {
  checkedAt: string;
  items: IntegrationHealthItem[];
}

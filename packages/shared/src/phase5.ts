import { z } from 'zod';

// --- Phase 5: Zed, MCP Server, Skills & Multi-Agent Runtime (Modules G, H, I, J) ---

export const agentSessionStatusSchema = z.enum([
  'idle',
  'running',
  'blocked',
  'completed',
  'failed',
]);
export type AgentSessionStatus = z.infer<typeof agentSessionStatusSchema>;

export const agentSessionSchema = z.object({
  id: z.string(),
  projectId: z.string().nullable(),
  agentName: z.string().min(1).max(120),
  role: z.string().min(1).max(120),
  clientType: z.enum(['zed', 'mcp', 'web', 'cli', 'subagent']),
  status: agentSessionStatusSchema,
  currentTaskId: z.string().nullable(),
  summary: z.string().nullable(),
  startedAt: z.string(),
  lastHeartbeatAt: z.string(),
  endedAt: z.string().nullable(),
});
export type AgentSession = z.infer<typeof agentSessionSchema>;

export const createAgentSessionInputSchema = z.object({
  projectId: z.string().trim().min(1).optional().nullable(),
  agentName: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120).default('developer'),
  clientType: z.enum(['zed', 'mcp', 'web', 'cli', 'subagent']).default('zed'),
  currentTaskId: z.string().trim().min(1).optional().nullable(),
  summary: z.string().trim().max(2000).optional().nullable(),
});
export type CreateAgentSessionInput = z.infer<typeof createAgentSessionInputSchema>;

export const updateAgentSessionInputSchema = z.object({
  status: agentSessionStatusSchema.optional(),
  currentTaskId: z.string().trim().min(1).optional().nullable(),
  summary: z.string().trim().max(2000).optional().nullable(),
});
export type UpdateAgentSessionInput = z.infer<typeof updateAgentSessionInputSchema>;

export const skillRecordSchema = z.object({
  id: z.string(),
  projectId: z.string().nullable(),
  slug: z.string().min(1).max(100),
  name: z.string().min(1).max(160),
  description: z.string().min(1).max(1000),
  instructionsMd: z.string().min(1),
  tagsJson: z.string(),
  isEnabled: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SkillRecord = z.infer<typeof skillRecordSchema>;

export const createSkillInputSchema = z.object({
  projectId: z.string().trim().min(1).optional().nullable(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(1000),
  instructionsMd: z.string().trim().min(1).max(50000),
  tags: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  isEnabled: z.boolean().default(true),
});
export type CreateSkillInput = z.infer<typeof createSkillInputSchema>;

export const evidenceKindSchema = z.enum([
  'lint',
  'typecheck',
  'unit_test',
  'integration_test',
  'e2e_test',
  'build',
  'security_check',
  'manual_review',
]);
export type EvidenceKind = z.infer<typeof evidenceKindSchema>;

export const evidenceStatusSchema = z.enum(['passed', 'failed', 'skipped']);
export type EvidenceStatus = z.infer<typeof evidenceStatusSchema>;

export const verificationEvidenceSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  taskId: z.string().nullable(),
  kind: evidenceKindSchema,
  status: evidenceStatusSchema,
  command: z.string().nullable(),
  summary: z.string().min(1).max(2000),
  outputExcerpt: z.string().nullable(),
  recordedBy: z.string().min(1).max(120),
  createdAt: z.string(),
});
export type VerificationEvidence = z.infer<typeof verificationEvidenceSchema>;

export const createEvidenceInputSchema = z.object({
  taskId: z.string().trim().min(1).optional().nullable(),
  kind: evidenceKindSchema,
  status: evidenceStatusSchema,
  command: z.string().trim().max(500).optional().nullable(),
  summary: z.string().trim().min(1).max(2000),
  outputExcerpt: z.string().max(10000).optional().nullable(),
  recordedBy: z.string().trim().min(1).max(120).default('lead-agent'),
});
export type CreateEvidenceInput = z.infer<typeof createEvidenceInputSchema>;

export const mcpJsonRpcRequestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number()]).optional(),
  method: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional(),
});
export type McpJsonRpcRequest = z.infer<typeof mcpJsonRpcRequestSchema>;

/**
 * Formats a SkillRecord into a standard Agent Skills SKILL.md document with YAML frontmatter.
 */
export function formatSkillMarkdown(skill: {
  slug: string;
  name: string;
  description: string;
  instructionsMd: string;
}): string {
  const safeDesc = skill.description.replace(/"/g, '\\"');
  return `---\nname: ${skill.slug}\ndescription: "${safeDesc}"\n---\n\n# ${skill.name}\n\n${skill.instructionsMd.trim()}\n`;
}

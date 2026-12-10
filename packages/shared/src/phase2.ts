import { z } from 'zod';
import { nonEmptyTrimmedString, slugSchema, utcIsoTimestampSchema } from './schemas';

// --- AI Providers (Module N) ---

export const aiProviderKindSchema = z.enum([
  'openai_compatible',
  'openai',
  'anthropic',
  'gemini',
  'openrouter',
  'ollama',
  'lm_studio',
]);
export type AiProviderKind = z.infer<typeof aiProviderKindSchema>;

export const aiProviderTestStatusSchema = z.enum(['untested', 'ok', 'error']);
export type AiProviderTestStatus = z.infer<typeof aiProviderTestStatusSchema>;

export interface AiProviderPublic {
  id: string;
  name: string;
  kind: AiProviderKind;
  baseUrl: string;
  defaultModel: string;
  hasApiKey: boolean;
  apiKeyMasked: string | null;
  isDefault: boolean;
  isEnabled: boolean;
  lastTestedAt: string | null;
  lastTestStatus: AiProviderTestStatus;
  createdAt: string;
  updatedAt: string;
}

export const createAiProviderInputSchema = z.object({
  name: nonEmptyTrimmedString('name', 120),
  kind: aiProviderKindSchema.default('openai_compatible'),
  baseUrl: z
    .string()
    .trim()
    .url('baseUrl must be a valid http(s) URL')
    .refine((val) => val.startsWith('http://') || val.startsWith('https://'), {
      message: 'baseUrl must start with http:// or https://',
    }),
  apiKey: z.string().trim().max(512).nullable().optional(),
  defaultModel: nonEmptyTrimmedString('defaultModel', 160),
  isDefault: z.boolean().optional(),
  isEnabled: z.boolean().optional(),
});
export type CreateAiProviderInput = z.infer<typeof createAiProviderInputSchema>;

export const updateAiProviderInputSchema = z
  .object({
    name: nonEmptyTrimmedString('name', 120).optional(),
    kind: aiProviderKindSchema.optional(),
    baseUrl: z
      .string()
      .trim()
      .url('baseUrl must be a valid http(s) URL')
      .refine((val) => val.startsWith('http://') || val.startsWith('https://'), {
        message: 'baseUrl must start with http:// or https://',
      })
      .optional(),
    apiKey: z.string().trim().max(512).nullable().optional(),
    defaultModel: nonEmptyTrimmedString('defaultModel', 160).optional(),
    isDefault: z.boolean().optional(),
    isEnabled: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for provider update',
  });
export type UpdateAiProviderInput = z.infer<typeof updateAiProviderInputSchema>;

export interface AiProviderTestResult {
  ok: boolean;
  status: AiProviderTestStatus;
  latencyMs: number;
  modelsFound: string[];
  message: string;
  testedAt: string;
}

/**
 * Redacts an API key or secret token so only non-sensitive prefix/suffix hints remain.
 */
export function redactSecret(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

// --- Specification Manager (Module C) ---

export const specDocTypeSchema = z.enum([
  'vision',
  'prd',
  'requirements',
  'architecture',
  'tech_spec',
  'database',
  'api',
  'ui_ux',
  'user_flows',
  'roadmap',
  'testing',
  'security',
  'deployment',
  'adr',
]);
export type SpecDocType = z.infer<typeof specDocTypeSchema>;

export const specDocStatusSchema = z.enum(['draft', 'in_review', 'approved', 'superseded']);
export type SpecDocStatus = z.infer<typeof specDocStatusSchema>;

export interface SpecificationDocument {
  id: string;
  projectId: string;
  docType: SpecDocType;
  title: string;
  slug: string;
  version: number;
  status: SpecDocStatus;
  contentMd: string;
  filePath: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const createSpecDocInputSchema = z.object({
  docType: specDocTypeSchema,
  title: nonEmptyTrimmedString('title', 180),
  slug: slugSchema.optional(),
  contentMd: z.string().max(200_000),
  status: specDocStatusSchema.optional(),
});
export type CreateSpecDocInput = z.infer<typeof createSpecDocInputSchema>;

export const updateSpecDocInputSchema = z
  .object({
    title: nonEmptyTrimmedString('title', 180).optional(),
    contentMd: z.string().max(200_000).optional(),
    status: specDocStatusSchema.optional(),
    createNewVersion: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for specification update',
  });
export type UpdateSpecDocInput = z.infer<typeof updateSpecDocInputSchema>;

// --- AI Chat Workspace (Module O) ---

export const chatModeSchema = z.enum([
  'general',
  'brainstorm',
  'plan',
  'research',
  'architecture',
  'requirements',
  'review',
]);
export type ChatMode = z.infer<typeof chatModeSchema>;

export const chatMessageRoleSchema = z.enum(['system', 'user', 'assistant']);
export type ChatMessageRole = z.infer<typeof chatMessageRoleSchema>;

export interface ChatThread {
  id: string;
  projectId: string | null;
  providerId: string | null;
  title: string;
  mode: ChatMode;
  modelOverride: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  role: ChatMessageRole;
  content: string;
  contextSourcesJson: string | null;
  modelUsed: string | null;
  createdAt: string;
}

export const createChatThreadInputSchema = z.object({
  projectId: nonEmptyTrimmedString('projectId', 128).nullable().optional(),
  providerId: nonEmptyTrimmedString('providerId', 128).nullable().optional(),
  title: nonEmptyTrimmedString('title', 180).optional(),
  mode: chatModeSchema.default('general'),
  modelOverride: nonEmptyTrimmedString('modelOverride', 160).nullable().optional(),
});
export type CreateChatThreadInput = z.infer<typeof createChatThreadInputSchema>;

export const sendChatMessageInputSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(32_000),
  providerId: nonEmptyTrimmedString('providerId', 128).optional(),
  modelOverride: nonEmptyTrimmedString('modelOverride', 160).optional(),
  attachSpecIds: z.array(nonEmptyTrimmedString('specId', 128)).max(10).optional(),
});
export type SendChatMessageInput = z.infer<typeof sendChatMessageInputSchema>;

// --- AI Product Planner (Module B) ---

export const plannerArtifactTypeSchema = z.enum([
  'prd',
  'requirements',
  'architecture',
  'roadmap',
  'tech_spec',
]);
export type PlannerArtifactType = z.infer<typeof plannerArtifactTypeSchema>;

export const generatePlanDraftInputSchema = z.object({
  projectId: nonEmptyTrimmedString('projectId', 128),
  artifactType: plannerArtifactTypeSchema,
  ideaPrompt: z.string().trim().min(10, 'Describe your idea in at least 10 characters').max(16_000),
  constraints: z.string().trim().max(4000).optional(),
  providerId: nonEmptyTrimmedString('providerId', 128).optional(),
  modelOverride: nonEmptyTrimmedString('modelOverride', 160).optional(),
});
export type GeneratePlanDraftInput = z.infer<typeof generatePlanDraftInputSchema>;

export const approvePlanDraftInputSchema = z.object({
  projectId: nonEmptyTrimmedString('projectId', 128),
  docType: specDocTypeSchema,
  title: nonEmptyTrimmedString('title', 180),
  contentMd: z.string().trim().min(10).max(200_000),
  approveImmediately: z.boolean().default(true),
  exportToWorkspace: z.boolean().default(false),
});
export type ApprovePlanDraftInput = z.infer<typeof approvePlanDraftInputSchema>;

export interface PlanDraftResult {
  artifactType: PlannerArtifactType;
  suggestedTitle: string;
  contentMd: string;
  modelUsed: string;
  providerName: string;
  generatedAt: string;
}

export const planDraftResultSchema: z.ZodType<PlanDraftResult> = z.object({
  artifactType: plannerArtifactTypeSchema,
  suggestedTitle: nonEmptyTrimmedString('suggestedTitle', 180),
  contentMd: z.string().min(1),
  modelUsed: nonEmptyTrimmedString('modelUsed', 160),
  providerName: nonEmptyTrimmedString('providerName', 120),
  generatedAt: utcIsoTimestampSchema,
});

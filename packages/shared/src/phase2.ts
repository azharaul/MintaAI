import { z } from "zod";
import {
  nonEmptyTrimmedString,
  slugSchema,
  utcIsoTimestampSchema,
} from "./schemas";

// --- AI Providers (Module N) ---

export const aiProviderKindSchema = z.enum([
  "openai_compatible",
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
  "ollama",
  "lm_studio",
]);
export type AiProviderKind = z.infer<typeof aiProviderKindSchema>;

export const aiProviderTestStatusSchema = z.enum(["untested", "ok", "error"]);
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
  name: nonEmptyTrimmedString("name", 120),
  kind: aiProviderKindSchema.default("openai_compatible"),
  baseUrl: z
    .string()
    .trim()
    .url("baseUrl must be a valid http(s) URL")
    .refine((val) => val.startsWith("http://") || val.startsWith("https://"), {
      message: "baseUrl must start with http:// or https://",
    }),
  apiKey: z.string().trim().max(512).nullable().optional(),
  defaultModel: nonEmptyTrimmedString("defaultModel", 160),
  isDefault: z.boolean().optional(),
  isEnabled: z.boolean().optional(),
});
export type CreateAiProviderInput = z.infer<typeof createAiProviderInputSchema>;

export const updateAiProviderInputSchema = z
  .object({
    name: nonEmptyTrimmedString("name", 120).optional(),
    kind: aiProviderKindSchema.optional(),
    baseUrl: z
      .string()
      .trim()
      .url("baseUrl must be a valid http(s) URL")
      .refine(
        (val) => val.startsWith("http://") || val.startsWith("https://"),
        {
          message: "baseUrl must start with http:// or https://",
        },
      )
      .optional(),
    apiKey: z.string().trim().max(512).nullable().optional(),
    defaultModel: nonEmptyTrimmedString("defaultModel", 160).optional(),
    isDefault: z.boolean().optional(),
    isEnabled: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for provider update",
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
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

// --- Specification Manager (Module C) ---

export const specDocTypeSchema = z.enum([
  "vision",
  "prd",
  "requirements",
  "architecture",
  "tech_spec",
  "database",
  "api",
  "ui_ux",
  "user_flows",
  "roadmap",
  "testing",
  "security",
  "deployment",
  "adr",
]);
export type SpecDocType = z.infer<typeof specDocTypeSchema>;

export const specDocStatusSchema = z.enum([
  "draft",
  "in_review",
  "approved",
  "superseded",
]);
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
  title: nonEmptyTrimmedString("title", 180),
  slug: slugSchema.optional(),
  contentMd: z.string().max(200_000),
  status: specDocStatusSchema.optional(),
});
export type CreateSpecDocInput = z.infer<typeof createSpecDocInputSchema>;

export const updateSpecDocInputSchema = z
  .object({
    title: nonEmptyTrimmedString("title", 180).optional(),
    contentMd: z.string().max(200_000).optional(),
    status: specDocStatusSchema.optional(),
    createNewVersion: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for specification update",
  });
export type UpdateSpecDocInput = z.infer<typeof updateSpecDocInputSchema>;

// --- AI Chat Workspace (Module O) ---

export const chatModeSchema = z.enum([
  "general",
  "brainstorm",
  "plan",
  "research",
  "architecture",
  "requirements",
  "review",
]);
export type ChatMode = z.infer<typeof chatModeSchema>;

export const chatMessageRoleSchema = z.enum(["system", "user", "assistant"]);
export type ChatMessageRole = z.infer<typeof chatMessageRoleSchema>;

export interface ChatThread {
  id: string;
  projectId: string | null;
  providerId: string | null;
  title: string;
  mode: ChatMode;
  modelOverride: string | null;
  archivedAt: string | null;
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
  projectId: nonEmptyTrimmedString("projectId", 128).nullable().optional(),
  providerId: nonEmptyTrimmedString("providerId", 128).nullable().optional(),
  title: nonEmptyTrimmedString("title", 180).optional(),
  mode: chatModeSchema.default("general"),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160)
    .nullable()
    .optional(),
});
export type CreateChatThreadInput = z.infer<typeof createChatThreadInputSchema>;

export const sendChatMessageInputSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(32_000),
  providerId: nonEmptyTrimmedString("providerId", 128).optional(),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160).optional(),
  attachSpecIds: z
    .array(nonEmptyTrimmedString("specId", 128))
    .max(10)
    .optional(),
});
export type SendChatMessageInput = z.infer<typeof sendChatMessageInputSchema>;

export const updateChatThreadInputSchema = z
  .object({
    title: nonEmptyTrimmedString("title", 180).optional(),
    archived: z.boolean().optional(),
  })
  .refine((data) => data.title !== undefined || data.archived !== undefined, {
    message: "At least one of title or archived must be provided",
  });
export type UpdateChatThreadInput = z.infer<typeof updateChatThreadInputSchema>;

export const editChatMessageInputSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(32_000),
  providerId: nonEmptyTrimmedString("providerId", 128).optional(),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160).optional(),
  attachSpecIds: z
    .array(nonEmptyTrimmedString("specId", 128))
    .max(10)
    .optional(),
});
export type EditChatMessageInput = z.infer<typeof editChatMessageInputSchema>;

// --- AI Product Planner (Module B) ---

export const plannerArtifactTypeSchema = z.enum([
  "prd",
  "requirements",
  "architecture",
  "ui_ux",
  "tech_spec",
  "roadmap",
]);
export type PlannerArtifactType = z.infer<typeof plannerArtifactTypeSchema>;

export const generatePlanDraftInputSchema = z.object({
  projectId: nonEmptyTrimmedString("projectId", 128),
  artifactType: plannerArtifactTypeSchema,
  ideaPrompt: z
    .string()
    .trim()
    .min(10, "Describe your idea in at least 10 characters")
    .max(16_000),
  constraints: z.string().trim().max(4000).optional(),
  discoveryContext: z.string().trim().max(32_000).optional(),
  providerId: nonEmptyTrimmedString("providerId", 128).optional(),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160).optional(),
});
export type GeneratePlanDraftInput = z.infer<
  typeof generatePlanDraftInputSchema
>;

// --- Interactive Grill-Me Discovery Interview ---

export const grillMeAnswerSchema = z.object({
  questionId: nonEmptyTrimmedString("questionId", 80),
  question: z.string().trim().min(1).max(1000),
  answer: z.string().trim().min(1).max(4000),
});
export type GrillMeAnswer = z.infer<typeof grillMeAnswerSchema>;

export const grillMeRoundHistorySchema = z.object({
  round: z.number().int().min(1).max(12),
  answers: z.array(grillMeAnswerSchema).min(1).max(8),
});
export type GrillMeRoundHistory = z.infer<typeof grillMeRoundHistorySchema>;

export const grillMeRoundInputSchema = z.object({
  projectId: nonEmptyTrimmedString("projectId", 128),
  ideaPrompt: z
    .string()
    .trim()
    .min(3, "Describe your idea in at least 3 characters")
    .max(16_000),
  constraints: z.string().trim().max(4000).optional(),
  targetArtifact: plannerArtifactTypeSchema.optional(),
  targetArtifacts: z.array(plannerArtifactTypeSchema).min(1).max(6).optional(),
  history: z.array(grillMeRoundHistorySchema).max(10).default([]),
  providerId: nonEmptyTrimmedString("providerId", 128).optional(),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160).optional(),
});
export type GrillMeRoundInput = z.input<typeof grillMeRoundInputSchema>;

export const generatePlanBundleInputSchema = z.object({
  projectId: nonEmptyTrimmedString("projectId", 128),
  artifactTypes: z
    .array(plannerArtifactTypeSchema)
    .min(1, "Select at least one document to generate")
    .max(6)
    .default([
      "prd",
      "requirements",
      "architecture",
      "ui_ux",
      "tech_spec",
      "roadmap",
    ]),
  ideaPrompt: z
    .string()
    .trim()
    .min(3, "Describe your idea in at least 3 characters")
    .max(16_000),
  constraints: z.string().trim().max(4000).optional(),
  discoveryContext: z.string().trim().max(32_000).optional(),
  providerId: nonEmptyTrimmedString("providerId", 128).optional(),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160).optional(),
});
export type GeneratePlanBundleInput = z.input<
  typeof generatePlanBundleInputSchema
>;

export const approvePlanBundleItemSchema = z.object({
  docType: specDocTypeSchema,
  title: nonEmptyTrimmedString("title", 180),
  contentMd: z.string().trim().min(10).max(200_000),
});
export type ApprovePlanBundleItem = z.infer<typeof approvePlanBundleItemSchema>;

export const approvePlanBundleInputSchema = z.object({
  projectId: nonEmptyTrimmedString("projectId", 128),
  items: z.array(approvePlanBundleItemSchema).min(1).max(10),
  approveImmediately: z.boolean().default(true),
  exportToWorkspace: z.boolean().default(false),
  exportToVault: z.boolean().default(false),
  autoCreateVault: z.boolean().default(false),
  vaultName: z.string().trim().max(120).optional(),
  vaultRootPath: z.string().trim().max(1000).optional(),
  vaultSubfolder: z.string().trim().max(120).optional(),
  settledDecisions: z
    .array(z.string().trim().min(1).max(600))
    .max(25)
    .optional(),
});
export type ApprovePlanBundleInput = z.input<
  typeof approvePlanBundleInputSchema
>;

// --- Conversational Multi-File AI Revision (Staging Chat) ---

export const reviseBundleDraftItemSchema = z.object({
  artifactType: plannerArtifactTypeSchema,
  title: nonEmptyTrimmedString("title", 180),
  contentMd: z.string().min(1).max(200_000),
});
export type ReviseBundleDraftItem = z.infer<typeof reviseBundleDraftItemSchema>;

export const reviseBundleMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(8000),
});
export type ReviseBundleMessage = z.infer<typeof reviseBundleMessageSchema>;

export const revisePlanBundleInputSchema = z.object({
  projectId: nonEmptyTrimmedString("projectId", 128),
  instruction: z
    .string()
    .trim()
    .min(3, "Tell the AI what you want to change")
    .max(8000),
  drafts: z.array(reviseBundleDraftItemSchema).min(1).max(6),
  conversationHistory: z.array(reviseBundleMessageSchema).max(20).default([]),
  providerId: nonEmptyTrimmedString("providerId", 128).optional(),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160).optional(),
});
export type RevisePlanBundleInput = z.input<typeof revisePlanBundleInputSchema>;

export interface ReviseBundleFileUpdate {
  artifactType: PlannerArtifactType;
  title: string;
  contentMd: string;
  changeSummary: string;
}

export interface RevisePlanBundleResult {
  assistantReply: string;
  updates: ReviseBundleFileUpdate[];
  modelUsed: string;
  providerName: string;
  revisedAt: string;
}

// --- AI Workspace Bootstrap (Tasks, ADRs, Memory, Workflow, Verification Checklist) ---

export const bootstrapWorkspaceTargetSchema = z.enum([
  "tasks",
  "adrs",
  "memory",
  "workflow",
  "evidence_checklist",
]);
export type BootstrapWorkspaceTarget = z.infer<
  typeof bootstrapWorkspaceTargetSchema
>;

export const bootstrapWorkspaceInputSchema = z.object({
  projectId: nonEmptyTrimmedString("projectId", 128),
  targets: z
    .array(bootstrapWorkspaceTargetSchema)
    .min(1, "Select at least one workspace target to generate")
    .max(5)
    .default(["tasks", "adrs", "memory", "workflow", "evidence_checklist"]),
  providerId: nonEmptyTrimmedString("providerId", 128).optional(),
  modelOverride: nonEmptyTrimmedString("modelOverride", 160).optional(),
});
export type BootstrapWorkspaceInput = z.input<
  typeof bootstrapWorkspaceInputSchema
>;

export interface BootstrapWorkspaceResult {
  projectId: string;
  targets: BootstrapWorkspaceTarget[];
  milestonesCreated: number;
  tasksCreated: number;
  dependenciesCreated: number;
  adrsCreated: number;
  vaultAdrsWritten: number;
  memoriesCreated: number;
  workflowsCreated: number;
  checkpointsCreated: number;
  checklistItemsCreated: number;
  modelUsed: string;
  providerName: string;
  bootstrappedAt: string;
}

export const grillMeQuestionSchema = z.object({
  id: nonEmptyTrimmedString("id", 80),
  category: nonEmptyTrimmedString("category", 60),
  question: z.string().trim().min(1).max(1000),
  whyItMatters: z.string().trim().min(1).max(600),
  recommendedAnswer: z.string().trim().min(1).max(600),
  quickOptions: z.array(z.string().trim().min(1).max(240)).max(5).default([]),
});
export type GrillMeQuestion = z.infer<typeof grillMeQuestionSchema>;

export interface GrillMeRoundResult {
  round: number;
  summary: string;
  settledDecisions: string[];
  questions: GrillMeQuestion[];
  isReadyForSpec: boolean;
  synthesizedBrief: string;
  modelUsed: string;
  providerName: string;
  generatedAt: string;
}

export const approvePlanDraftInputSchema = z.object({
  projectId: nonEmptyTrimmedString("projectId", 128),
  docType: specDocTypeSchema,
  title: nonEmptyTrimmedString("title", 180),
  contentMd: z.string().trim().min(10).max(200_000),
  approveImmediately: z.boolean().default(true),
  exportToWorkspace: z.boolean().default(false),
  exportToVault: z.boolean().default(false),
});
export type ApprovePlanDraftInput = z.input<typeof approvePlanDraftInputSchema>;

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
  suggestedTitle: nonEmptyTrimmedString("suggestedTitle", 180),
  contentMd: z.string().min(1),
  modelUsed: nonEmptyTrimmedString("modelUsed", 160),
  providerName: nonEmptyTrimmedString("providerName", 120),
  generatedAt: utcIsoTimestampSchema,
});

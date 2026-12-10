import crypto from 'node:crypto';
import { z } from 'zod';
import { nonEmptyTrimmedString } from './schemas';

// --- Obsidian Vault & Knowledge (Module E) ---

export interface ObsidianVaultMapping {
  id: string;
  projectId: string;
  vaultName: string;
  vaultRootPath: string;
  projectSubfolder: string;
  autoIndex: boolean;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const configureVaultInputSchema = z.object({
  vaultName: nonEmptyTrimmedString('vaultName', 120),
  vaultRootPath: nonEmptyTrimmedString('vaultRootPath', 1024),
  projectSubfolder: z.string().trim().max(512).default(''),
  autoIndex: z.boolean().default(true),
});
export type ConfigureVaultInput = z.infer<typeof configureVaultInputSchema>;

export interface KnowledgeNote {
  id: string;
  projectId: string;
  vaultMappingId: string;
  relativePath: string;
  title: string;
  frontmatterJson: string | null;
  tagsJson: string;
  wikilinksJson: string;
  contentMd: string;
  contentHash: string;
  updatedAt: string;
}

export interface KnowledgeSearchResult {
  noteId: string;
  projectId: string;
  relativePath: string;
  title: string;
  snippet: string;
  tags: string[];
  wikilinks: string[];
  obsidianUri: string | null;
  updatedAt: string;
}

export const createVaultNoteInputSchema = z.object({
  projectId: nonEmptyTrimmedString('projectId', 128),
  relativePath: nonEmptyTrimmedString('relativePath', 512),
  title: nonEmptyTrimmedString('title', 180),
  contentMd: z.string().max(200_000),
  tags: z.array(z.string().trim().min(1).max(64)).max(25).optional(),
});
export type CreateVaultNoteInput = z.infer<typeof createVaultNoteInputSchema>;

export interface ParsedMarkdownMeta {
  title: string;
  frontmatter: Record<string, string | string[]>;
  tags: string[];
  wikilinks: string[];
  body: string;
  contentHash: string;
}

/**
 * Parses YAML frontmatter, tags, [[wikilinks]], and H1 title from an Obsidian-compatible Markdown file.
 */
export function parseMarkdownDocument(
  rawMd: string,
  fallbackFilename: string,
): ParsedMarkdownMeta {
  const normalized = rawMd.replace(/\r\n/g, '\n');
  const contentHash = crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');

  const frontmatter: Record<string, string | string[]> = {};
  let body = normalized;

  if (normalized.startsWith('---\n')) {
    const endIdx = normalized.indexOf('\n---\n', 4);
    if (endIdx !== -1) {
      const fmBlock = normalized.slice(4, endIdx);
      body = normalized.slice(endIdx + 5);
      let currentArrayKey: string | null = null;

      for (const rawLine of fmBlock.split('\n')) {
        const line = rawLine.trimEnd();
        if (!line.trim() || line.trim().startsWith('#')) continue;

        const listMatch = /^\s*-\s+(.+)$/.exec(line);
        if (listMatch?.[1] && currentArrayKey) {
          const existing = frontmatter[currentArrayKey];
          const val = listMatch[1].trim().replace(/^["']|["']$/g, '');
          if (Array.isArray(existing)) {
            existing.push(val);
          } else {
            frontmatter[currentArrayKey] = [val];
          }
          continue;
        }

        const kvMatch = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
        if (kvMatch?.[1]) {
          const key = kvMatch[1].trim();
          const rawVal = (kvMatch[2] ?? '').trim();
          if (rawVal === '') {
            currentArrayKey = key;
            frontmatter[key] = [];
          } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
            currentArrayKey = null;
            frontmatter[key] = rawVal
              .slice(1, -1)
              .split(',')
              .map((s) => s.trim().replace(/^["']|["']$/g, ''))
              .filter(Boolean);
          } else {
            currentArrayKey = null;
            frontmatter[key] = rawVal.replace(/^["']|["']$/g, '');
          }
        }
      }
    }
  }

  // Extract tags from frontmatter + inline #tags
  const tagSet = new Set<string>();
  const fmTags = frontmatter['tags'];
  if (Array.isArray(fmTags)) {
    for (const t of fmTags) tagSet.add(t.replace(/^#/, ''));
  } else if (typeof fmTags === 'string' && fmTags.length > 0) {
    for (const t of fmTags.split(/[,\s]+/)) {
      if (t) tagSet.add(t.replace(/^#/, ''));
    }
  }
  for (const match of body.matchAll(/(?:^|\s)#([a-zA-Z][a-zA-Z0-9/_-]{1,50})/g)) {
    if (match[1]) tagSet.add(match[1]);
  }

  // Extract [[wikilinks]] (supporting [[Note|Alias]] and [[Note#Heading]])
  const linkSet = new Set<string>();
  for (const match of body.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)) {
    const target = match[1]?.trim();
    if (target) linkSet.add(target);
  }

  // Resolve title: frontmatter.title -> first # Heading -> fallback filename
  let title = '';
  if (typeof frontmatter['title'] === 'string' && frontmatter['title'].trim()) {
    title = frontmatter['title'].trim();
  } else {
    const h1Match = /^#\s+(.+)$/m.exec(body);
    if (h1Match?.[1]) {
      title = h1Match[1].trim();
    } else {
      title = fallbackFilename.replace(/\.md$/i, '');
    }
  }

  return {
    title,
    frontmatter,
    tags: Array.from(tagSet),
    wikilinks: Array.from(linkSet),
    body: body.trim(),
    contentHash,
  };
}

/**
 * Builds a safe Obsidian URI (`obsidian://open?vault=...&file=...`).
 */
export function buildObsidianUri(vaultName: string, relativePath: string): string {
  const cleanRel = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  return `obsidian://open?vault=${encodeURIComponent(vaultName)}&file=${encodeURIComponent(cleanRel)}`;
}

// --- Persistent Memory (Module F) ---

export const memoryCategorySchema = z.enum([
  'architecture_decision',
  'convention',
  'constraint',
  'troubleshooting',
  'domain_fact',
  'workflow_note',
  'preference',
  'lesson_learned',
  'handover',
]);
export type MemoryCategory = z.infer<typeof memoryCategorySchema>;

export const memoryVerificationStatusSchema = z.enum([
  'unverified',
  'agent_reported',
  'verified',
  'human_confirmed',
]);
export type MemoryVerificationStatus = z.infer<typeof memoryVerificationStatusSchema>;

export interface MemoryItem {
  id: string;
  projectId: string | null;
  category: MemoryCategory;
  title: string;
  content: string;
  provenance: string;
  verificationStatus: MemoryVerificationStatus;
  sourceNotePath: string | null;
  createdAt: string;
  updatedAt: string;
}

export const createMemoryInputSchema = z.object({
  projectId: nonEmptyTrimmedString('projectId', 128).nullable().optional(),
  category: memoryCategorySchema,
  title: nonEmptyTrimmedString('title', 180),
  content: z.string().trim().min(1, 'Memory content is required').max(16_000),
  provenance: nonEmptyTrimmedString('provenance', 255).default('user:manual'),
  verificationStatus: memoryVerificationStatusSchema.default('unverified'),
  sourceNotePath: z.string().trim().max(512).nullable().optional(),
});
export type CreateMemoryInput = z.infer<typeof createMemoryInputSchema>;

export const updateMemoryInputSchema = z
  .object({
    title: nonEmptyTrimmedString('title', 180).optional(),
    content: z.string().trim().min(1).max(16_000).optional(),
    category: memoryCategorySchema.optional(),
    verificationStatus: memoryVerificationStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for memory update',
  });
export type UpdateMemoryInput = z.infer<typeof updateMemoryInputSchema>;

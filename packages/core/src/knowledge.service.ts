import fs from "node:fs";
import path from "node:path";
import {
  createMemoryItem,
  deleteKnowledgeNoteAndIndex,
  deleteMemoryItem,
  getProjectById as getProjectByIdRepo,
  getVaultMappingByProject,
  listKnowledgeNotesByProject,
  listMemoryItems,
  markVaultSynced,
  searchKnowledgeNotesFts,
  updateMemoryItem,
  upsertKnowledgeNoteAndIndex,
  upsertVaultMapping,
  type AppDatabase,
} from "@mintaai/database";
import {
  buildObsidianUri,
  configureVaultInputSchema,
  createMemoryInputSchema,
  createVaultNoteInputSchema,
  generateId,
  isSensitivePath,
  nowUtc,
  parseMarkdownDocument,
  updateMemoryInputSchema,
  validatePathWithinRoot,
  type ConfigureVaultInput,
  type CreateMemoryInput,
  type CreateVaultNoteInput,
  type KnowledgeNote,
  type KnowledgeSearchResult,
  type MemoryCategory,
  type MemoryItem,
  type ObsidianVaultMapping,
  type UpdateMemoryInput,
} from "@mintaai/shared";
import { ActivityService } from "./activity.service";
import { CoreServiceError } from "./errors";
import {
  assertSafeLocalDirectoryInput,
  resolveExistingDirectory,
} from "./git-detector";

export interface VaultSyncSummary {
  vaultMappingId: string;
  scannedFiles: number;
  indexedNotes: number;
  unchangedNotes: number;
  removedNotes: number;
  skippedSensitive: number;
  syncedAt: string;
}

const IGNORED_DIRS = new Set([
  ".obsidian",
  ".git",
  "node_modules",
  ".trash",
  ".next",
]);

function sanitizeYamlSingleLineScalar(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function escapeYamlDoubleQuoted(value: string): string {
  return sanitizeYamlSingleLineScalar(value)
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');
}

async function walkMarkdownFiles(
  rootDir: string,
  currentDir: string,
  results: string[],
  counters: { skippedSensitive: number },
  maxFiles = 500,
  visitedDirs = new Set<string>(),
): Promise<void> {
  if (results.length >= maxFiles) return;
  let canonicalCurrent: string;
  try {
    canonicalCurrent = await fs.promises.realpath(currentDir);
  } catch {
    counters.skippedSensitive += 1;
    return;
  }
  if (visitedDirs.has(canonicalCurrent)) return;
  visitedDirs.add(canonicalCurrent);

  const entries = await fs.promises.readdir(canonicalCurrent, {
    withFileTypes: true,
  });
  for (const entry of entries) {
    if (results.length >= maxFiles) break;
    if (IGNORED_DIRS.has(entry.name.toLowerCase())) {
      counters.skippedSensitive += 1;
      continue;
    }

    const fullPath = path.join(canonicalCurrent, entry.name);
    const relFromRoot = path.relative(rootDir, fullPath);
    if (isSensitivePath(relFromRoot)) {
      counters.skippedSensitive += 1;
      continue;
    }

    if (entry.isSymbolicLink()) {
      try {
        const safePath = await validatePathWithinRoot(rootDir, fullPath);
        const stat = await fs.promises.stat(safePath);
        if (stat.isDirectory()) {
          await walkMarkdownFiles(
            rootDir,
            safePath,
            results,
            counters,
            maxFiles,
            visitedDirs,
          );
        } else if (stat.isFile() && entry.name.toLowerCase().endsWith(".md")) {
          results.push(safePath);
        }
      } catch {
        counters.skippedSensitive += 1;
      }
    } else if (entry.isDirectory()) {
      try {
        const safeDir = await validatePathWithinRoot(rootDir, fullPath);
        await walkMarkdownFiles(
          rootDir,
          safeDir,
          results,
          counters,
          maxFiles,
          visitedDirs,
        );
      } catch {
        counters.skippedSensitive += 1;
      }
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      try {
        const safePath = await validatePathWithinRoot(rootDir, fullPath);
        results.push(safePath);
      } catch {
        counters.skippedSensitive += 1;
      }
    }
  }
}

function safeParseStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export class KnowledgeService {
  private readonly activity: ActivityService;

  constructor(
    private readonly db: AppDatabase,
    activityService?: ActivityService,
  ) {
    this.activity = activityService ?? new ActivityService(db);
  }

  async getVaultMapping(
    projectId: string,
  ): Promise<ObsidianVaultMapping | null> {
    return getVaultMappingByProject(this.db, projectId);
  }

  async configureVault(
    projectId: string,
    input: ConfigureVaultInput,
  ): Promise<ObsidianVaultMapping> {
    const parsed = configureVaultInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid vault configuration payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const project = await getProjectByIdRepo(this.db, projectId);
    if (!project) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Project "${projectId}" was not found`,
        404,
      );
    }

    const canonicalRoot = await resolveExistingDirectory(
      parsed.data.vaultRootPath,
    );
    const cleanSubfolder = parsed.data.projectSubfolder
      .replace(/\\/g, "/")
      .replace(/^\/+|\/+$/g, "");

    if (cleanSubfolder.length > 0) {
      await validatePathWithinRoot(canonicalRoot, cleanSubfolder);
    }

    const saved = await upsertVaultMapping(this.db, {
      id: generateId("vlt"),
      projectId,
      vaultName: parsed.data.vaultName,
      vaultRootPath: canonicalRoot,
      projectSubfolder: cleanSubfolder,
      autoIndex: parsed.data.autoIndex,
    });

    await this.activity.record({
      projectId,
      actorType: "user",
      action: "vault.configured",
      entityType: "obsidian_vault",
      entityId: saved.id,
      summary: `Configured Obsidian vault "${saved.vaultName}" for project "${project.name}"`,
    });

    return saved;
  }

  async syncVault(projectId: string): Promise<VaultSyncSummary> {
    const mapping = await getVaultMappingByProject(this.db, projectId);
    if (!mapping) {
      throw new CoreServiceError(
        "NOT_FOUND",
        "No Obsidian vault mapping is configured for this project",
        404,
      );
    }

    const scanRoot = mapping.projectSubfolder
      ? await validatePathWithinRoot(
          mapping.vaultRootPath,
          mapping.projectSubfolder,
        )
      : await resolveExistingDirectory(mapping.vaultRootPath);

    await fs.promises.mkdir(scanRoot, { recursive: true });

    const files: string[] = [];
    const counters = { skippedSensitive: 0 };
    await walkMarkdownFiles(scanRoot, scanRoot, files, counters);

    const existingNotes = await listKnowledgeNotesByProject(this.db, projectId);
    const existingByPath = new Map(
      existingNotes.map((n) => [n.relativePath, n]),
    );
    const seenPaths = new Set<string>();

    let indexedNotes = 0;
    let unchangedNotes = 0;

    for (const fullPath of files) {
      const relativePath = path
        .relative(scanRoot, fullPath)
        .replace(/\\/g, "/");
      seenPaths.add(relativePath);

      const rawMd = await fs.promises.readFile(fullPath, "utf8");
      const parsed = parseMarkdownDocument(rawMd, path.basename(fullPath));

      const prev = existingByPath.get(relativePath);
      if (prev && prev.contentHash === parsed.contentHash) {
        unchangedNotes += 1;
        continue;
      }

      await upsertKnowledgeNoteAndIndex(this.db, {
        id: prev?.id ?? generateId("nte"),
        projectId,
        vaultMappingId: mapping.id,
        relativePath,
        title: parsed.title,
        frontmatterJson:
          Object.keys(parsed.frontmatter).length > 0
            ? JSON.stringify(parsed.frontmatter)
            : null,
        tagsJson: JSON.stringify(parsed.tags),
        wikilinksJson: JSON.stringify(parsed.wikilinks),
        contentMd: parsed.body,
        contentHash: parsed.contentHash,
      });
      indexedNotes += 1;
    }

    let removedNotes = 0;
    for (const oldNote of existingNotes) {
      if (!seenPaths.has(oldNote.relativePath)) {
        await deleteKnowledgeNoteAndIndex(this.db, oldNote.id);
        removedNotes += 1;
      }
    }

    await markVaultSynced(this.db, mapping.id);
    const syncedAt = nowUtc();

    await this.activity.record({
      projectId,
      actorType: "system",
      action: "vault.synced",
      entityType: "obsidian_vault",
      entityId: mapping.id,
      summary: `Synced vault "${mapping.vaultName}": ${indexedNotes} updated, ${unchangedNotes} unchanged, ${removedNotes} removed`,
      metadataJson: JSON.stringify({
        scannedFiles: files.length,
        indexedNotes,
        unchangedNotes,
        removedNotes,
        skippedSensitive: counters.skippedSensitive,
      }),
    });

    return {
      vaultMappingId: mapping.id,
      scannedFiles: files.length,
      indexedNotes,
      unchangedNotes,
      removedNotes,
      skippedSensitive: counters.skippedSensitive,
      syncedAt,
    };
  }

  async listNotes(projectId: string): Promise<KnowledgeNote[]> {
    return listKnowledgeNotesByProject(this.db, projectId);
  }

  /**
   * Atomically creates or updates a Markdown note inside the project's Obsidian vault subfolder,
   * then immediately updates the derived SQLite FTS5 index.
   */
  async createNoteInVault(input: CreateVaultNoteInput): Promise<KnowledgeNote> {
    const parsed = createVaultNoteInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid note payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const mapping = await getVaultMappingByProject(
      this.db,
      parsed.data.projectId,
    );
    if (!mapping) {
      throw new CoreServiceError(
        "NOT_FOUND",
        "Configure an Obsidian vault mapping before creating vault notes",
        404,
      );
    }

    const normalizedRel = parsed.data.relativePath
      .replace(/\\/g, "/")
      .replace(/^\/+/, "");
    const withExt = normalizedRel.toLowerCase().endsWith(".md")
      ? normalizedRel
      : `${normalizedRel}.md`;

    assertSafeLocalDirectoryInput(mapping.vaultRootPath);
    const resolvedVaultRoot = path.resolve(mapping.vaultRootPath.trim());
    await fs.promises.mkdir(resolvedVaultRoot, { recursive: true });

    const scanRoot = mapping.projectSubfolder
      ? await validatePathWithinRoot(
          resolvedVaultRoot,
          mapping.projectSubfolder,
        )
      : await resolveExistingDirectory(resolvedVaultRoot);

    await fs.promises.mkdir(scanRoot, { recursive: true });
    const safeTarget = await validatePathWithinRoot(scanRoot, withExt);
    await fs.promises.mkdir(path.dirname(safeTarget), { recursive: true });

    const safeTags = (parsed.data.tags ?? [])
      .map((t) => sanitizeYamlSingleLineScalar(t))
      .filter((t) => t.length > 0);
    const tagsBlock =
      safeTags.length > 0
        ? `tags:\n${safeTags.map((t) => `  - ${t}`).join("\n")}\n`
        : "";
    const fullMd = `---\ntitle: "${escapeYamlDoubleQuoted(parsed.data.title)}"\n${tagsBlock}updated: ${sanitizeYamlSingleLineScalar(nowUtc())}\n---\n\n${parsed.data.contentMd.trim()}\n`;

    // Atomic write via temp file + rename
    const tempFile = `${safeTarget}.${generateId("tmp")}.part`;
    await fs.promises.writeFile(tempFile, fullMd, "utf8");
    await fs.promises.rename(tempFile, safeTarget);

    const doc = parseMarkdownDocument(fullMd, path.basename(safeTarget));
    const saved = await upsertKnowledgeNoteAndIndex(this.db, {
      id: generateId("nte"),
      projectId: parsed.data.projectId,
      vaultMappingId: mapping.id,
      relativePath: withExt,
      title: doc.title,
      frontmatterJson: JSON.stringify(doc.frontmatter),
      tagsJson: JSON.stringify(doc.tags),
      wikilinksJson: JSON.stringify(doc.wikilinks),
      contentMd: doc.body,
      contentHash: doc.contentHash,
    });

    await this.activity.record({
      projectId: parsed.data.projectId,
      actorType: "user",
      action: "knowledge.note_written",
      entityType: "knowledge_note",
      entityId: saved.id,
      summary: `Wrote vault note "${saved.title}" (${saved.relativePath})`,
    });

    return saved;
  }

  async searchKnowledge(
    query: string,
    projectId?: string,
    limit = 25,
  ): Promise<KnowledgeSearchResult[]> {
    const rows = await searchKnowledgeNotesFts(
      this.db,
      query,
      projectId,
      limit,
    );
    return rows.map((row) => {
      const fullVaultRel = row.projectSubfolder
        ? `${row.projectSubfolder}/${row.relativePath}`
        : row.relativePath;
      return {
        noteId: row.noteId,
        projectId: row.projectId,
        relativePath: row.relativePath,
        title: row.title,
        snippet: row.snippet,
        tags: safeParseStringArray(row.tagsJson),
        wikilinks: safeParseStringArray(row.wikilinksJson),
        obsidianUri: row.vaultName
          ? buildObsidianUri(row.vaultName, fullVaultRel)
          : null,
        updatedAt: row.updatedAt,
      };
    });
  }

  // --- Persistent Memory (Module F) ---

  async listMemories(
    options: {
      projectId?: string;
      category?: MemoryCategory;
    } = {},
  ): Promise<MemoryItem[]> {
    return listMemoryItems(this.db, options);
  }

  async createMemory(input: CreateMemoryInput): Promise<MemoryItem> {
    const parsed = createMemoryInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid memory item payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const created = await createMemoryItem(this.db, {
      id: generateId("mem"),
      projectId: parsed.data.projectId ?? null,
      category: parsed.data.category,
      title: parsed.data.title,
      content: parsed.data.content,
      provenance: parsed.data.provenance,
      verificationStatus: parsed.data.verificationStatus,
      sourceNotePath: parsed.data.sourceNotePath ?? null,
    });

    await this.activity.record({
      projectId: created.projectId,
      actorType: "user",
      action: "memory.created",
      entityType: "memory_item",
      entityId: created.id,
      summary: `Recorded ${created.category} memory "${created.title}" (${created.verificationStatus})`,
    });

    return created;
  }

  async updateMemory(
    id: string,
    input: UpdateMemoryInput,
  ): Promise<MemoryItem> {
    const parsed = updateMemoryInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new CoreServiceError(
        "VALIDATION_ERROR",
        "Invalid memory update payload",
        400,
        {
          issues: parsed.error.issues,
        },
      );
    }

    const updated = await updateMemoryItem(this.db, id, parsed.data);
    if (!updated) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Memory item "${id}" was not found`,
        404,
      );
    }

    await this.activity.record({
      projectId: updated.projectId,
      actorType: "user",
      action: "memory.updated",
      entityType: "memory_item",
      entityId: updated.id,
      summary: `Updated memory "${updated.title}" (${updated.verificationStatus})`,
    });

    return updated;
  }

  async deleteMemory(id: string): Promise<void> {
    const deleted = await deleteMemoryItem(this.db, id);
    if (!deleted) {
      throw new CoreServiceError(
        "NOT_FOUND",
        `Memory item "${id}" was not found`,
        404,
      );
    }
  }
}

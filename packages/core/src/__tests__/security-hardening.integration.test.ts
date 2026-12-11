import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeDatabase,
  createDatabase,
  type AppDatabase,
} from "@mintaai/database";
import { ActivityService } from "../activity.service";
import { createOpenAiCompatibleCompletion } from "../ai-client";
import { assertSafeLocalDirectoryInput } from "../git-detector";
import { KnowledgeService } from "../knowledge.service";
import { ProjectService } from "../project.service";
import { ProviderService } from "../provider.service";
import { SpecificationService } from "../specification.service";
import { WorkflowService } from "../workflow.service";

describe("@mintaai/core SA-05/06 security & portability hardening", () => {
  let tempDir: string;
  let db: AppDatabase;
  let projects: ProjectService;
  let knowledge: KnowledgeService;
  let specs: SpecificationService;
  let workflows: WorkflowService;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-sec-"));
    db = await createDatabase(path.join(tempDir, "sec.db"));
    const activity = new ActivityService(db);
    projects = new ProjectService(db, activity);
    knowledge = new KnowledgeService(db, activity);
    specs = new SpecificationService(db, activity);
    workflows = new WorkflowService(db, activity);
  });

  afterEach(() => {
    closeDatabase(db);
    try {
      fs.rmSync(tempDir, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 100,
      });
    } catch {
      // Windows WAL cleanup grace
    }
  });

  it("prevents symlinks inside projectSubfolder from escaping into sibling vault folders", async () => {
    const vaultRoot = path.join(tempDir, "Vault");
    const projectSubdir = path.join(vaultRoot, "ProjectA");
    const siblingSubdir = path.join(vaultRoot, "SiblingSecrets");
    fs.mkdirSync(projectSubdir, { recursive: true });
    fs.mkdirSync(siblingSubdir, { recursive: true });

    fs.writeFileSync(
      path.join(projectSubdir, "allowed.md"),
      '---\ntitle: "Allowed Note"\n---\n\nSafe content inside ProjectA.\n',
    );
    fs.writeFileSync(
      path.join(siblingSubdir, "secret.md"),
      '---\ntitle: "Sibling Secret"\n---\n\nConfidential sibling vault note.\n',
    );

    const fileLink = path.join(projectSubdir, "escape-file.md");
    const dirLink = path.join(projectSubdir, "escape-dir");
    try {
      fs.symlinkSync(path.join(siblingSubdir, "secret.md"), fileLink, "file");
      fs.symlinkSync(
        siblingSubdir,
        dirLink,
        process.platform === "win32" ? "junction" : "dir",
      );
    } catch {
      // Skip if host environment forbids symlink creation
      return;
    }

    const project = await projects.createProject({
      name: "Vault Boundary Project",
    });
    await knowledge.configureVault(project.id, {
      vaultName: "BoundaryVault",
      vaultRootPath: vaultRoot,
      projectSubfolder: "ProjectA",
      autoIndex: true,
    });

    const summary = await knowledge.syncVault(project.id);
    expect(summary.indexedNotes).toBe(1);
    expect(summary.skippedSensitive).toBeGreaterThanOrEqual(2);

    const notes = await knowledge.listNotes(project.id);
    expect(notes.map((n) => n.relativePath)).toEqual(["allowed.md"]);
  });

  it("strips CR/LF characters from YAML frontmatter scalars in knowledge notes and approved specs", async () => {
    const vaultRoot = path.join(tempDir, "VaultFM");
    const workspaceRoot = path.join(tempDir, "WorkspaceFM");
    fs.mkdirSync(vaultRoot, { recursive: true });
    fs.mkdirSync(workspaceRoot, { recursive: true });

    const project = await projects.createProject({
      name: "Frontmatter Hardening",
      localWorkspacePath: workspaceRoot,
    });

    await knowledge.configureVault(project.id, {
      vaultName: "FMVault",
      vaultRootPath: vaultRoot,
      projectSubfolder: "",
      autoIndex: true,
    });

    await knowledge.createNoteInVault({
      projectId: project.id,
      relativePath: "injected-note.md",
      title: "Safe Title\r\n---\nevil: injected",
      tags: ["normal", "bad\ntag: injected"],
      contentMd: "Body text.",
    });

    const noteContent = fs.readFileSync(
      path.join(vaultRoot, "injected-note.md"),
      "utf8",
    );
    const noteFrontmatterMatch = /^---\n([\s\S]*?)\n---/.exec(noteContent);
    expect(noteFrontmatterMatch).not.toBeNull();
    const noteFmLines = (noteFrontmatterMatch?.[1] ?? "").split("\n");
    expect(noteFmLines.some((line) => line.startsWith("evil:"))).toBe(false);
    expect(noteFmLines.some((line) => line.startsWith("tag:"))).toBe(false);
    expect(noteFmLines[0]).toBe('title: "Safe Title --- evil: injected"');

    const createdSpec = await specs.createSpecification(project.id, {
      docType: "prd",
      title: "Spec Title\r\nstatus: compromised\n---",
      contentMd: "# PRD Body",
    });

    const approvedSpec = await specs.approveSpecification(
      project.id,
      createdSpec.id,
      {
        exportToWorkspace: true,
      },
    );
    expect(approvedSpec.filePath).not.toBeNull();

    const specContent = fs.readFileSync(approvedSpec.filePath!, "utf8");
    const specFrontmatterMatch = /^---\n([\s\S]*?)\n---/.exec(specContent);
    expect(specFrontmatterMatch).not.toBeNull();
    const specFmLines = (specFrontmatterMatch?.[1] ?? "").split("\n");
    expect(specFmLines.filter((line) => line.startsWith("status:"))).toEqual([
      "status: approved",
    ]);
    expect(specFmLines.find((line) => line.startsWith("title:"))).toBe(
      'title: "Spec Title status: compromised ---"',
    );
  });

  it("safely handles invalid or non-git workspace paths during checkpoint creation", async () => {
    const nonGitDir = path.join(tempDir, "plain-dir");
    fs.mkdirSync(nonGitDir, { recursive: true });

    const project = await projects.createProject({
      name: "Workflow Hardening",
      localWorkspacePath: nonGitDir,
    });

    const checkpoint = await workflows.createCheckpoint(project.id, {
      code: "CP-SEC-1",
      phase: "Phase 7",
      summary: "Verifies safeGitHeadInfo returns null metadata safely",
      verificationStatus: "unverified",
    });

    expect(checkpoint.branch).toBeNull();
    expect(checkpoint.commitSha).toBeNull();
  });

  it("blocks cloud metadata SSRF endpoints in AI provider client", async () => {
    await expect(
      createOpenAiCompatibleCompletion({
        baseUrl: "http://169.254.169.254/latest/meta-data",
        apiKey: "sk-test-only",
        model: "mock-model",
        messages: [{ role: "user", content: "hello" }],
      }),
    ).rejects.toThrow(/metadata/i);

    await expect(
      createOpenAiCompatibleCompletion({
        baseUrl: "http://metadata.google.internal/computeMetadata/v1",
        apiKey: "sk-test-only",
        model: "mock-model",
        messages: [{ role: "user", content: "hello" }],
      }),
    ).rejects.toThrow(/metadata/i);

    // SSRF bypass variants: trailing dot, IPv4-mapped IPv6, AWS IPv6 IMDS, IPv6 link-local, Alibaba metadata
    for (const bypassUrl of [
      "http://metadata.google.internal./computeMetadata/v1",
      "http://[::ffff:169.254.169.254]/latest/meta-data",
      "http://[fd00:ec2::254]/latest/meta-data",
      "http://[fe80::1]/v1",
      "http://100.100.100.200/latest/meta-data",
    ]) {
      await expect(
        createOpenAiCompatibleCompletion({
          baseUrl: bypassUrl,
          apiKey: "sk-test-only",
          model: "mock-model",
          messages: [{ role: "user", content: "hello" }],
        }),
      ).rejects.toThrow(/metadata/i);
    }

    // ProviderService must reject SSRF metadata endpoints at persistence time
    const providers = new ProviderService(db);
    await expect(
      providers.createProvider({
        name: "Hostile Metadata Provider",
        kind: "openai_compatible",
        baseUrl: "http://[::ffff:169.254.169.254]/v1",
        defaultModel: "mock-model",
      }),
    ).rejects.toThrow(/metadata/i);
  });

  it("blocks leading-whitespace UNC, mixed-slash UNC, and leading-whitespace drive-relative paths in local directory guard", () => {
    for (const hostilePath of [
      " \\\\attacker.local\\share",
      "  //attacker.local/share",
      "/\\attacker.local\\share",
      "\\/attacker.local/share",
      " C:relative",
      "D:\\safe\nline",
    ]) {
      expect(() => assertSafeLocalDirectoryInput(hostilePath)).toThrow();
    }
  });
});

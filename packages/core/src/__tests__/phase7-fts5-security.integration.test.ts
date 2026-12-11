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
import { KnowledgeService } from "../knowledge.service";
import { ProjectService } from "../project.service";

describe("@mintaai/core FTS5 hostile-input security integration", () => {
  let tempDir: string;
  let vaultDir: string;
  let db: AppDatabase;
  let projects: ProjectService;
  let knowledge: KnowledgeService;
  let projectId: string;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-fts5-sec-"));
    vaultDir = path.join(tempDir, "Vault");
    fs.mkdirSync(path.join(vaultDir, "Docs"), { recursive: true });

    fs.writeFileSync(
      path.join(vaultDir, "Docs", "wal-security.md"),
      [
        "---",
        'title: "SQLite WAL Security Guide"',
        "tags: [sqlite, security, wal]",
        "---",
        "",
        "Local SQLite WAL databases use parameterized queries and sanitized FTS5 search terms.",
      ].join("\n"),
    );

    db = await createDatabase(path.join(tempDir, "fts5-sec.db"));
    const activity = new ActivityService(db);
    projects = new ProjectService(db, activity);
    knowledge = new KnowledgeService(db, activity);

    const project = await projects.createProject({
      name: "FTS5 Hardening Project",
    });
    projectId = project.id;
    await knowledge.configureVault(projectId, {
      vaultName: "SecVault",
      vaultRootPath: vaultDir,
      projectSubfolder: "Docs",
      autoIndex: true,
    });
    await knowledge.syncVault(projectId);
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

  it("never throws SQLite FTS5 syntax errors on hostile operator, punctuation, or control-byte payloads", async () => {
    const hostileEmptyPayloads = [
      "",
      "   ",
      '*** ::: ((())) {{{}}} [[[ ]]] ""',
      "AND OR NOT NEAR",
      "\u0000\u0007\u001f\u007f",
    ];

    for (const payload of hostileEmptyPayloads) {
      const results = await knowledge.searchKnowledge(payload, projectId);
      expect(results).toEqual([]);
    }

    const hostileNoThrowPayloads = [
      '"unbalanced SQLite',
      "title:SQLite [wal] {security} \\escaped",
      'NEAR/3 "parameterized" AND queries',
      "SQLite* OR NOT (WAL) ^security",
    ];

    for (const payload of hostileNoThrowPayloads) {
      const results = await knowledge.searchKnowledge(payload, projectId);
      expect(Array.isArray(results)).toBe(true);
    }

    // Operator words like OR/NOT are quoted as literal tokens, neutralizing boolean injection
    const operatorInjected = await knowledge.searchKnowledge(
      "SQLite OR NOT nonexistent_term",
      projectId,
    );
    expect(operatorInjected).toEqual([]);

    const hostileMatchingPayloads = [
      '"SQLite',
      "SQLite* (WAL) ^security",
      "[wal] {security} (parameterized)",
      "SQLite\u0000WAL\u001fSecurity",
      '::"queries"::',
    ];

    for (const payload of hostileMatchingPayloads) {
      const results = await knowledge.searchKnowledge(payload, projectId);
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results[0]?.title).toBe("SQLite WAL Security Guide");
    }
  });

  it("caps oversized query token fan-out gracefully without failing FTS5 execution", async () => {
    const floodQuery = Array.from({ length: 40 }, (_, i) =>
      i === 0 ? "SQLite" : `nonexistent_token_${i}`,
    ).join(" ");
    const results = await knowledge.searchKnowledge(floodQuery, projectId);
    expect(Array.isArray(results)).toBe(true);
  });
});

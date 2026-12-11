import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getMcp, POST as postMcp } from "@/app/api/mcp/route";
import {
  GET as listBackups,
  POST as createBackup,
} from "@/app/api/backups/route";
import { POST as restoreBackup } from "@/app/api/backups/restore/route";
import { resetServices } from "@/lib/server/services";

describe("Next.js API Route Handlers (/api/health, /api/mcp, /api/backups)", () => {
  let tempDir: string;
  let prevDbPath: string | undefined;
  let prevBackupDir: string | undefined;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-web-routes-"));
    prevDbPath = process.env.MINTAAI_DB_PATH;
    prevBackupDir = process.env.MINTAAI_BACKUP_DIR;
    process.env.MINTAAI_DB_PATH = path.join(tempDir, "routes.db");
    process.env.MINTAAI_BACKUP_DIR = path.join(tempDir, "backups");
    await resetServices();
  });

  afterEach(async () => {
    await resetServices();
    if (prevDbPath === undefined) delete process.env.MINTAAI_DB_PATH;
    else process.env.MINTAAI_DB_PATH = prevDbPath;
    if (prevBackupDir === undefined) delete process.env.MINTAAI_BACKUP_DIR;
    else process.env.MINTAAI_BACKUP_DIR = prevBackupDir;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("returns WAL status and dynamic 20 MCP tool count from GET /api/health", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      status: string;
      journalMode: string;
      counts: { mcpTools: number; projects: number };
    };
    expect(json.status).toBe("ok");
    expect(json.journalMode).toBe("wal");
    expect(json.counts.mcpTools).toBe(20);
    expect(json.counts.projects).toBe(0);
  });

  it("handles GET /api/mcp discovery, notifications/initialized 202, and invalid JSON -32700", async () => {
    const discoverRes = await getMcp();
    expect(discoverRes.status).toBe(200);
    const discoverJson = (await discoverRes.json()) as {
      server: string;
      tools: Array<{ name: string }>;
    };
    expect(discoverJson.server).toBe("mintaai-mcp");
    expect(discoverJson.tools).toHaveLength(20);
    expect(discoverJson.tools.map((t) => t.name)).toContain(
      "mintaai_create_workflow",
    );

    const notifRes = await postMcp(
      new Request("http://127.0.0.1:3000/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "notifications/initialized",
        }),
      }),
    );
    expect(notifRes.status).toBe(202);

    const badJsonRes = await postMcp(
      new Request("http://127.0.0.1:3000/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{broken-json",
      }),
    );
    expect(badJsonRes.status).toBe(400);
    const badJsonBody = (await badJsonRes.json()) as {
      error: { code: number };
    };
    expect(badJsonBody.error.code).toBe(-32700);
  });

  it("enforces confirm:true guard on POST /api/backups/restore and completes verified restore", async () => {
    const createRes = await createBackup();
    expect(createRes.status).toBe(201);
    const createJson = (await createRes.json()) as {
      backup: { filename: string };
    };
    const filename = createJson.backup.filename;
    expect(filename).toMatch(/\.db$/);

    const listRes = await listBackups();
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      backups: Array<{ filename: string }>;
    };
    expect(listJson.backups.map((b) => b.filename)).toContain(filename);

    const unconfirmedRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename }),
      }),
    );
    expect(unconfirmedRes.status).toBe(400);

    const traversalRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename: "../outside.db", confirm: true }),
      }),
    );
    expect(traversalRes.status).toBe(400);

    const restoreRes = await restoreBackup(
      new Request("http://127.0.0.1:3000/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename, confirm: true }),
      }),
    );
    expect(restoreRes.status).toBe(200);
    const restoreJson = (await restoreRes.json()) as {
      restored: {
        restoredFrom: string;
        safetyBackup: { filename: string };
      };
    };
    expect(restoreJson.restored.restoredFrom).toBe(filename);
    expect(restoreJson.restored.safetyBackup.filename).toMatch(
      /^mintaai-backup-.*\.db$/,
    );
    expect(restoreJson.restored.safetyBackup.filename).not.toBe(filename);
  });
});

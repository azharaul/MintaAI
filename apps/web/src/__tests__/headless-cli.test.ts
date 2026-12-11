import { execFile } from "node:child_process";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

interface RecordedRequest {
  method: string;
  url: string;
  body: string;
}

interface CliRunResult {
  status: number;
  stdout: string;
  stderr: string;
}

const CLI_PATH = path.resolve(
  process.cwd(),
  "..",
  "..",
  "scripts",
  "mintaai-cli.mjs",
);

describe("Headless Local CLI (scripts/mintaai-cli.mjs)", () => {
  let server: http.Server;
  let baseUrl: string;
  let requests: RecordedRequest[] = [];

  function runCli(args: string[]): Promise<CliRunResult> {
    return new Promise((resolve) => {
      execFile(
        process.execPath,
        [CLI_PATH, ...args],
        {
          env: { ...process.env, MINTAAI_URL: baseUrl },
          encoding: "utf8",
          timeout: 15_000,
        },
        (error, stdout, stderr) => {
          const exitCode =
            error && typeof (error as { code?: unknown }).code === "number"
              ? ((error as { code: number }).code ?? 1)
              : error
                ? 1
                : 0;
          resolve({ status: exitCode, stdout, stderr });
        },
      );
    });
  }

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      req.on("end", () => {
        const body = Buffer.concat(chunks).toString("utf8");
        const method = req.method ?? "GET";
        const url = req.url ?? "/";
        requests.push({ method, url, body });

        const sendJson = (status: number, payload: unknown) => {
          res.writeHead(status, { "content-type": "application/json" });
          res.end(JSON.stringify(payload));
        };

        if (url === "/api/health") {
          return sendJson(200, { status: "ok", journalMode: "wal" });
        }
        if (url === "/api/integrations/status") {
          return sendJson(200, { overview: { mcpTools: 20, sqliteWal: true } });
        }
        if (url === "/api/projects?includeArchived=1") {
          return sendJson(200, {
            projects: [
              { id: "prj_1", status: "active", name: "Alpha", slug: "alpha" },
              {
                id: "prj_2",
                status: "archived",
                name: "Legacy",
                slug: "legacy",
              },
            ],
          });
        }
        if (url === "/api/projects/prj_1/context") {
          return sendJson(200, {
            context: { project: { id: "prj_1" }, activeTasks: 2 },
          });
        }
        if (url.startsWith("/api/projects/prj_1/specifications")) {
          return sendJson(200, {
            specifications: [
              {
                id: "spec_1",
                status: "approved",
                docType: "prd",
                version: 2,
                title: "Core PRD",
              },
            ],
          });
        }
        if (url.startsWith("/api/projects/prj_1/tasks/next")) {
          return sendJson(200, {
            recommendation: { task: { code: "T-001", title: "Ship CLI" } },
          });
        }
        if (url.startsWith("/api/projects/prj_1/tasks")) {
          return sendJson(200, {
            tasks: [
              {
                code: "T-001",
                status: "in_progress",
                priority: "high",
                claimedBy: "SA-08",
                title: "Ship CLI",
              },
            ],
          });
        }
        if (url === "/api/tasks/tsk_1/impact") {
          return sendJson(200, {
            impact: { taskId: "tsk_1", totalImpacted: 3 },
          });
        }
        if (url.startsWith("/api/search?q=nonjson")) {
          res.writeHead(500, { "content-type": "text/plain" });
          res.end("Internal Server Error plain text");
          return;
        }
        if (url.startsWith("/api/search?q=")) {
          return sendJson(200, {
            results: [
              {
                kind: "project",
                title: "Alpha",
                subtitle: "alpha",
                href: "/projects/prj_1",
              },
            ],
          });
        }
        if (url === "/api/backups" && method === "POST") {
          return sendJson(201, {
            backup: { filename: "mintaai-backup-2026.db", sizeBytes: 4096 },
          });
        }
        if (url === "/api/backups" && method === "GET") {
          return sendJson(200, {
            backups: [
              {
                filename: "mintaai-backup-2026.db",
                sizeBytes: 4096,
                createdAt: "2026-12-11T00:00:00Z",
              },
            ],
          });
        }
        if (url === "/api/backups/verify" && method === "POST") {
          return sendJson(200, {
            verification: { ok: true, integrityCheck: "ok" },
          });
        }
        if (url === "/api/backups/restore" && method === "POST") {
          const parsed = JSON.parse(body || "{}");
          return sendJson(200, {
            restore: {
              restoredFrom: parsed.filename,
              confirm: parsed.confirm,
              safetyBackup: "mintaai-backup-safety.db",
            },
          });
        }
        if (url === "/api/backups/export") {
          return sendJson(200, { schemaVersion: 1, projects: [] });
        }
        if (url === "/api/projects/prj_1/agents-md" && method === "GET") {
          return sendJson(200, {
            bundle: { markdown: "# AGENTS.md\n\nGenerated rules" },
          });
        }
        if (url === "/api/projects/prj_1/agents-md" && method === "POST") {
          return sendJson(200, {
            exported: { path: "/tmp/alpha/AGENTS.md", written: true },
          });
        }
        if (url === "/api/projects/prj_1/zed/handover") {
          return sendJson(200, {
            handover: { markdown: "# Handover Packet\n\nReady" },
          });
        }
        if (url === "/api/projects/prj_1/evidence") {
          return sendJson(200, {
            evidence: [
              {
                status: "passed",
                kind: "test",
                summary: "Vitest green",
                command: "pnpm test",
              },
            ],
          });
        }
        if (url === "/api/projects/prj_1/checkpoints") {
          return sendJson(200, {
            checkpoints: [
              {
                code: "CP-0074",
                verificationStatus: "verified",
                phase: "phase-8",
                branch: "develop",
                commitSha: "e7a6754",
                summary: "Continuity sync",
              },
            ],
          });
        }
        if (url === "/api/projects/prj_1/workflows") {
          return sendJson(200, {
            runs: [
              {
                id: "wfl_1",
                status: "active",
                phase: "phase-8",
                title: "Cross-Device Hardening",
                currentStep: "Expand MCP lifecycle",
              },
            ],
          });
        }
        if (url.startsWith("/api/memory")) {
          return sendJson(200, {
            memories: [
              {
                id: "mem_1",
                verificationStatus: "verified",
                category: "architecture_decision",
                title: "Use SQLite WAL mode",
              },
            ],
          });
        }
        if (url.startsWith("/api/agents/sessions")) {
          return sendJson(200, {
            sessions: [
              {
                id: "agt_1",
                status: "active",
                clientType: "zed",
                role: "lead-agent",
                agentName: "Zed Orchestrator",
                summary: "Phase 8 verification",
              },
            ],
          });
        }
        if (url.startsWith("/api/skills")) {
          return sendJson(200, {
            skills: [
              {
                slug: "mintaai-task-execution",
                projectId: url.includes("projectId=prj_1") ? "prj_1" : null,
                name: "Task Execution",
                description: "Deterministic claiming",
              },
            ],
          });
        }
        if (url === "/api/mcp" && method === "POST") {
          const rpc = JSON.parse(body || "{}");
          if (rpc.method === "tools/list") {
            return sendJson(200, {
              jsonrpc: "2.0",
              id: rpc.id,
              result: {
                tools: [
                  {
                    name: "mintaai_list_projects",
                    description: "List local projects",
                  },
                ],
              },
            });
          }
          if (rpc.method === "tools/call") {
            if (rpc.params?.name === "fail_tool") {
              return sendJson(200, {
                jsonrpc: "2.0",
                id: rpc.id,
                error: { code: -32602, message: "Unknown tool fail_tool" },
              });
            }
            return sendJson(200, {
              jsonrpc: "2.0",
              id: rpc.id,
              result: {
                content: [
                  {
                    type: "text",
                    text: JSON.stringify({
                      ok: true,
                      tool: rpc.params?.name,
                      args: rpc.params?.arguments,
                    }),
                  },
                ],
              },
            });
          }
        }

        return sendJson(404, { error: { message: `Not mocked: ${url}` } });
      });
    });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    requests = [];
  });

  it("prints help text with MINTAAI_URL and all 20 commands", async () => {
    const res = await runCli(["--help"]);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain(baseUrl);
    for (const cmd of [
      "health",
      "projects",
      "context",
      "specs",
      "tasks",
      "next",
      "impact",
      "search",
      "backup ",
      "backups",
      "backup-restore",
      "snapshot",
      "agents-md",
      "handover",
      "evidence",
      "checkpoints",
      "workflows",
      "memories",
      "sessions",
      "skills",
      "mcp-tools",
      "mcp-call",
    ]) {
      expect(res.stdout).toContain(cmd);
    }
    expect(requests).toHaveLength(0);
  });

  it("executes all read-only query commands against the control-plane API", async () => {
    const health = await runCli(["health"]);
    expect(health.status).toBe(0);
    expect(JSON.parse(health.stdout)).toMatchObject({
      health: { status: "ok", journalMode: "wal" },
      integrations: { mcpTools: 20 },
    });

    const projects = await runCli(["projects"]);
    expect(projects.status).toBe(0);
    expect(projects.stdout).toContain("prj_1\t[active]\tAlpha (alpha)");
    expect(projects.stdout).toContain("prj_2\t[archived]\tLegacy (legacy)");

    const context = await runCli(["context", "prj_1"]);
    expect(context.status).toBe(0);
    expect(JSON.parse(context.stdout).activeTasks).toBe(2);

    const specs = await runCli(["specs", "prj_1", "prd"]);
    expect(specs.status).toBe(0);
    expect(specs.stdout).toContain("spec_1\t[approved]\t(prd v2)\tCore PRD");
    expect(
      requests.some((r) => r.url === "/api/projects/prj_1/specifications?docType=prd"),
    ).toBe(true);

    const tasks = await runCli(["tasks", "prj_1", "in_progress"]);
    expect(tasks.status).toBe(0);
    expect(tasks.stdout).toContain("T-001\t[in_progress]\t(high) @SA-08\tShip CLI");
    expect(
      requests.some((r) => r.url === "/api/projects/prj_1/tasks?status=in_progress"),
    ).toBe(true);

    const next = await runCli(["next", "prj_1"]);
    expect(next.status).toBe(0);
    expect(JSON.parse(next.stdout).task.code).toBe("T-001");

    const impact = await runCli(["impact", "tsk_1"]);
    expect(impact.status).toBe(0);
    expect(JSON.parse(impact.stdout).totalImpacted).toBe(3);

    const search = await runCli(["search", "Alpha"]);
    expect(search.status).toBe(0);
    expect(search.stdout).toContain("[project] Alpha — alpha (/projects/prj_1)");

    const backups = await runCli(["backups"]);
    expect(backups.status).toBe(0);
    expect(backups.stdout).toContain("mintaai-backup-2026.db\t4 KB");

    const snapshot = await runCli(["snapshot"]);
    expect(snapshot.status).toBe(0);
    expect(JSON.parse(snapshot.stdout).schemaVersion).toBe(1);

    const agentsPreview = await runCli(["agents-md", "prj_1"]);
    expect(agentsPreview.status).toBe(0);
    expect(agentsPreview.stdout).toContain("# AGENTS.md");

    const handover = await runCli(["handover", "prj_1"]);
    expect(handover.status).toBe(0);
    expect(handover.stdout).toContain("# Handover Packet");

    const evidence = await runCli(["evidence", "prj_1"]);
    expect(evidence.status).toBe(0);
    expect(evidence.stdout).toContain("[PASSED] (test) Vitest green — $ pnpm test");

    const checkpoints = await runCli(["checkpoints", "prj_1"]);
    expect(checkpoints.status).toBe(0);
    expect(checkpoints.stdout).toContain(
      "CP-0074\t[verified]\tphase-8 (develop@e7a6754) — Continuity sync",
    );

    const workflows = await runCli(["workflows", "prj_1"]);
    expect(workflows.status).toBe(0);
    expect(workflows.stdout).toContain(
      "wfl_1\t[active]\t(phase-8)\tCross-Device Hardening — Expand MCP lifecycle",
    );

    const memories = await runCli(["memories", "prj_1", "architecture_decision"]);
    expect(memories.status).toBe(0);
    expect(memories.stdout).toContain(
      "mem_1\t[verified]\t(architecture_decision)\tUse SQLite WAL mode",
    );
    expect(
      requests.some(
        (r) => r.url === "/api/memory?projectId=prj_1&category=architecture_decision",
      ),
    ).toBe(true);

    const sessions = await runCli(["sessions", "prj_1", "active"]);
    expect(sessions.status).toBe(0);
    expect(sessions.stdout).toContain(
      "agt_1\t[active]\t(zed/lead-agent)\tZed Orchestrator — Phase 8 verification",
    );
    expect(
      requests.some(
        (r) => r.url === "/api/agents/sessions?projectId=prj_1&status=active",
      ),
    ).toBe(true);

    const skills = await runCli(["skills", "prj_1"]);
    expect(skills.status).toBe(0);
    expect(skills.stdout).toContain(
      "mintaai-task-execution\t[project:prj_1]\tTask Execution",
    );

    const mcpTools = await runCli(["mcp-tools"]);
    expect(mcpTools.status).toBe(0);
    expect(mcpTools.stdout).toContain(
      "- mintaai_list_projects: List local projects",
    );
  });

  it("executes mutating commands (backup, backup-restore --confirm, agents-md --export, mcp-call)", async () => {
    const backup = await runCli(["backup"]);
    expect(backup.status).toBe(0);
    expect(JSON.parse(backup.stdout)).toMatchObject({
      backup: { filename: "mintaai-backup-2026.db" },
      verification: { ok: true },
    });

    const restore = await runCli([
      "backup-restore",
      "mintaai-backup-2026.db",
      "--confirm",
    ]);
    expect(restore.status).toBe(0);
    expect(JSON.parse(restore.stdout)).toMatchObject({
      restoredFrom: "mintaai-backup-2026.db",
      confirm: true,
    });

    const exported = await runCli(["agents-md", "prj_1", "--export"]);
    expect(exported.status).toBe(0);
    expect(JSON.parse(exported.stdout)).toMatchObject({ written: true });

    const mcpCall = await runCli([
      "mcp-call",
      "mintaai_list_projects",
      '{"includeArchived":true}',
    ]);
    expect(mcpCall.status).toBe(0);
    expect(JSON.parse(mcpCall.stdout)).toMatchObject({
      ok: true,
      tool: "mintaai_list_projects",
      args: { includeArchived: true },
    });
  });

  it("enforces safety guards, argument validation, and clean error reporting", async () => {
    const blockedRestore = await runCli(["backup-restore", "mintaai-backup-2026.db"]);
    expect(blockedRestore.status).toBe(1);
    expect(blockedRestore.stderr).toContain("--confirm");
    expect(requests).toHaveLength(0);

    const badJson = await runCli(["mcp-call", "mintaai_list_projects", "{broken"]);
    expect(badJson.status).toBe(1);
    expect(badJson.stderr).toContain("Invalid JSON arguments");
    expect(requests).toHaveLength(0);

    const mcpErr = await runCli(["mcp-call", "fail_tool"]);
    expect(mcpErr.status).toBe(1);
    expect(mcpErr.stderr).toContain("Unknown tool fail_tool");

    const nonJson = await runCli(["search", "nonjson"]);
    expect(nonJson.status).toBe(1);
    expect(nonJson.stderr).toContain("HTTP 500");

    const unknown = await runCli(["not-a-real-cmd"]);
    expect(unknown.status).toBe(1);
    expect(unknown.stderr).toContain('Unknown command "not-a-real-cmd"');

    const missingArg = await runCli(["context"]);
    expect(missingArg.status).toBe(1);
    expect(missingArg.stderr).toContain("Usage: context <projectId>");
  });
});

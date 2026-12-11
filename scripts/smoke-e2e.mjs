#!/usr/bin/env node
/**
 * MintaAI Live HTTP E2E Smoke Verification (`npx pnpm smoke`)
 * Starts the built Next.js production server against an isolated temporary SQLite DB,
 * verifies core SSR routes, REST endpoints, and live MCP JSON-RPC 2.0 tools, then exits cleanly.
 */

import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.MINTAAI_SMOKE_PORT || 3456);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const ROOT_DIR = process.cwd();
const WEB_DIR = path.join(ROOT_DIR, "apps", "web");
const NEXT_BIN = path.join(
  WEB_DIR,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-smoke-"));
const dbPath = path.join(tmpDir, "smoke.db");

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`SMOKE ASSERTION FAILED: ${msg}`);
  }
}

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // server starting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(
    `Server did not respond on ${BASE_URL} within ${timeoutMs}ms`,
  );
}

async function checkHtmlRoute(route) {
  const res = await fetch(`${BASE_URL}${route}`);
  const text = await res.text();
  assert(
    res.status === 200,
    `GET ${route} returned HTTP ${res.status} (expected 200)`,
  );
  assert(
    !text.includes("__next_error__"),
    `GET ${route} rendered Next.js error boundary`,
  );
  console.log(`  ✓ GET ${route} -> 200 (${text.length} bytes)`);
}

async function stopServer(child, timeoutMs = 5000) {
  if (!child || child.exitCode !== null || child.signalCode !== null) {
    return;
  }
  await new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    child.once("exit", done);
    child.once("error", done);
    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // already exited
      }
      done();
    }, timeoutMs);
    try {
      child.kill("SIGTERM");
    } catch {
      done();
    }
  });
}

async function run() {
  if (!fs.existsSync(path.join(WEB_DIR, ".next"))) {
    throw new Error(
      "Missing apps/web/.next build. Run `npx pnpm build` first.",
    );
  }

  console.log(
    `Starting MintaAI smoke server on ${BASE_URL} (DB: ${dbPath})...`,
  );
  const server = spawn(
    process.execPath,
    [NEXT_BIN, "start", "-H", "127.0.0.1", "-p", String(PORT)],
    {
      cwd: WEB_DIR,
      env: {
        ...process.env,
        MINTAAI_DB_PATH: dbPath,
        MINTAAI_BACKUP_DIR: path.join(tmpDir, "backups"),
        MINTAAI_LOG_INTERNAL_ERRORS: "1",
        NODE_ENV: "production",
      },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  let serverStderr = "";
  server.stderr?.on("data", (chunk) => {
    serverStderr += String(chunk);
    if (serverStderr.length > 8000) {
      serverStderr = serverStderr.slice(-8000);
    }
  });

  let exitCode = 0;
  try {
    await waitForServer();

    // 1. Top-level SSR pages
    const topRoutes = [
      "/",
      "/projects",
      "/planner",
      "/knowledge",
      "/knowledge?q=architecture",
      "/agents",
      "/activity",
      "/integrations",
      "/settings",
    ];
    for (const r of topRoutes) {
      await checkHtmlRoute(r);
    }

    // 2. Verify live CSRF/Origin rejection and create a smoke project via REST API
    const csrfRes = await fetch(`${BASE_URL}/api/projects`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      body: JSON.stringify({
        name: "Blocked Cross-Origin Project",
        description: "Must be rejected by CSRF origin guard",
      }),
    });
    assert(
      csrfRes.status === 403,
      `POST /api/projects with untrusted Origin returned HTTP ${csrfRes.status} (expected 403)`,
    );
    console.log("  ✓ POST /api/projects (Origin: https://evil.example) -> 403");

    const createRes = await fetch(`${BASE_URL}/api/projects`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Smoke Control Plane",
        description: "E2E smoke verification project",
      }),
    });
    assert(
      createRes.status === 201,
      `POST /api/projects returned ${createRes.status}`,
    );
    const { project } = await createRes.json();
    assert(Boolean(project?.id), "Created project missing id");
    console.log(`  ✓ POST /api/projects -> 201 (${project.id})`);

    // 3. Project-scoped SSR routes (all 12 sections)
    const projectRoutes = [
      `/projects/${project.id}`,
      `/projects/${project.id}/specs`,
      `/projects/${project.id}/requirements`,
      `/projects/${project.id}/architecture`,
      `/projects/${project.id}/ui-ux`,
      `/projects/${project.id}/roadmap`,
      `/projects/${project.id}/decisions`,
      `/projects/${project.id}/tasks`,
      `/projects/${project.id}/vault`,
      `/projects/${project.id}/memory`,
      `/projects/${project.id}/evidence`,
      `/projects/${project.id}/workflow`,
    ];
    for (const r of projectRoutes) {
      await checkHtmlRoute(r);
    }

    // 4. Core REST APIs (context, agents-md, search, activity CSV export)
    const ctxRes = await fetch(
      `${BASE_URL}/api/projects/${project.id}/context`,
    );
    assert(ctxRes.ok, `GET /context returned ${ctxRes.status}`);
    const amdRes = await fetch(
      `${BASE_URL}/api/projects/${project.id}/agents-md`,
    );
    assert(amdRes.ok, `GET /agents-md returned ${amdRes.status}`);
    const searchRes = await fetch(`${BASE_URL}/api/search?q=Smoke`);
    const searchJson = await searchRes.json();
    assert(
      searchRes.ok && (searchJson.results?.length ?? 0) >= 1,
      "GET /api/search?q=Smoke returned no results",
    );
    const csvRes = await fetch(`${BASE_URL}/api/activity/export?format=csv`);
    assert(
      csvRes.ok &&
        (csvRes.headers.get("content-type") || "").includes("text/csv"),
      "GET /api/activity/export?format=csv failed",
    );

    const healthRes = await fetch(`${BASE_URL}/api/health`);
    assert(
      healthRes.headers.get("x-content-type-options") === "nosniff" &&
        healthRes.headers.get("x-frame-options") === "DENY" &&
        healthRes.headers.get("referrer-policy") === "no-referrer" &&
        Boolean(healthRes.headers.get("content-security-policy")) &&
        !healthRes.headers.get("x-powered-by"),
      "Missing or invalid HTTP security headers on /api/health",
    );
    const healthJson = await healthRes.json();
    assert(
      healthRes.ok &&
        healthJson.status === "ok" &&
        healthJson.journalMode === "wal" &&
        healthJson.counts?.mcpTools === 24 &&
        healthJson.counts?.projects >= 1 &&
        typeof healthJson.counts?.specifications === "number" &&
        typeof healthJson.counts?.checkpoints === "number" &&
        typeof healthJson.counts?.evidenceRuns === "number" &&
        typeof healthJson.counts?.skills === "number",
      `GET /api/health telemetry invalid: ${JSON.stringify(healthJson)}`,
    );

    const mcpDiscoverRes = await fetch(`${BASE_URL}/api/mcp`);
    const mcpDiscoverJson = await mcpDiscoverRes.json();
    assert(
      mcpDiscoverRes.ok &&
        mcpDiscoverJson.server === "mintaai-mcp" &&
        (mcpDiscoverJson.tools?.length ?? 0) === 24,
      `GET /api/mcp discovery invalid: ${JSON.stringify(mcpDiscoverJson)}`,
    );

    const intRes = await fetch(`${BASE_URL}/api/integrations/status`);
    const intJson = await intRes.json();
    assert(
      intRes.ok && (intJson.overview?.items?.length ?? 0) >= 5,
      `GET /api/integrations/status failed: ${JSON.stringify(intJson)}`,
    );

    const backupCreateRes = await fetch(`${BASE_URL}/api/backups`, {
      method: "POST",
    });
    const backupCreateJson = await backupCreateRes.json();
    assert(
      backupCreateRes.ok && Boolean(backupCreateJson.backup?.filename),
      `POST /api/backups failed: ${JSON.stringify(backupCreateJson)}`,
    );

    const backupVerifyRes = await fetch(`${BASE_URL}/api/backups/verify`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ filename: backupCreateJson.backup.filename }),
    });
    const backupVerifyJson = await backupVerifyRes.json();
    assert(
      backupVerifyRes.ok &&
        backupVerifyJson.verification?.ok === true &&
        backupVerifyJson.verification?.integrityResult?.toLowerCase() === "ok",
      `POST /api/backups/verify failed: ${JSON.stringify(backupVerifyJson)}`,
    );

    const backupRestoreGuardRes = await fetch(
      `${BASE_URL}/api/backups/restore`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename: backupCreateJson.backup.filename }),
      },
    );
    assert(
      backupRestoreGuardRes.status === 400,
      `POST /api/backups/restore without confirm: true returned HTTP ${backupRestoreGuardRes.status} (expected 400)`,
    );

    const backupRestoreRes = await fetch(`${BASE_URL}/api/backups/restore`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        filename: backupCreateJson.backup.filename,
        confirm: true,
      }),
    });
    const backupRestoreBody = await backupRestoreRes.text();
    assert(
      backupRestoreRes.status === 200,
      `POST /api/backups/restore with confirm: true returned HTTP ${backupRestoreRes.status} (expected 200): ${backupRestoreBody}`,
    );

    const snapshotRes = await fetch(`${BASE_URL}/api/backups/export`);
    const snapshotJson = await snapshotRes.json();
    assert(
      snapshotRes.ok && (snapshotJson.projects?.length ?? 0) >= 1,
      `GET /api/backups/export failed: ${JSON.stringify(snapshotJson)}`,
    );

    console.log(
      "  ✓ REST APIs (/health CSP + WAL telemetry, /integrations/status, /backups + verify + restore guard/apply + export, /context, /agents-md, /api/search, /api/activity/export)",
    );

    // 5. Live MCP JSON-RPC 2.0 ping + notifications/initialized + tools/list (24 tools) + tools/call
    const mcpPingRes = await fetch(`${BASE_URL}/api/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 0,
        method: "ping",
        params: {},
      }),
    });
    const mcpPing = await mcpPingRes.json();
    assert(
      mcpPingRes.ok && !mcpPing.error && mcpPing.result !== undefined,
      `MCP ping failed: ${JSON.stringify(mcpPing)}`,
    );

    const mcpNotifRes = await fetch(`${BASE_URL}/api/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "notifications/initialized",
        params: {},
      }),
    });
    assert(
      mcpNotifRes.status === 202,
      `MCP notifications/initialized returned HTTP ${mcpNotifRes.status} (expected 202)`,
    );

    const mcpListRes = await fetch(`${BASE_URL}/api/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/list",
        params: {},
      }),
    });
    const mcpList = await mcpListRes.json();
    const toolCount = mcpList?.result?.tools?.length ?? 0;
    assert(toolCount === 24, `Expected 24 live MCP tools, got ${toolCount}`);

    const mcpCallRes = await fetch(`${BASE_URL}/api/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "mintaai_list_projects", arguments: {} },
      }),
    });
    const mcpCall = await mcpCallRes.json();
    assert(
      mcpCallRes.ok && !mcpCall.error,
      `MCP tools/call mintaai_list_projects failed: ${JSON.stringify(mcpCall)}`,
    );
    console.log(
      `  ✓ POST /api/mcp -> tools/list (${toolCount} tools) & tools/call OK`,
    );

    // 6. Live Headless CLI verification against smoke server
    const cliEnv = { ...process.env, MINTAAI_URL: BASE_URL };
    const cliToolsOut = execFileSync(
      process.execPath,
      [path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"), "mcp-tools"],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliToolsOut.includes("mintaai_get_project_context") &&
        cliToolsOut.includes("mintaai_analyze_impact") &&
        cliToolsOut.includes("mintaai_list_checkpoints") &&
        cliToolsOut.includes("mintaai_list_memories") &&
        cliToolsOut.includes("mintaai_create_memory") &&
        cliToolsOut.includes("mintaai_list_workflows") &&
        cliToolsOut.includes("mintaai_create_workflow") &&
        cliToolsOut.includes("mintaai_update_workflow") &&
        cliToolsOut.includes("mintaai_create_task") &&
        cliToolsOut.includes("mintaai_release_task") &&
        cliToolsOut.includes("mintaai_list_evidence") &&
        cliToolsOut.includes("mintaai_list_skills"),
      "CLI mcp-tools output missing expected MCP tools",
    );
    const cliProjectsOut = execFileSync(
      process.execPath,
      [path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"), "projects"],
      { env: cliEnv, encoding: "utf8" },
    );
    const cliMcpCallOut = execFileSync(
      process.execPath,
      [
        path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"),
        "mcp-call",
        "mintaai_get_project_context",
        JSON.stringify({ projectId: project.id }),
      ],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliMcpCallOut.includes(project.id),
      "CLI mcp-call mintaai_get_project_context output missing project ID",
    );
    const cliSpecsOut = execFileSync(
      process.execPath,
      [path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"), "specs", project.id],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliSpecsOut.includes("No specifications found."),
      `CLI specs output unexpected: ${cliSpecsOut}`,
    );
    const cliTasksOut = execFileSync(
      process.execPath,
      [path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"), "tasks", project.id],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliTasksOut.includes("No tasks found."),
      `CLI tasks output unexpected: ${cliTasksOut}`,
    );
    assert(
      cliProjectsOut.includes("Smoke Control Plane"),
      "CLI projects output missing created smoke project",
    );
    const cliBackupsOut = execFileSync(
      process.execPath,
      [path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"), "backups"],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliBackupsOut.includes(".db") || cliBackupsOut.includes("No backups"),
      `CLI backups output unexpected: ${cliBackupsOut}`,
    );
    const cliWorkflowsOut = execFileSync(
      process.execPath,
      [
        path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"),
        "workflows",
        project.id,
      ],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliWorkflowsOut.includes("No workflow runs found."),
      `CLI workflows output unexpected: ${cliWorkflowsOut}`,
    );
    const cliMemoriesOut = execFileSync(
      process.execPath,
      [
        path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"),
        "memories",
        project.id,
      ],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliMemoriesOut.includes("No memory items found."),
      `CLI memories output unexpected: ${cliMemoriesOut}`,
    );
    const cliSessionsOut = execFileSync(
      process.execPath,
      [
        path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"),
        "sessions",
        project.id,
      ],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      cliSessionsOut.includes("No agent sessions found."),
      `CLI sessions output unexpected: ${cliSessionsOut}`,
    );
    const cliSkillsOut = execFileSync(
      process.execPath,
      [path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"), "skills"],
      { env: cliEnv, encoding: "utf8" },
    );
    assert(
      typeof cliSkillsOut === "string" && cliSkillsOut.trim().length > 0,
      `CLI skills output unexpected: ${cliSkillsOut}`,
    );
    let restoreGuardFailed = false;
    try {
      execFileSync(
        process.execPath,
        [
          path.join(ROOT_DIR, "scripts", "mintaai-cli.mjs"),
          "backup-restore",
          "dummy.db",
        ],
        { env: cliEnv, encoding: "utf8", stdio: "pipe" },
      );
    } catch {
      restoreGuardFailed = true;
    }
    assert(
      restoreGuardFailed,
      "CLI backup-restore must fail without explicit --confirm flag",
    );
    console.log(
      "  ✓ Headless CLI (mcp-tools, projects, specs, tasks, workflows, memories, sessions, skills, backups, mcp-call) verified against live server",
    );

    console.log(
      "\nALL 21 SSR ROUTES, REST APIS, MCP & CLI SMOKE CHECKS PASSED!",
    );
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    if (serverStderr.trim()) {
      console.error("--- Server stderr ---\n" + serverStderr.trim());
    }
    exitCode = 1;
  } finally {
    await stopServer(server);
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors on Windows file locks
    }
    process.exit(exitCode);
  }
}

run();

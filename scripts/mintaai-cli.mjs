#!/usr/bin/env node
/**
 * MintaAI Local Headless CLI
 * Zero-dependency companion CLI targeting the local MintaAI control plane
 * (default: http://127.0.0.1:3000, override via MINTAAI_URL).
 */

const baseUrl = (process.env.MINTAAI_URL || "http://127.0.0.1:3000").replace(
  /\/+$/,
  "",
);

function printHelp() {
  console.log(`MintaAI Local CLI (${baseUrl})

Usage:
  npx pnpm cli <command> [args]

Commands:
  health                          Check API health and integrations status
  projects                        List registered local projects
  context <projectId>             Fetch consolidated project context packet
  specs <projectId> [docType]     List versioned specifications for a project
  tasks <projectId> [status]      List tasks and claim owners for a project
  next <projectId>                Show deterministic next recommended task
  impact <taskId>                 Show reverse-DAG change-impact blast radius
  search <query>                  Search projects, tasks, FTS5 notes & memories
  backup                          Create WAL-safe SQLite backup and run PRAGMA integrity_check
  backups                         List available local SQLite WAL backups
  backup-restore <file> --confirm Restore a verified SQLite backup safely (requires --confirm)
  snapshot                        Export secret-redacted JSON workspace snapshot to stdout
  agents-md <projectId> [--export] Preview or atomically export AGENTS.md to project workspace
  handover <projectId>            Print copy-ready Zed Handover Markdown packet
  evidence <projectId>            List verification evidence runs for a project
  checkpoints <projectId>         List recorded Git checkpoints for a project
  workflows <projectId>           List persistent workflow runs for a project
  memories [projectId] [category] List persistent memory items (optionally filtered)
  sessions [projectId] [status]   List agent sessions (optionally filtered)
  skills [projectId]              List registered Agent Skills (optionally scoped by project)
  mcp-tools                       List live MCP JSON-RPC 2.0 tools from /api/mcp
  mcp-call <toolName> [jsonArgs]  Invoke a live MCP JSON-RPC 2.0 tool directly
`);
}

async function fetchJson(pathname, init = undefined) {
  const url = `${baseUrl}${pathname}`;
  const res = await fetch(url, init);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(
      `HTTP ${res.status} from ${pathname}: ${text.slice(0, 200)}`,
    );
  }
  if (!res.ok) {
    const msg = json?.error?.message || json?.message || `HTTP ${res.status}`;
    throw new Error(`${pathname} failed: ${msg}`);
  }
  return json;
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
    printHelp();
    return;
  }

  switch (cmd) {
    case "health": {
      const [health, integrations] = await Promise.all([
        fetchJson("/api/health"),
        fetchJson("/api/integrations/status"),
      ]);
      console.log(
        JSON.stringify(
          { health, integrations: integrations.overview },
          null,
          2,
        ),
      );
      return;
    }

    case "projects": {
      const data = await fetchJson("/api/projects?includeArchived=1");
      for (const p of data.projects ?? []) {
        console.log(`${p.id}\t[${p.status}]\t${p.name} (${p.slug})`);
      }
      if (!data.projects?.length) console.log("No projects registered.");
      return;
    }

    case "context": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: context <projectId>");
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/context`,
      );
      console.log(JSON.stringify(data.context ?? data, null, 2));
      return;
    }

    case "specs": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: specs <projectId> [docType]");
      const docType = args[1];
      const qs = docType ? `?docType=${encodeURIComponent(docType)}` : "";
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/specifications${qs}`,
      );
      for (const s of data.specifications ?? []) {
        console.log(
          `${s.id}\t[${s.status}]\t(${s.docType} v${s.version})\t${s.title}`,
        );
      }
      if (!data.specifications?.length) console.log("No specifications found.");
      return;
    }

    case "tasks": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: tasks <projectId> [status]");
      const status = args[1];
      const qs = status ? `?status=${encodeURIComponent(status)}` : "";
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/tasks${qs}`,
      );
      for (const t of data.tasks ?? []) {
        const owner = t.claimedBy ? ` @${t.claimedBy}` : "";
        console.log(
          `${t.code}\t[${t.status}]\t(${t.priority})${owner}\t${t.title}`,
        );
      }
      if (!data.tasks?.length) console.log("No tasks found.");
      return;
    }

    case "next": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: next <projectId>");
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/tasks/next`,
      );
      console.log(JSON.stringify(data.recommendation ?? data, null, 2));
      return;
    }

    case "impact": {
      const taskId = args[0];
      if (!taskId) throw new Error("Usage: impact <taskId>");
      const data = await fetchJson(
        `/api/tasks/${encodeURIComponent(taskId)}/impact`,
      );
      console.log(JSON.stringify(data.impact ?? data, null, 2));
      return;
    }

    case "search": {
      const q = args.join(" ").trim();
      if (!q) throw new Error("Usage: search <query>");
      const data = await fetchJson(`/api/search?q=${encodeURIComponent(q)}`);
      for (const item of data.results ?? []) {
        console.log(
          `[${item.kind}] ${item.title} — ${item.subtitle} (${item.href})`,
        );
      }
      if (!data.results?.length) console.log("No matches found.");
      return;
    }

    case "backup": {
      const created = await fetchJson("/api/backups", { method: "POST" });
      const filename = created.backup?.filename;
      if (!filename) throw new Error("Backup did not return a filename");
      const verified = await fetchJson("/api/backups/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename }),
      });
      console.log(
        JSON.stringify(
          { backup: created.backup, verification: verified.verification },
          null,
          2,
        ),
      );
      return;
    }

    case "backups": {
      const data = await fetchJson("/api/backups");
      for (const b of data.backups ?? []) {
        const kb =
          typeof b.sizeBytes === "number"
            ? `${Math.max(1, Math.round(b.sizeBytes / 1024))} KB`
            : "unknown";
        console.log(`${b.filename}\t${kb}\t${b.createdAt ?? ""}`);
      }
      if (!data.backups?.length) console.log("No backups found.");
      return;
    }

    case "backup-restore": {
      const filename = args[0];
      const confirmed = args.includes("--confirm");
      if (!filename || !confirmed) {
        throw new Error(
          "Usage: backup-restore <filename> --confirm (explicit --confirm flag is required for safety)",
        );
      }
      const res = await fetchJson("/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filename, confirm: true }),
      });
      console.log(JSON.stringify(res.restore ?? res, null, 2));
      return;
    }

    case "agents-md": {
      const projectId = args[0];
      if (!projectId)
        throw new Error("Usage: agents-md <projectId> [--export]");
      const shouldExport = args.includes("--export");
      if (shouldExport) {
        const res = await fetchJson(
          `/api/projects/${encodeURIComponent(projectId)}/agents-md`,
          {
            method: "POST",
          },
        );
        console.log(JSON.stringify(res.exported ?? res, null, 2));
      } else {
        const res = await fetchJson(
          `/api/projects/${encodeURIComponent(projectId)}/agents-md`,
        );
        console.log(res.bundle?.markdown ?? "");
      }
      return;
    }

    case "snapshot": {
      const data = await fetchJson("/api/backups/export");
      console.log(JSON.stringify(data, null, 2));
      return;
    }

    case "handover": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: handover <projectId>");
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/zed/handover`,
      );
      console.log(data.handover?.markdown ?? JSON.stringify(data, null, 2));
      return;
    }

    case "evidence": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: evidence <projectId>");
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/evidence`,
      );
      for (const ev of data.evidence ?? []) {
        console.log(
          `[${ev.status.toUpperCase()}] (${ev.kind}) ${ev.summary}${ev.command ? ` — $ ${ev.command}` : ""}`,
        );
      }
      if (!data.evidence?.length)
        console.log("No verification evidence found.");
      return;
    }

    case "checkpoints": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: checkpoints <projectId>");
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/checkpoints`,
      );
      for (const cp of data.checkpoints ?? []) {
        const ref = cp.commitSha
          ? ` (${cp.branch ? `${cp.branch}@${cp.commitSha}` : cp.commitSha})`
          : "";
        console.log(
          `${cp.code}\t[${cp.verificationStatus}]\t${cp.phase}${ref} — ${cp.summary}`,
        );
      }
      if (!data.checkpoints?.length) console.log("No checkpoints found.");
      return;
    }

    case "workflows": {
      const projectId = args[0];
      if (!projectId) throw new Error("Usage: workflows <projectId>");
      const data = await fetchJson(
        `/api/projects/${encodeURIComponent(projectId)}/workflows`,
      );
      for (const run of data.runs ?? []) {
        const step = run.currentStep ? ` — ${run.currentStep}` : "";
        console.log(
          `${run.id}\t[${run.status}]\t(${run.phase})\t${run.title}${step}`,
        );
      }
      if (!data.runs?.length) console.log("No workflow runs found.");
      return;
    }

    case "memories": {
      const params = new URLSearchParams();
      if (args[0] && args[0] !== "-") params.set("projectId", args[0]);
      if (args[1]) params.set("category", args[1]);
      const qs = params.toString() ? `?${params.toString()}` : "";
      const data = await fetchJson(`/api/memory${qs}`);
      for (const m of data.memories ?? []) {
        console.log(
          `${m.id}\t[${m.verificationStatus}]\t(${m.category})\t${m.title}`,
        );
      }
      if (!data.memories?.length) console.log("No memory items found.");
      return;
    }

    case "sessions": {
      const params = new URLSearchParams();
      if (args[0] && args[0] !== "-") params.set("projectId", args[0]);
      if (args[1]) params.set("status", args[1]);
      const qs = params.toString() ? `?${params.toString()}` : "";
      const data = await fetchJson(`/api/agents/sessions${qs}`);
      for (const s of data.sessions ?? []) {
        const summary = s.summary ? ` — ${s.summary}` : "";
        console.log(
          `${s.id}\t[${s.status}]\t(${s.clientType}/${s.role})\t${s.agentName}${summary}`,
        );
      }
      if (!data.sessions?.length) console.log("No agent sessions found.");
      return;
    }

    case "skills": {
      const projectId = args[0];
      const qs = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
      const data = await fetchJson(`/api/skills${qs}`);
      for (const s of data.skills ?? []) {
        const scope = s.projectId ? `project:${s.projectId}` : "workspace";
        console.log(`${s.slug}\t[${scope}]\t${s.name} — ${s.description}`);
      }
      if (!data.skills?.length) console.log("No skills registered.");
      return;
    }

    case "mcp-tools": {
      const res = await fetchJson("/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "cli-1",
          method: "tools/list",
          params: {},
        }),
      });
      for (const t of res.result?.tools ?? []) {
        console.log(`- ${t.name}: ${t.description}`);
      }
      return;
    }

    case "mcp-call": {
      const toolName = args[0];
      if (!toolName) {
        throw new Error("Usage: mcp-call <toolName> [jsonArgs]");
      }
      let toolArgs = {};
      if (args[1]) {
        try {
          toolArgs = JSON.parse(args[1]);
        } catch {
          throw new Error(
            `Invalid JSON arguments for mcp-call "${toolName}": ${args[1]}`,
          );
        }
      }
      const res = await fetchJson("/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "cli-call-1",
          method: "tools/call",
          params: { name: toolName, arguments: toolArgs },
        }),
      });
      if (res.error) {
        throw new Error(
          `MCP tool "${toolName}" error (${res.error.code}): ${res.error.message}`,
        );
      }
      const textPayload = res.result?.content?.[0]?.text;
      console.log(
        typeof textPayload === "string"
          ? textPayload
          : JSON.stringify(res.result ?? res, null, 2),
      );
      return;
    }

    default:
      throw new Error(`Unknown command "${cmd}". Run with --help for usage.`);
  }
}

main().catch((err) => {
  console.error(
    "MintaAI CLI Error:",
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});

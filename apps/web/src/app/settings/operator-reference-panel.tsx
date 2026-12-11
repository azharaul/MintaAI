"use client";

import * as React from "react";
import { Check, Copy, Keyboard, Terminal } from "lucide-react";

const CLI_COMMANDS: Array<{ command: string; summary: string }> = [
  { command: "npx pnpm cli health", summary: "API health + integrations" },
  { command: "npx pnpm cli projects", summary: "List registered projects" },
  {
    command: "npx pnpm cli context <projectId>",
    summary: "Consolidated project packet",
  },
  {
    command: "npx pnpm cli specs <projectId>",
    summary: "List project specifications",
  },
  {
    command: "npx pnpm cli tasks <projectId>",
    summary: "List project tasks & owners",
  },
  {
    command: "npx pnpm cli next <projectId>",
    summary: "Next recommended task",
  },
  {
    command: "npx pnpm cli impact <taskId>",
    summary: "DAG change-impact radius",
  },
  { command: "npx pnpm cli search <query>", summary: "Global + FTS5 search" },
  { command: "npx pnpm cli backup", summary: "WAL backup + integrity check" },
  { command: "npx pnpm cli backups", summary: "List local WAL backups" },
  {
    command: "npx pnpm cli backup-restore <file> --confirm",
    summary: "Safe verified WAL restore",
  },
  { command: "npx pnpm cli snapshot", summary: "Redacted JSON snapshot" },
  {
    command: "npx pnpm cli agents-md <projectId> --export",
    summary: "Export AGENTS.md atomically",
  },
  {
    command: "npx pnpm cli handover <projectId>",
    summary: "Copy-ready Zed handover",
  },
  {
    command: "npx pnpm cli evidence <projectId>",
    summary: "Verification evidence runs",
  },
  {
    command: "npx pnpm cli checkpoints <projectId>",
    summary: "Recorded Git checkpoints",
  },
  {
    command: "npx pnpm cli workflows <projectId>",
    summary: "Persistent workflow runs",
  },
  {
    command: "npx pnpm cli memories [projectId] [category]",
    summary: "Persistent memory items",
  },
  {
    command: "npx pnpm cli sessions [projectId] [status]",
    summary: "Registered agent sessions",
  },
  {
    command: "npx pnpm cli skills [projectId]",
    summary: "List registered Agent Skills",
  },
  { command: "npx pnpm cli mcp-tools", summary: "List 24 live MCP tools" },
  {
    command: "npx pnpm cli mcp-call mintaai_list_projects '{}'",
    summary: "Invoke MCP JSON-RPC tool",
  },
];

const LOCAL_ENDPOINTS: Array<{ label: string; path: string }> = [
  { label: "Live MCP JSON-RPC 2.0 (24 tools)", path: "/api/mcp" },
  { label: "Health & WAL Telemetry", path: "/api/health" },
  {
    label: "Activity Audit CSV Export",
    path: "/api/activity/export?format=csv",
  },
  { label: "Redacted JSON Snapshot", path: "/api/backups/export" },
];

export function OperatorReferencePanel() {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [showAllCli, setShowAllCli] = React.useState(false);

  async function copyText(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1600);
    } catch {
      // Clipboard API unavailable
    }
  }

  const visibleCommands = showAllCli ? CLI_COMMANDS : CLI_COMMANDS.slice(0, 7);

  return (
    <section className="space-y-4 rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Keyboard
            className="h-4 w-4 text-[var(--color-mauve)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Operator Shortcuts &amp; Local CLI Reference
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums text-[var(--color-subtext0)]">
          <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5">
            {CLI_COMMANDS.length} CLI commands
          </span>
          <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5">
            24 MCP tools
          </span>
        </div>
      </div>

      <div className="grid gap-4 text-xs md:grid-cols-2">
        <div className="space-y-2.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3.5">
          <p className="font-semibold text-[var(--color-subtext1)]">
            Workspace Shortcuts &amp; Endpoints
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--color-subtext0)]">
              Global Command &amp; FTS5 Search
            </span>
            <kbd className="rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-0.5 font-mono text-[var(--color-lavender)]">
              Ctrl + K
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--color-subtext0)]">
              Toggle Sidebar Collapse
            </span>
            <kbd className="rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-0.5 font-mono text-[var(--color-lavender)]">
              Ctrl + B
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--color-subtext0)]">
              Keyboard Shortcuts &amp; Quick Jump
            </span>
            <kbd className="rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-0.5 font-mono text-[var(--color-lavender)]">
              ?
            </kbd>
          </div>

          <div className="space-y-1.5 border-t border-[var(--color-surface0)] pt-2">
            {LOCAL_ENDPOINTS.map((ep) => (
              <div
                key={ep.path}
                className="flex items-center justify-between gap-2"
              >
                <span className="truncate text-[var(--color-subtext0)]">
                  {ep.label}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(`ep-${ep.path}`, ep.path)}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[var(--color-teal)] transition-colors hover:bg-[var(--color-surface0)]"
                  title={`Copy ${ep.path}`}
                  aria-label={`Copy endpoint ${ep.path}`}
                >
                  <span>{ep.path}</span>
                  {copiedId === `ep-${ep.path}` ? (
                    <Check
                      className="h-3 w-3 text-[var(--color-green)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-3 w-3 opacity-60" aria-hidden="true" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--color-subtext1)]">
              <Terminal
                className="h-3.5 w-3.5 text-[var(--color-sapphire)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Headless Local CLI</span>
            </div>
            <button
              type="button"
              onClick={() => setShowAllCli((prev) => !prev)}
              className="text-[11px] font-medium text-[var(--color-lavender)] hover:underline"
            >
              {showAllCli ? "Show fewer" : `Show all ${CLI_COMMANDS.length}`}
            </button>
          </div>

          <div className="space-y-1">
            {visibleCommands.map((item) => (
              <div
                key={item.command}
                className="flex items-center justify-between gap-2 rounded bg-[var(--color-crust)] px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <code className="block truncate font-mono text-[11px] text-[var(--color-subtext1)]">
                    {item.command}
                  </code>
                  <span className="text-[10px] text-[var(--color-overlay1)]">
                    {item.summary}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(item.command, item.command)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-subtext1)] transition-colors hover:border-[var(--color-mauve)] hover:text-[var(--color-text)]"
                  title={`Copy ${item.command}`}
                  aria-label={`Copy command ${item.command}`}
                >
                  {copiedId === item.command ? (
                    <>
                      <Check
                        className="h-3 w-3 text-[var(--color-green)]"
                        aria-hidden="true"
                      />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDashed,
  Copy,
  Download,
  Plug,
  Radio,
  RefreshCw,
} from "lucide-react";
import type { IntegrationsOverview } from "@mintaai/shared";

const ACTION_LINK_BY_ID: Record<string, { href: string; label: string }> = {
  "ai-providers": { href: "/settings", label: "Configure in Settings" },
  "obsidian-vaults": { href: "/knowledge", label: "Open Knowledge Hub" },
  "zed-mcp": { href: "/agents", label: "Inspect MCP Bridge & AGENTS.md" },
  "local-git": { href: "/projects", label: "Manage Projects" },
  "sqlite-wal": { href: "/settings", label: "Manage Backups & Audit" },
};

function buildZedMcpConfigSnippet(mcpUrl: string): string {
  return JSON.stringify(
    {
      context_servers: {
        mintaai: {
          url: mcpUrl,
        },
      },
    },
    null,
    2,
  );
}

type StatusFilter = "all" | "healthy" | "attention";

interface HealthTelemetry {
  journalMode: string;
  uptimeSeconds: number;
  counts: {
    projects: number;
    tasks: number;
    specifications: number;
    knowledgeNotes: number;
    memories: number;
    evidenceRuns: number;
    checkpoints: number;
    skills: number;
    mcpTools: number;
  };
}

interface IntegrationsClientProps {
  initialOverview: IntegrationsOverview;
  backupCount: number;
  initialMcpToolCount: number;
}

export function IntegrationsClient({
  initialOverview,
  backupCount,
  initialMcpToolCount,
}: IntegrationsClientProps) {
  const [overview, setOverview] =
    React.useState<IntegrationsOverview>(initialOverview);
  const [filter, setFilter] = React.useState<StatusFilter>("all");
  const [refreshing, setRefreshing] = React.useState(false);
  const [copiedMcp, setCopiedMcp] = React.useState(false);
  const [pingingMcp, setPingingMcp] = React.useState(false);
  const [mcpPingResult, setMcpPingResult] = React.useState<{
    ok: boolean;
    latencyMs: number;
  } | null>(null);
  const [telemetry, setTelemetry] = React.useState<HealthTelemetry | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HealthTelemetry | null) => {
        if (data?.counts) {
          setTelemetry(data);
        }
      })
      .catch(() => {
        // Ignore aborted or transient mount fetches
      });
    return () => controller.abort();
  }, []);

  const healthyCount = React.useMemo(
    () =>
      overview.items.filter(
        (item) => item.status === "healthy" || item.status === "configured",
      ).length,
    [overview.items],
  );
  const attentionCount = overview.items.length - healthyCount;

  const filteredItems = React.useMemo(() => {
    if (filter === "all") return overview.items;
    return overview.items.filter((item) => {
      const isOk = item.status === "healthy" || item.status === "configured";
      return filter === "healthy" ? isOk : !isOk;
    });
  }, [overview.items, filter]);

  async function handleRefresh() {
    setRefreshing(true);
    setErrorMessage(null);
    try {
      const [statusRes, healthRes] = await Promise.all([
        fetch("/api/integrations/status", { cache: "no-store" }),
        fetch("/api/health", { cache: "no-store" }),
      ]);
      if (!statusRes.ok) {
        throw new Error(`HTTP ${statusRes.status}`);
      }
      const data = (await statusRes.json()) as {
        overview: IntegrationsOverview;
      };
      setOverview(data.overview);
      if (healthRes.ok) {
        const healthData = (await healthRes.json()) as HealthTelemetry;
        if (healthData?.counts) {
          setTelemetry(healthData);
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Refresh failed: ${err.message}`
          : "Refresh failed",
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function handlePingMcp() {
    setPingingMcp(true);
    setErrorMessage(null);
    const startedAt = performance.now();
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: `ping-${Date.now()}`,
          method: "ping",
          params: {},
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
      if (!res.ok || json.error) {
        setMcpPingResult({ ok: false, latencyMs });
        setErrorMessage(json.error?.message ?? `MCP ping HTTP ${res.status}`);
        return;
      }
      setMcpPingResult({ ok: true, latencyMs });
    } catch (err) {
      const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
      setMcpPingResult({ ok: false, latencyMs });
      setErrorMessage(
        err instanceof Error
          ? `MCP ping failed: ${err.message}`
          : "MCP ping failed",
      );
    } finally {
      setPingingMcp(false);
    }
  }

  async function handleCopyZedMcp() {
    try {
      const mcpEndpoint =
        overview.items.find((item) => item.id === "zed-mcp")?.endpointOrPath ??
        "http://127.0.0.1:3000/api/mcp";
      await navigator.clipboard.writeText(
        buildZedMcpConfigSnippet(mcpEndpoint),
      );
      setCopiedMcp(true);
      window.setTimeout(() => setCopiedMcp(false), 1800);
    } catch {
      setErrorMessage("Clipboard access denied in this browser context.");
    }
  }

  function handleExportDiagnostics() {
    const payload = {
      exportedAt: new Date().toISOString(),
      checkedAt: overview.checkedAt,
      backupCount,
      summary: {
        total: overview.items.length,
        healthyOrConfigured: healthyCount,
        needsAttention: attentionCount,
      },
      items: overview.items,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mintaai-integrations-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            Integrations &amp; Local Runtime
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Live local-first diagnostics across SQLite WAL, Zed MCP, Obsidian
            vaults, AI providers, and Git workspaces.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePingMcp}
            disabled={pingingMcp}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] transition-colors hover:border-[var(--color-green)] disabled:opacity-60"
          >
            <Radio
              className={`h-3.5 w-3.5 ${
                mcpPingResult?.ok
                  ? "text-[var(--color-green)]"
                  : mcpPingResult && !mcpPingResult.ok
                    ? "text-[var(--color-red)]"
                    : "text-[var(--color-teal)]"
              }`}
            />
            {pingingMcp
              ? "Pinging MCP..."
              : mcpPingResult
                ? mcpPingResult.ok
                  ? `MCP Pong (${mcpPingResult.latencyMs}ms)`
                  : `MCP Error (${mcpPingResult.latencyMs}ms)`
                : "Ping MCP"}
          </button>

          <button
            type="button"
            onClick={handleCopyZedMcp}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:border-[var(--color-mauve)] transition-colors"
          >
            {copiedMcp ? (
              <Check className="h-3.5 w-3.5 text-[var(--color-green)]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[var(--color-mauve)]" />
            )}
            {copiedMcp ? "Copied Zed MCP JSON" : "Copy Zed MCP Config"}
          </button>

          <button
            type="button"
            onClick={handleExportDiagnostics}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:border-[var(--color-sapphire)] transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-sapphire)]" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)] disabled:opacity-60 transition-colors"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[var(--color-lavender)] ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            {refreshing ? "Checking..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* 4-Card Runtime Health KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Healthy / Configured
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--color-green)]">
            {healthyCount}
            <span className="ml-1 text-xs font-normal text-[var(--color-subtext0)]">
              / {overview.items.length}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Needs Attention
          </p>
          <p
            className={`mt-1.5 text-2xl font-semibold ${
              attentionCount > 0
                ? "text-[var(--color-yellow)]"
                : "text-[var(--color-text)]"
            }`}
          >
            {attentionCount}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Live MCP Tools
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--color-mauve)]">
            {telemetry?.counts.mcpTools ?? initialMcpToolCount}
            <span className="ml-1.5 font-mono text-[11px] font-normal text-[var(--color-subtext0)]">
              /api/mcp
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            SQLite WAL Backups
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--color-sapphire)]">
            {backupCount}
          </p>
        </div>
      </div>

      {/* Live SQLite Control-Plane Entity Telemetry */}
      {telemetry ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-[var(--color-subtext1)]">
            <Activity className="h-3.5 w-3.5 text-[var(--color-teal)]" />
            <span>SQLite {telemetry.journalMode.toUpperCase()} Telemetry</span>
            <span className="font-mono text-[11px] text-[var(--color-overlay1)]">
              uptime {telemetry.uptimeSeconds}s
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--color-subtext0)]">
            <span>{telemetry.counts.projects} projects</span>
            <span>·</span>
            <span>{telemetry.counts.tasks} tasks</span>
            <span>·</span>
            <span>{telemetry.counts.specifications} specs</span>
            <span>·</span>
            <span>{telemetry.counts.knowledgeNotes} notes</span>
            <span>·</span>
            <span>{telemetry.counts.memories} memories</span>
            <span>·</span>
            <span>{telemetry.counts.evidenceRuns} evidence</span>
            <span>·</span>
            <span>{telemetry.counts.checkpoints} checkpoints</span>
            <span>·</span>
            <span>{telemetry.counts.skills} skills</span>
          </div>
        </div>
      ) : null}

      {/* Filter Pills & Timestamp */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${overview.items.length})` },
              { id: "healthy", label: `Healthy (${healthyCount})` },
              { id: "attention", label: `Needs Attention (${attentionCount})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === pill.id
                  ? "bg-[var(--color-mauve)] text-[var(--color-base)]"
                  : "border border-[var(--color-surface1)] bg-[var(--color-mantle)] text-[var(--color-subtext1)] hover:text-[var(--color-text)]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-[var(--color-overlay1)]">
          Checked {new Date(overview.checkedAt).toLocaleString()}
        </span>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-[var(--color-yellow)]/40 bg-[var(--color-yellow)]/10 px-4 py-2.5 text-xs text-[var(--color-yellow)]"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {filteredItems.map((item) => {
          const isOk =
            item.status === "healthy" || item.status === "configured";
          const link = ACTION_LINK_BY_ID[item.id];
          return (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Plug className="h-4 w-4 text-[var(--color-mauve)]" />
                    <h2 className="text-sm font-semibold text-[var(--color-text)]">
                      {item.name}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                      isOk
                        ? "bg-[var(--color-green)]/15 text-[var(--color-green)]"
                        : "bg-[var(--color-yellow)]/15 text-[var(--color-yellow)]"
                    }`}
                  >
                    {isOk ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <CircleDashed className="h-3 w-3" />
                    )}
                    {item.status}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[var(--color-subtext1)]">
                  {item.summary}
                </p>

                {item.endpointOrPath && (
                  <p className="font-mono text-[11px] text-[var(--color-lavender)]">
                    {item.endpointOrPath}
                  </p>
                )}
              </div>

              {link && (
                <div>
                  <Link
                    href={link.href}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-sapphire)] hover:underline"
                  >
                    {link.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-8 text-center text-sm text-[var(--color-subtext0)]">
          No integrations match this status filter.
        </div>
      ) : null}
    </div>
  );
}

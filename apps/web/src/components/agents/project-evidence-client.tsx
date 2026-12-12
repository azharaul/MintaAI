"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  MinusCircle,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  EvidenceKind,
  EvidenceStatus,
  VerificationEvidence,
} from "@mintaai/shared";
import { AiAutoFillButton } from "@/components/planner/ai-autofill-button";

const EVIDENCE_KINDS: EvidenceKind[] = [
  "lint",
  "typecheck",
  "unit_test",
  "integration_test",
  "e2e_test",
  "build",
  "security_check",
  "manual_review",
];

interface ProjectEvidenceClientProps {
  projectId: string;
  projectName: string;
  initialEvidence: VerificationEvidence[];
  initialHandoverMd: string;
  initialZedConfigJson: string;
}

export function ProjectEvidenceClient({
  projectId,
  projectName,
  initialEvidence,
  initialHandoverMd,
  initialZedConfigJson,
}: ProjectEvidenceClientProps) {
  const [evidence, setEvidence] =
    useState<VerificationEvidence[]>(initialEvidence);
  const [handoverMd, setHandoverMd] = useState(initialHandoverMd);
  const [kind, setKind] = useState<EvidenceKind>("build");
  const [status, setStatus] = useState<EvidenceStatus>("passed");
  const [command, setCommand] = useState("");
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedZed, setCopiedZed] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | EvidenceStatus>(
    "all",
  );
  const [kindFilter, setKindFilter] = useState<"all" | EvidenceKind>("all");
  const [query, setQuery] = useState("");

  const stats = useMemo(() => {
    const total = evidence.length;
    const passed = evidence.filter((ev) => ev.status === "passed").length;
    const failed = evidence.filter((ev) => ev.status === "failed").length;
    const skipped = evidence.filter((ev) => ev.status === "skipped").length;
    const evaluated = passed + failed;
    const passRate = evaluated > 0 ? Math.round((passed / evaluated) * 100) : 0;
    return { total, passed, failed, skipped, passRate };
  }, [evidence]);

  const filteredEvidence = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return evidence.filter((ev) => {
      if (statusFilter !== "all" && ev.status !== statusFilter) return false;
      if (kindFilter !== "all" && ev.kind !== kindFilter) return false;
      if (needle.length > 0) {
        const haystack =
          `${ev.summary} ${ev.command ?? ""} ${ev.recordedBy} ${ev.kind}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [evidence, statusFilter, kindFilter, query]);

  async function refreshEvidence() {
    const [eRes, hRes] = await Promise.all([
      fetch(`/api/projects/${projectId}/evidence`, { cache: "no-store" }),
      fetch(`/api/projects/${projectId}/zed/handover`, { cache: "no-store" }),
    ]);
    const [eJson, hJson] = await Promise.all([
      eRes.json().catch(() => ({})),
      hRes.json().catch(() => ({})),
    ]);
    if (Array.isArray(eJson.evidence)) {
      setEvidence(eJson.evidence);
    }
    if (hJson.handover?.markdown) {
      setHandoverMd(hJson.handover.markdown);
    }
  }

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.trim()) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/evidence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          status,
          command: command.trim() || null,
          summary: summary.trim(),
          recordedBy: "user",
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        evidence?: VerificationEvidence;
        error?: string;
      };
      if (res.ok && json.evidence) {
        const created = json.evidence;
        setEvidence((prev) => [created, ...prev]);
        setCommand("");
        setSummary("");
        const hRes = await fetch(`/api/projects/${projectId}/zed/handover`);
        const hJson = (await hRes.json().catch(() => ({}))) as {
          handover?: { markdown?: string };
        };
        if (hJson.handover?.markdown) {
          setHandoverMd(hJson.handover.markdown);
        }
      } else {
        setErrorMessage(
          json.error ??
            `Failed to record verification evidence (HTTP ${res.status}).`,
        );
      }
    } catch {
      setErrorMessage("Network error while recording verification evidence.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyHandover() {
    try {
      await navigator.clipboard.writeText(handoverMd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleCopyZedConfig() {
    try {
      await navigator.clipboard.writeText(initialZedConfigJson);
      setCopiedZed(true);
      setTimeout(() => setCopiedZed(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  function handleExportJson() {
    const payload = {
      projectId,
      projectName,
      exportedAt: new Date().toISOString(),
      stats,
      filters: {
        status: statusFilter,
        kind: kindFilter,
        query: query.trim() || null,
      },
      evidence: filteredEvidence,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-evidence-${projectId}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleExportMarkdown() {
    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      `# ${projectName} — Verification Evidence Ledger (${today})`,
      "",
      `- **Total Runs:** ${stats.total} · **Passed:** ${stats.passed} · **Failed:** ${stats.failed} · **Pass Rate:** ${stats.passRate}%`,
      "",
      "| Status | Kind | Command | Summary | Recorded |",
      "| --- | --- | --- | --- | --- |",
      ...filteredEvidence.map((ev) => {
        const cmd = ev.command
          ? `\`${ev.command.replace(/\|/g, "\\|")}\``
          : "—";
        const summary = ev.summary.replace(/\|/g, "\\|");
        return `| ${ev.status.toUpperCase()} | ${ev.kind} | ${cmd} | ${summary} | ${ev.createdAt} |`;
      }),
      "",
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-evidence-${projectId}-${today}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const hasActiveFilters =
    statusFilter !== "all" || kindFilter !== "all" || query.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            {projectName} — Verification Evidence &amp; Zed Handover
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Proof log of real test/build checks (never faked) plus a 1-click
            handover prompt so Zed coding agents read your specs and record real
            results automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <AiAutoFillButton
            projectId={projectId}
            targets={["evidence_checklist"]}
            label="Generate Verification Checklist"
            refreshLabel="Refresh Checklist from Specs"
            hasExistingData={evidence.length > 0}
            onCompleted={refreshEvidence}
          />
          <button
            type="button"
            onClick={handleExportJson}
            disabled={filteredEvidence.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-sky)]" />
            Export JSON ({filteredEvidence.length})
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={filteredEvidence.length === 0}
            title="Download filtered verification evidence as Markdown table"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-mauve)]" />
            Export MD
          </button>
        </div>
      </div>

      {/* Quick-Start Coding in Zed Card (3A) */}
      <div className="rounded-xl border border-[var(--color-mauve)]/40 bg-[var(--color-mantle)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-[var(--color-mauve)]" />
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              Ready to Start Coding in Zed? (1-Click Handover)
            </h2>
          </div>
          <p className="text-xs text-[var(--color-subtext0)]">
            Copy the handover prompt into Zed Agent Chat—Zed will pick up your
            recommended next task, follow verified Memory rules, and log real
            build/test evidence here via MCP.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyHandover}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-mauve)] px-3 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? "Copied Zed Prompt!" : "Copy Zed Prompt"}
          </button>
          <button
            type="button"
            onClick={handleCopyZedConfig}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--color-sky)]" />
            {copiedZed ? "Copied MCP JSON!" : "Copy Zed MCP Config"}
          </button>
        </div>
      </div>

      {/* Verification Health KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Total Runs
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-text)]">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Passed
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-green)]">
            {stats.passed}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Failed
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-red)]">
            {stats.failed}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Pass Rate
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-sky)]">
            {stats.passed + stats.failed > 0 ? `${stats.passRate}%` : "—"}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Record Evidence + Ledger */}
        <div className="space-y-4 lg:col-span-7">
          <form
            onSubmit={handleRecord}
            className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--color-green)]" />
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                Record Verification Evidence
              </h2>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--color-red)]/40 bg-[var(--color-red)]/10 px-3 py-2 text-xs text-[var(--color-red)]"
              >
                {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <select
                aria-label="Verification evidence kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as EvidenceKind)}
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              >
                {EVIDENCE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <select
                aria-label="Verification evidence status"
                value={status}
                onChange={(e) => setStatus(e.target.value as EvidenceStatus)}
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              >
                <option value="passed">passed</option>
                <option value="failed">failed</option>
                <option value="skipped">skipped</option>
              </select>
            </div>

            <input
              type="text"
              aria-label="Verification command"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="Command run (e.g., pnpm lint && pnpm build)"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 font-mono text-xs text-[var(--color-text)]"
            />

            <input
              type="text"
              required
              aria-label="Verification summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Verification summary (e.g., 62 routes built, 0 errors)"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--color-green)] px-4 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Recording..." : "Record Evidence"}
            </button>
          </form>

          {/* Filter Bar */}
          <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-overlay1)]" />
                <input
                  type="text"
                  aria-label="Filter verification evidence"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by summary, command, or actor..."
                  className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] py-1.5 pl-8 pr-3 text-xs text-[var(--color-text)] placeholder:text-[var(--color-overlay0)]"
                />
              </div>
              <select
                aria-label="Filter by evidence kind"
                value={kindFilter}
                onChange={(e) =>
                  setKindFilter(e.target.value as "all" | EvidenceKind)
                }
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-2.5 py-1.5 text-xs text-[var(--color-text)]"
              >
                <option value="all">All kinds</option>
                {EVIDENCE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["all", "passed", "failed", "skipped"] as const).map(
                  (pill) => (
                    <button
                      key={pill}
                      type="button"
                      onClick={() => setStatusFilter(pill)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                        statusFilter === pill
                          ? "bg-[var(--color-lavender)] text-[var(--color-crust)]"
                          : "bg-[var(--color-surface0)] text-[var(--color-subtext0)] hover:bg-[var(--color-surface1)]"
                      }`}
                    >
                      {pill}
                    </button>
                  ),
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[var(--color-overlay1)]">
                <span>
                  Showing {filteredEvidence.length} of {evidence.length}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("all");
                      setKindFilter("all");
                      setQuery("");
                    }}
                    className="text-[var(--color-sky)] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {evidence.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
                No verification evidence recorded for {projectName} yet.
              </div>
            ) : filteredEvidence.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
                No verification runs match the current filters.
              </div>
            ) : (
              filteredEvidence.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {ev.status === "passed" ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--color-green)]" />
                      ) : ev.status === "skipped" ? (
                        <MinusCircle className="h-4 w-4 text-[var(--color-yellow)]" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[var(--color-red)]" />
                      )}
                      <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] font-medium capitalize text-[var(--color-lavender)]">
                        {ev.kind}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize ${
                          ev.status === "passed"
                            ? "bg-[var(--color-green)]/15 text-[var(--color-green)]"
                            : ev.status === "skipped"
                              ? "bg-[var(--color-yellow)]/15 text-[var(--color-yellow)]"
                              : "bg-[var(--color-red)]/15 text-[var(--color-red)]"
                        }`}
                      >
                        {ev.status}
                      </span>
                      <span className="text-xs text-[var(--color-overlay1)]">
                        by {ev.recordedBy}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--color-text)]">
                      {ev.summary}
                    </p>
                    {ev.command && (
                      <p className="font-mono text-[11px] text-[var(--color-subtext0)]">
                        $ {ev.command}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--color-overlay1)]">
                    {new Date(ev.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Zed Handover Packet */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-[var(--color-mauve)]" />
                <h2 className="text-base font-semibold text-[var(--color-text)]">
                  Zed Handover Packet
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCopyHandover}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2.5 py-1 text-xs text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Copied!" : "Copy Markdown"}
              </button>
            </div>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--color-surface1)] bg-[var(--color-crust)] p-3 font-mono text-xs text-[var(--color-subtext1)]">
              {handoverMd}
            </pre>
          </div>

          <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-[var(--color-subtext0)]">
                Zed MCP Context Server Config
              </h3>
              <button
                type="button"
                onClick={handleCopyZedConfig}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2.5 py-1 text-xs text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedZed ? "Copied!" : "Copy JSON"}
              </button>
            </div>
            <pre className="overflow-auto rounded-lg border border-[var(--color-surface1)] bg-[var(--color-crust)] p-3 font-mono text-xs text-[var(--color-lavender)]">
              {initialZedConfigJson}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

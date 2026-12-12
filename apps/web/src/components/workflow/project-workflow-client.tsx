"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flag,
  GitCommitHorizontal,
  Search,
  Workflow,
} from "lucide-react";
import type {
  CheckpointRecord,
  WorkflowRun,
  WorkflowRunStatus,
} from "@mintaai/shared";
import { AiAutoFillButton } from "@/components/planner/ai-autofill-button";

const RUN_STATUSES: WorkflowRunStatus[] = [
  "active",
  "paused",
  "blocked",
  "completed",
  "cancelled",
];

interface ProjectWorkflowClientProps {
  projectId: string;
  projectName: string;
  initialRuns: WorkflowRun[];
  initialCheckpoints: CheckpointRecord[];
}

export function ProjectWorkflowClient({
  projectId,
  projectName,
  initialRuns,
  initialCheckpoints,
}: ProjectWorkflowClientProps) {
  const [runs, setRuns] = useState<WorkflowRun[]>(initialRuns);
  const [checkpoints, setCheckpoints] =
    useState<CheckpointRecord[]>(initialCheckpoints);

  const [runTitle, setRunTitle] = useState("");
  const [runPhase, setRunPhase] = useState("phase-8");
  const [runStep, setRunStep] = useState("");
  const [busyRun, setBusyRun] = useState(false);

  const [cpPhase, setCpPhase] = useState("phase-8");
  const [cpSummary, setCpSummary] = useState("");
  const [cpStatus, setCpStatus] = useState<
    "verified" | "partial" | "unverified"
  >("verified");
  const [busyCp, setBusyCp] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [runFilter, setRunFilter] = useState<"all" | WorkflowRunStatus>("all");
  const [cpFilter, setCpFilter] = useState<
    "all" | "verified" | "partial" | "unverified"
  >("all");
  const [cpQuery, setCpQuery] = useState("");
  const [copiedShaId, setCopiedShaId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const activeRuns = runs.filter((r) => r.status === "active").length;
    const completedRuns = runs.filter((r) => r.status === "completed").length;
    const verifiedCheckpoints = checkpoints.filter(
      (cp) => cp.verificationStatus === "verified",
    ).length;
    return {
      activeRuns,
      completedRuns,
      totalCheckpoints: checkpoints.length,
      verifiedCheckpoints,
    };
  }, [runs, checkpoints]);

  const filteredRuns = useMemo(() => {
    if (runFilter === "all") return runs;
    return runs.filter((r) => r.status === runFilter);
  }, [runs, runFilter]);

  const filteredCheckpoints = useMemo(() => {
    const needle = cpQuery.trim().toLowerCase();
    return checkpoints.filter((cp) => {
      if (cpFilter !== "all" && cp.verificationStatus !== cpFilter) {
        return false;
      }
      if (needle.length > 0) {
        const hay =
          `${cp.code} ${cp.phase} ${cp.summary} ${cp.branch ?? ""} ${cp.commitSha ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [checkpoints, cpFilter, cpQuery]);

  async function handleCopySha(cpId: string, sha: string) {
    try {
      await navigator.clipboard.writeText(sha);
      setCopiedShaId(cpId);
      setTimeout(() => setCopiedShaId(null), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  function handleExportLedger() {
    const payload = {
      projectId,
      projectName,
      exportedAt: new Date().toISOString(),
      stats,
      runs: filteredRuns,
      checkpoints: filteredCheckpoints,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-workflow-ledger-${projectId}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleExportLedgerMarkdown() {
    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      `# ${projectName} — Workflow & Checkpoint Ledger (${today})`,
      "",
      `- **Active Runs:** ${stats.activeRuns} · **Total Checkpoints:** ${stats.totalCheckpoints} · **Verified Checkpoints:** ${stats.verifiedCheckpoints}`,
      "",
      "## Checkpoints",
      "",
      ...(checkpoints.length === 0
        ? ["_No checkpoints recorded yet._"]
        : [
            "| Code | Phase | Status | Ref | Summary |",
            "| --- | --- | --- | --- | --- |",
            ...checkpoints.map((cp) => {
              const ref = cp.commitSha
                ? `\`${cp.branch ? `${cp.branch}@${cp.commitSha}` : cp.commitSha}\``
                : "—";
              return `| \`${cp.code}\` | ${cp.phase} | ${cp.verificationStatus} | ${ref} | ${cp.summary.replace(/\|/g, "\\|")} |`;
            }),
          ]),
      "",
      "## Workflow Runs",
      "",
      ...(runs.length === 0
        ? ["_No workflow runs recorded yet._"]
        : runs.map(
            (r) =>
              `- **[${r.status.toUpperCase()}]** ${r.title} (\`${r.phase}\`)${r.currentStep ? ` — ${r.currentStep}` : ""}`,
          )),
      "",
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-workflow-ledger-${projectId}-${today}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function refreshWorkflow() {
    const [rRes, cRes] = await Promise.all([
      fetch(`/api/projects/${projectId}/workflows`, { cache: "no-store" }),
      fetch(`/api/projects/${projectId}/checkpoints`, { cache: "no-store" }),
    ]);
    const [rJson, cJson] = await Promise.all([
      rRes.json().catch(() => ({})),
      cRes.json().catch(() => ({})),
    ]);
    if (Array.isArray(rJson.runs)) {
      setRuns(rJson.runs);
    }
    if (Array.isArray(cJson.checkpoints)) {
      setCheckpoints(cJson.checkpoints);
    }
  }

  async function handleStartRun(e: React.FormEvent) {
    e.preventDefault();
    if (!runTitle.trim()) return;
    setBusyRun(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/workflows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: runTitle.trim(),
          phase: runPhase.trim() || "phase-8",
          currentStep: runStep.trim() || null,
          status: "active",
        }),
      });
      const json = (await res.json()) as {
        run?: WorkflowRun;
        message?: string;
      };
      if (res.ok && json.run) {
        const createdRun = json.run;
        setRuns((prev) => [createdRun, ...prev]);
        setRunTitle("");
        setRunStep("");
      } else {
        setErrorMessage(
          json.message ?? `Failed to create workflow run (HTTP ${res.status}).`,
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while creating workflow run.",
      );
    } finally {
      setBusyRun(false);
    }
  }

  async function handleUpdateRunStatus(
    runId: string,
    status: WorkflowRunStatus,
  ) {
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/workflows/${runId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as {
        run?: WorkflowRun;
        message?: string;
      };
      if (res.ok && json.run) {
        const updatedRun = json.run;
        setRuns((prev) => prev.map((r) => (r.id === runId ? updatedRun : r)));
      } else {
        setErrorMessage(
          json.message ??
            `Failed to update workflow status (HTTP ${res.status}).`,
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while updating workflow status.",
      );
    }
  }

  async function handleCreateCheckpoint(e: React.FormEvent) {
    e.preventDefault();
    if (!cpSummary.trim()) return;
    setBusyCp(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/checkpoints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: cpPhase.trim() || "phase-8",
          summary: cpSummary.trim(),
          verificationStatus: cpStatus,
        }),
      });
      const json = (await res.json()) as {
        checkpoint?: CheckpointRecord;
        message?: string;
      };
      if (res.ok && json.checkpoint) {
        const createdCheckpoint = json.checkpoint;
        setCheckpoints((prev) => [createdCheckpoint, ...prev]);
        setCpSummary("");
      } else {
        setErrorMessage(
          json.message ?? `Failed to record checkpoint (HTTP ${res.status}).`,
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while recording checkpoint.",
      );
    } finally {
      setBusyCp(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            {projectName} — Persistent Workflow &amp; Checkpoints
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Savepoints for your project: track which build phase you&apos;re in
            and record Git checkpoints so you or Zed can pause and resume
            cleanly anytime.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <AiAutoFillButton
            projectId={projectId}
            targets={["workflow"]}
            label="Initialize Workflow with AI"
            refreshLabel="Refresh Workflow from Specs"
            hasExistingData={runs.length > 0 || checkpoints.length > 0}
            onCompleted={refreshWorkflow}
          />
          <button
            type="button"
            onClick={handleExportLedger}
            disabled={runs.length === 0 && checkpoints.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-sky)]" />
            Export Ledger JSON
          </button>
          <button
            type="button"
            onClick={handleExportLedgerMarkdown}
            disabled={runs.length === 0 && checkpoints.length === 0}
            title="Download workflow runs and checkpoints as Markdown report"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-mauve)]" />
            Export MD
          </button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--color-red)]/40 bg-[var(--color-red)]/10 px-4 py-2.5 text-xs text-[var(--color-red)]"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Workflow & Checkpoint KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Active Runs
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-mauve)]">
            {stats.activeRuns}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Completed Runs
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-green)]">
            {stats.completedRuns}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Checkpoints
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-text)]">
            {stats.totalCheckpoints}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Verified Checkpoints
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-sky)]">
            {stats.verifiedCheckpoints}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Workflow Runs */}
        <div className="space-y-4 lg:col-span-6">
          <form
            onSubmit={handleStartRun}
            className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Workflow className="h-4 w-4 text-[var(--color-mauve)]" />
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                Start Workflow Run
              </h2>
            </div>
            <input
              type="text"
              required
              aria-label="Workflow title"
              value={runTitle}
              onChange={(e) => setRunTitle(e.target.value)}
              placeholder="Workflow title (e.g., Phase 8 Verification Pass)"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Workflow phase"
                value={runPhase}
                onChange={(e) => setRunPhase(e.target.value)}
                placeholder="Phase (e.g., phase-8)"
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              />
              <input
                type="text"
                aria-label="Current workflow step"
                value={runStep}
                onChange={(e) => setRunStep(e.target.value)}
                placeholder="Current step"
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              />
            </div>
            <button
              type="submit"
              disabled={busyRun}
              className="rounded-lg bg-[var(--color-mauve)] px-4 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              {busyRun ? "Starting..." : "Create Workflow Run"}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", ...RUN_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRunFilter(st)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                    runFilter === st
                      ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
                      : "bg-[var(--color-surface0)] text-[var(--color-subtext0)] hover:bg-[var(--color-surface1)]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-[var(--color-overlay1)]">
              {filteredRuns.length} / {runs.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {runs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-6 text-center text-sm text-[var(--color-subtext0)]">
                No workflow runs recorded yet.
              </div>
            ) : filteredRuns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-6 text-center text-sm text-[var(--color-subtext0)]">
                No workflow runs match status &ldquo;{runFilter}&rdquo;.
              </div>
            ) : (
              filteredRuns.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] font-mono text-[var(--color-lavender)]">
                        {r.phase}
                      </span>
                      <span className="text-sm font-semibold text-[var(--color-text)]">
                        {r.title}
                      </span>
                    </div>
                    {r.currentStep && (
                      <p className="mt-1 text-xs text-[var(--color-subtext1)]">
                        Step: {r.currentStep}
                      </p>
                    )}
                  </div>
                  <select
                    aria-label="Workflow status"
                    value={r.status}
                    onChange={(e) =>
                      handleUpdateRunStatus(
                        r.id,
                        e.target.value as WorkflowRunStatus,
                      )
                    }
                    className="rounded border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-1 text-xs text-[var(--color-text)]"
                  >
                    {RUN_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Checkpoints */}
        <div className="space-y-4 lg:col-span-6">
          <form
            onSubmit={handleCreateCheckpoint}
            className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-[var(--color-green)]" />
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                Record Git Checkpoint
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Checkpoint phase"
                value={cpPhase}
                onChange={(e) => setCpPhase(e.target.value)}
                placeholder="Phase"
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              />
              <select
                aria-label="Checkpoint verification status"
                value={cpStatus}
                onChange={(e) =>
                  setCpStatus(
                    e.target.value as "verified" | "partial" | "unverified",
                  )
                }
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              >
                <option value="verified">verified</option>
                <option value="partial">partial</option>
                <option value="unverified">unverified</option>
              </select>
            </div>
            <input
              type="text"
              required
              aria-label="Checkpoint summary"
              value={cpSummary}
              onChange={(e) => setCpSummary(e.target.value)}
              placeholder="Checkpoint summary (auto-detects local Git HEAD & branch)"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
            <button
              type="submit"
              disabled={busyCp}
              className="rounded-lg bg-[var(--color-green)] px-4 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              {busyCp ? "Recording..." : "Record Checkpoint"}
            </button>
          </form>

          <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-overlay1)]" />
              <input
                type="text"
                aria-label="Search checkpoints"
                value={cpQuery}
                onChange={(e) => setCpQuery(e.target.value)}
                placeholder="Search checkpoints by code, phase, summary, or SHA..."
                className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] py-1.5 pl-8 pr-3 text-xs text-[var(--color-text)] placeholder:text-[var(--color-overlay0)]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["all", "verified", "partial", "unverified"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCpFilter(st)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                        cpFilter === st
                          ? "bg-[var(--color-green)] text-[var(--color-crust)]"
                          : "bg-[var(--color-surface0)] text-[var(--color-subtext0)] hover:bg-[var(--color-surface1)]"
                      }`}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>
              <span className="text-[11px] text-[var(--color-overlay1)]">
                {filteredCheckpoints.length} / {checkpoints.length}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {checkpoints.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-6 text-center text-sm text-[var(--color-subtext0)]">
                No checkpoints recorded for {projectName} yet.
              </div>
            ) : filteredCheckpoints.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-6 text-center text-sm text-[var(--color-subtext0)]">
                No checkpoints match the current filters.
              </div>
            ) : (
              filteredCheckpoints.map((cp) => (
                <div
                  key={cp.id}
                  className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle2
                        className={`h-4 w-4 ${
                          cp.verificationStatus === "verified"
                            ? "text-[var(--color-green)]"
                            : cp.verificationStatus === "partial"
                              ? "text-[var(--color-yellow)]"
                              : "text-[var(--color-overlay1)]"
                        }`}
                      />
                      <span className="font-mono text-xs font-semibold text-[var(--color-mauve)]">
                        {cp.code}
                      </span>
                      <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] text-[var(--color-subtext0)]">
                        {cp.phase}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize ${
                          cp.verificationStatus === "verified"
                            ? "bg-[var(--color-green)]/15 text-[var(--color-green)]"
                            : cp.verificationStatus === "partial"
                              ? "bg-[var(--color-yellow)]/15 text-[var(--color-yellow)]"
                              : "bg-[var(--color-surface0)] text-[var(--color-overlay1)]"
                        }`}
                      >
                        {cp.verificationStatus}
                      </span>
                    </div>
                    {cp.commitSha && (
                      <button
                        type="button"
                        onClick={() => handleCopySha(cp.id, cp.commitSha ?? "")}
                        title="Copy commit SHA"
                        className="inline-flex items-center gap-1 rounded bg-[var(--color-base)] px-2 py-0.5 font-mono text-xs text-[var(--color-sapphire)] hover:bg-[var(--color-surface0)]"
                      >
                        <GitCommitHorizontal className="h-3.5 w-3.5" />
                        {cp.branch
                          ? `${cp.branch}@${cp.commitSha}`
                          : cp.commitSha}
                        {copiedShaId === cp.id ? (
                          <Check className="h-3 w-3 text-[var(--color-green)]" />
                        ) : (
                          <Copy className="h-3 w-3 opacity-70" />
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-[var(--color-text)]">
                    {cp.summary}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

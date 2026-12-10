"use client";

import { useState } from "react";
import { CheckCircle2, Flag, GitCommitHorizontal, Workflow } from "lucide-react";
import type {
  CheckpointRecord,
  WorkflowRun,
  WorkflowRunStatus,
} from "@mintaai/shared";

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
  const [runPhase, setRunPhase] = useState("phase-6");
  const [runStep, setRunStep] = useState("");
  const [busyRun, setBusyRun] = useState(false);

  const [cpPhase, setCpPhase] = useState("phase-6");
  const [cpSummary, setCpSummary] = useState("");
  const [cpStatus, setCpStatus] = useState<
    "verified" | "partial" | "unverified"
  >("verified");
  const [busyCp, setBusyCp] = useState(false);

  async function handleStartRun(e: React.FormEvent) {
    e.preventDefault();
    if (!runTitle.trim()) return;
    setBusyRun(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/workflows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: runTitle.trim(),
          phase: runPhase.trim() || "phase-6",
          currentStep: runStep.trim() || null,
          status: "active",
        }),
      });
      const json = await res.json();
      if (res.ok && json.run) {
        setRuns((prev) => [json.run, ...prev]);
        setRunTitle("");
        setRunStep("");
      }
    } finally {
      setBusyRun(false);
    }
  }

  async function handleUpdateRunStatus(
    runId: string,
    status: WorkflowRunStatus,
  ) {
    const res = await fetch(`/api/workflows/${runId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (res.ok && json.run) {
      setRuns((prev) => prev.map((r) => (r.id === runId ? json.run : r)));
    }
  }

  async function handleCreateCheckpoint(e: React.FormEvent) {
    e.preventDefault();
    if (!cpSummary.trim()) return;
    setBusyCp(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/checkpoints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: cpPhase.trim() || "phase-6",
          summary: cpSummary.trim(),
          verificationStatus: cpStatus,
        }),
      });
      const json = await res.json();
      if (res.ok && json.checkpoint) {
        setCheckpoints((prev) => [json.checkpoint, ...prev]);
        setCpSummary("");
      }
    } finally {
      setBusyCp(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
          {projectName} — Persistent Workflow &amp; Checkpoints
        </h1>
        <p className="mt-1 text-sm text-[var(--color-subtext0)]">
          Track multi-session workflow runs, resume states, and verified Git
          checkpoints.
        </p>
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
              value={runTitle}
              onChange={(e) => setRunTitle(e.target.value)}
              placeholder="Workflow title (e.g., Phase 6 Verification Pass)"
              className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={runPhase}
                onChange={(e) => setRunPhase(e.target.value)}
                placeholder="Phase (e.g., phase-6)"
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              />
              <input
                type="text"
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

          <div className="space-y-2.5">
            {runs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-6 text-center text-sm text-[var(--color-subtext0)]">
                No workflow runs recorded yet.
              </div>
            ) : (
              runs.map((r) => (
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
                value={cpPhase}
                onChange={(e) => setCpPhase(e.target.value)}
                placeholder="Phase"
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              />
              <select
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

          <div className="space-y-2.5">
            {checkpoints.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-6 text-center text-sm text-[var(--color-subtext0)]">
                No checkpoints recorded for {projectName} yet.
              </div>
            ) : (
              checkpoints.map((cp) => (
                <div
                  key={cp.id}
                  className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[var(--color-green)]" />
                      <span className="font-mono text-xs font-semibold text-[var(--color-mauve)]">
                        {cp.code}
                      </span>
                      <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] text-[var(--color-subtext0)]">
                        {cp.phase}
                      </span>
                    </div>
                    {cp.commitSha && (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--color-sapphire)]">
                        <GitCommitHorizontal className="h-3.5 w-3.5" />
                        {cp.branch ? `${cp.branch}@${cp.commitSha}` : cp.commitSha}
                      </span>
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

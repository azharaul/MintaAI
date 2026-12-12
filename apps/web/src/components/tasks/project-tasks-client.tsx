"use client";

import { useState } from "react";
import {
  CheckSquare,
  Compass,
  Download,
  GitBranch,
  Link2,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import type {
  Milestone,
  TaskPriority,
  TaskRecommendation,
  TaskStatus,
  TaskWithDependencies,
} from "@mintaai/shared";
import { AiAutoFillButton } from "@/components/planner/ai-autofill-button";

const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
  { value: "backlog", label: "Backlog" },
  { value: "ready", label: "Ready" },
  { value: "in_progress", label: "In Progress" },
  { value: "in_review", label: "In Review" },
  { value: "blocked", label: "Blocked" },
  { value: "done", label: "Done" },
  { value: "cancelled", label: "Cancelled" },
];

const BOARD_COLUMNS: TaskStatus[] = [
  "backlog",
  "ready",
  "in_progress",
  "in_review",
  "done",
];

const PRIORITIES: TaskPriority[] = ["critical", "high", "medium", "low"];

function priorityBadgeClass(p: TaskPriority): string {
  switch (p) {
    case "critical":
      return "bg-[var(--color-red)]/15 text-[var(--color-red)]";
    case "high":
      return "bg-[var(--color-peach)]/15 text-[var(--color-peach)]";
    case "medium":
      return "bg-[var(--color-yellow)]/15 text-[var(--color-yellow)]";
    default:
      return "bg-[var(--color-surface1)] text-[var(--color-subtext0)]";
  }
}

interface ProjectTasksClientProps {
  projectId: string;
  projectName: string;
  initialMilestones: Milestone[];
  initialTasks: TaskWithDependencies[];
  initialRecommendation: TaskRecommendation;
}

export function ProjectTasksClient({
  projectId,
  projectName,
  initialMilestones,
  initialTasks,
  initialRecommendation,
}: ProjectTasksClientProps) {
  const [milestones, setMilestones] = useState<Milestone[]>(initialMilestones);
  const [tasks, setTasks] = useState<TaskWithDependencies[]>(initialTasks);
  const [recommendation, setRecommendation] = useState<TaskRecommendation>(
    initialRecommendation,
  );

  const [viewMode, setViewMode] = useState<"board" | "backlog">("board");
  const [milestoneFilter, setMilestoneFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>(
    "all",
  );
  const [taskQuery, setTaskQuery] = useState("");
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [ownerName, setOwnerName] = useState("lead-agent");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Change-Impact Inspector
  const [impactLoadingId, setImpactLoadingId] = useState<string | null>(null);
  const [impactReport, setImpactReport] = useState<{
    taskId: string;
    taskCode: string;
    taskTitle: string;
    impactLevel: "low" | "medium" | "high";
    upstreamBlockers: Array<{
      id: string;
      code: string;
      title: string;
      status: TaskStatus;
    }>;
    transitiveDependents: Array<{
      id: string;
      code: string;
      title: string;
      status: TaskStatus;
      depth: number;
    }>;
  } | null>(null);

  async function handleInspectImpact(taskId: string) {
    setImpactLoadingId(taskId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}/impact`);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          json?.message ??
            json?.error?.message ??
            "Failed to analyze task impact",
        );
      } else {
        setImpactReport(json.impact ?? null);
      }
    } finally {
      setImpactLoadingId(null);
    }
  }

  // New Task form
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPriority, setNewPriority] = useState<TaskPriority>("medium");
  const [newStatus, setNewStatus] = useState<TaskStatus>("ready");
  const [newMilestoneId, setNewMilestoneId] = useState<string>("");
  const [newCriteriaText, setNewCriteriaText] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);

  // New Milestone form
  const [msTitle, setMsTitle] = useState("");
  const [creatingMs, setCreatingMs] = useState(false);

  async function refreshAll() {
    const [tRes, mRes, nRes] = await Promise.all([
      fetch(`/api/projects/${projectId}/tasks`),
      fetch(`/api/projects/${projectId}/milestones`),
      fetch(`/api/projects/${projectId}/tasks/next`),
    ]);
    const [tJson, mJson, nJson] = await Promise.all([
      tRes.json(),
      mRes.json(),
      nRes.json(),
    ]);
    setTasks(tJson.tasks ?? []);
    setMilestones(mJson.milestones ?? []);
    if (nJson.recommendation) {
      setRecommendation(nJson.recommendation);
    }
  }

  async function handleCreateMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!msTitle.trim()) return;
    setCreatingMs(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: msTitle.trim(),
          status: "active",
          sortOrder: milestones.length + 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to create milestone");
        return;
      }
      setMsTitle("");
      await refreshAll();
    } catch {
      setErrorMsg("Network error creating milestone.");
    } finally {
      setCreatingMs(false);
    }
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreatingTask(true);
    setErrorMsg(null);
    try {
      const acceptanceCriteria = newCriteriaText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDesc.trim() || null,
          priority: newPriority,
          status: newStatus,
          milestoneId: newMilestoneId || null,
          acceptanceCriteria,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to create task");
        return;
      }
      setNewTitle("");
      setNewDesc("");
      setNewCriteriaText("");
      await refreshAll();
    } catch {
      setErrorMsg("Network error creating task.");
    } finally {
      setCreatingTask(false);
    }
  }

  async function handleStatusChange(taskId: string, status: TaskStatus) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to update task status");
        return;
      }
      await refreshAll();
    } catch {
      setErrorMsg("Network error updating task.");
    }
  }

  async function handleClaim(taskId: string) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner: ownerName.trim() || "lead-agent" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to claim task");
        return;
      }
      await refreshAll();
    } catch {
      setErrorMsg("Network error claiming task.");
    }
  }

  async function handleRelease(taskId: string) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}/release`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to release task");
        return;
      }
      await refreshAll();
    } catch {
      setErrorMsg("Network error releasing task.");
    }
  }

  async function handleAddDependency(taskId: string, dependsOnTaskId: string) {
    if (!dependsOnTaskId) return;
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}/dependencies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dependsOnTaskId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to add dependency");
        return;
      }
      await refreshAll();
    } catch {
      setErrorMsg("Network error adding dependency.");
    }
  }

  async function handleDeleteTask(taskId: string) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json();
        setErrorMsg(json.message ?? "Failed to delete task");
        return;
      }
      await refreshAll();
    } catch {
      setErrorMsg("Network error deleting task.");
    }
  }

  const codeById = new Map(tasks.map((t) => [t.id, t.code]));
  const needle = taskQuery.trim().toLowerCase();
  const filteredTasks = tasks.filter((t) => {
    if (milestoneFilter && t.milestoneId !== milestoneFilter) return false;
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
    if (
      blockedOnly &&
      !(
        t.status !== "done" &&
        t.status !== "cancelled" &&
        t.blockedBy.length > 0
      )
    ) {
      return false;
    }
    if (needle.length > 0) {
      const hay =
        `${t.code} ${t.title} ${t.description ?? ""} ${t.claimedBy ?? ""}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  function handleExportTasksJson() {
    const payload = {
      projectId,
      projectName,
      exportedAt: new Date().toISOString(),
      milestones,
      tasks: filteredTasks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-tasks-${projectId}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleExportTasksMarkdown() {
    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      `# ${projectName} — Task Checklist (${today})`,
      "",
      `- **Total:** ${filteredTasks.length} · **Done:** ${doneCount} (${completionPct}%) · **In Progress:** ${inProgressCount} · **DAG Blocked:** ${blockedDagCount}`,
      "",
      ...filteredTasks.map((t) => {
        const mark = t.status === "done" ? "x" : " ";
        const owner = t.claimedBy ? ` · owner: \`${t.claimedBy}\`` : "";
        const blockers =
          t.blockedBy.length > 0
            ? ` · blocked by: ${t.blockedBy
                .map((id) => codeById.get(id) ?? id)
                .join(", ")}`
            : "";
        return `- [${mark}] **${t.code}** [${t.priority.toUpperCase()} / ${t.status}] ${t.title}${owner}${blockers}`;
      }),
      "",
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-tasks-${projectId}-${today}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const totalCount = filteredTasks.length;
  const doneCount = filteredTasks.filter((t) => t.status === "done").length;
  const inProgressCount = filteredTasks.filter(
    (t) => t.status === "in_progress",
  ).length;
  const blockedDagCount = filteredTasks.filter(
    (t) =>
      t.status !== "done" && t.status !== "cancelled" && t.blockedBy.length > 0,
  ).length;
  const completionPct =
    totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            {projectName} — Tasks &amp; Roadmap
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Your step-by-step build checklist: AI breaks down your Roadmap into
            milestones and ordered tasks so you and coding agents always know
            what to build next.
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <AiAutoFillButton
            projectId={projectId}
            targets={["tasks"]}
            label="Generate Tasks with AI"
            refreshLabel="Refresh Tasks from Specs"
            hasExistingData={tasks.length > 0 || milestones.length > 0}
            onCompleted={refreshAll}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={ownerName}
          onChange={(e) => setOwnerName(e.target.value)}
          aria-label="Claim owner"
          placeholder="Claim owner"
          className="w-36 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-1.5 text-xs text-[var(--color-text)]"
        />
        <select
          value={milestoneFilter}
          onChange={(e) => setMilestoneFilter(e.target.value)}
          className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-1.5 text-xs text-[var(--color-text)]"
        >
          <option value="">All milestones</option>
          {milestones.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as "all" | TaskPriority)
          }
          className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2.5 py-1.5 text-xs text-[var(--color-text)]"
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setBlockedOnly((prev) => !prev)}
          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            blockedOnly
              ? "border-[var(--color-red)]/50 bg-[var(--color-red)]/15 text-[var(--color-red)]"
              : "border-[var(--color-surface1)] bg-[var(--color-surface0)] text-[var(--color-subtext1)] hover:bg-[var(--color-surface1)]"
          }`}
        >
          Blocked Only
        </button>
        <button
          type="button"
          onClick={handleExportTasksJson}
          disabled={filteredTasks.length === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)] disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5 text-[var(--color-sky)]" />
          JSON ({filteredTasks.length})
        </button>
        <button
          type="button"
          onClick={handleExportTasksMarkdown}
          disabled={filteredTasks.length === 0}
          title="Download filtered tasks as Markdown checklist"
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)] disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5 text-[var(--color-mauve)]" />
          MD
        </button>
        <div className="inline-flex rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("board")}
            className={`rounded-md px-3 py-1 text-xs font-medium ${
              viewMode === "board"
                ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
                : "text-[var(--color-subtext1)]"
            }`}
          >
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode("backlog")}
            className={`rounded-md px-3 py-1 text-xs font-medium ${
              viewMode === "backlog"
                ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
                : "text-[var(--color-subtext1)]"
            }`}
          >
            Backlog
          </button>
        </div>
      </div>

      {/* Live Task Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-overlay1)]" />
        <input
          type="text"
          value={taskQuery}
          onChange={(e) => setTaskQuery(e.target.value)}
          placeholder="Search tasks by code, title, description, or claim owner..."
          className="w-full rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] py-2 pl-9 pr-3 text-xs text-[var(--color-text)] placeholder:text-[var(--color-overlay0)]"
        />
      </div>

      {/* Deterministic Next-Task Recommendation Banner */}
      <div className="rounded-xl border border-[var(--color-mauve)]/40 bg-[var(--color-mauve)]/10 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-mauve)]" />
            <div>
              <p className="text-xs font-medium text-[var(--color-mauve)]">
                Recommended Next Task
              </p>
              {recommendation.task ? (
                <>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--color-text)]">
                    <span className="font-mono text-[var(--color-lavender)]">
                      {recommendation.task.code}
                    </span>{" "}
                    — {recommendation.task.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-subtext0)]">
                    Score {recommendation.score} (
                    {recommendation.reasons.join(", ")}) ·{" "}
                    {recommendation.eligibleCount} eligible ·{" "}
                    {recommendation.blockedCount} blocked
                  </p>
                </>
              ) : (
                <p className="mt-0.5 text-sm text-[var(--color-subtext0)]">
                  No unclaimed unblocked tasks right now (
                  {recommendation.blockedCount} blocked).
                </p>
              )}
            </div>
          </div>

          {recommendation.task && (
            <button
              type="button"
              onClick={() => handleClaim(recommendation.task!.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-mauve)] px-4 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90"
            >
              <Lock className="h-3.5 w-3.5" />
              Claim as {ownerName || "lead-agent"}
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[var(--color-red)]/40 bg-[var(--color-red)]/10 px-4 py-3 text-sm text-[var(--color-red)]"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Creation Bar (Task + Milestone) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <form
          onSubmit={handleCreateTask}
          className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 space-y-3 lg:col-span-8"
        >
          <div className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-[var(--color-teal)]" />
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              Create Task
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Task title"
              className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-2 text-xs text-[var(--color-text)]"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as TaskStatus)}
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-2 text-xs text-[var(--color-text)]"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                value={newMilestoneId}
                onChange={(e) => setNewMilestoneId(e.target.value)}
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-2 text-xs text-[var(--color-text)]"
              >
                <option value="">No milestone</option>
                {milestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Description (optional)"
              className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
            />
            <input
              type="text"
              value={newCriteriaText}
              onChange={(e) => setNewCriteriaText(e.target.value)}
              placeholder="Acceptance criteria (optional)"
              className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
            />
          </div>
          <button
            type="submit"
            disabled={creatingTask}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-teal)] px-4 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {creatingTask ? "Adding..." : "Add Task"}
          </button>
        </form>

        <form
          onSubmit={handleCreateMilestone}
          className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 space-y-3 lg:col-span-4"
        >
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[var(--color-sapphire)]" />
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              Milestones ({milestones.length})
            </h2>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="New milestone title"
              className="flex-1 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
            />
            <button
              type="submit"
              disabled={creatingMs}
              className="rounded-lg bg-[var(--color-sapphire)] px-3 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              Add
            </button>
          </div>
          <div className="space-y-1.5 max-h-24 overflow-y-auto">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded bg-[var(--color-base)] px-2.5 py-1.5 text-xs"
              >
                <span className="text-[var(--color-text)]">{m.title}</span>
                <span className="text-[11px] text-[var(--color-subtext0)]">
                  {m.status}
                </span>
              </div>
            ))}
          </div>
        </form>
      </div>

      {/* Change-Impact Analysis Panel */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-4 py-3">
          <div className="text-[11px] font-medium text-[var(--color-subtext0)]">
            Total Tasks
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-[var(--color-text)]">
            {totalCount}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-4 py-3">
          <div className="text-[11px] font-medium text-[var(--color-subtext0)]">
            In Progress
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-[var(--color-sapphire)]">
            {inProgressCount}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-4 py-3">
          <div className="text-[11px] font-medium text-[var(--color-subtext0)]">
            Blocked by DAG
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-[var(--color-red)]">
            {blockedDagCount}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-4 py-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--color-subtext0)]">
            <span>Completion</span>
            <span className="font-mono text-[var(--color-green)]">
              {completionPct}%
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface0)]">
            <div
              className="h-full rounded-full bg-[var(--color-green)] transition-colors"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {impactReport && (
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[var(--color-mauve)]" />
              <h3 className="text-sm font-semibold text-[var(--color-text)]">
                Change-Impact Analysis —{" "}
                <span className="font-mono text-[var(--color-lavender)]">
                  {impactReport.taskCode}
                </span>{" "}
                {impactReport.taskTitle}
              </h3>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-semibold capitalize ${
                  impactReport.impactLevel === "high"
                    ? "bg-[var(--color-red)]/15 text-[var(--color-red)]"
                    : impactReport.impactLevel === "medium"
                      ? "bg-[var(--color-yellow)]/15 text-[var(--color-yellow)]"
                      : "bg-[var(--color-green)]/15 text-[var(--color-green)]"
                }`}
              >
                {impactReport.impactLevel} impact
              </span>
            </div>
            <button
              type="button"
              onClick={() => setImpactReport(null)}
              aria-label="Close impact panel"
              className="rounded p-1 text-[var(--color-subtext0)] hover:bg-[var(--color-surface0)] hover:text-[var(--color-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2 text-xs">
            <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3 space-y-1.5">
              <p className="font-semibold text-[var(--color-subtext1)]">
                Upstream Blockers ({impactReport.upstreamBlockers.length})
              </p>
              {impactReport.upstreamBlockers.length === 0 ? (
                <p className="text-[var(--color-subtext0)]">
                  No unfinished upstream blockers.
                </p>
              ) : (
                impactReport.upstreamBlockers.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate text-[var(--color-text)]">
                      <span className="font-mono text-[var(--color-red)]">
                        {b.code}
                      </span>{" "}
                      {b.title}
                    </span>
                    <span className="text-[11px] text-[var(--color-subtext0)]">
                      {b.status}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3 space-y-1.5">
              <p className="font-semibold text-[var(--color-subtext1)]">
                Downstream Blast Radius (
                {impactReport.transitiveDependents.length})
              </p>
              {impactReport.transitiveDependents.length === 0 ? (
                <p className="text-[var(--color-subtext0)]">
                  No downstream tasks depend on this task.
                </p>
              ) : (
                impactReport.transitiveDependents.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate text-[var(--color-text)]">
                      <span className="font-mono text-[var(--color-peach)]">
                        {d.code}
                      </span>{" "}
                      {d.title}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--color-subtext0)]">
                      hop {d.depth}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Board or Backlog View */}
      {viewMode === "board" ? (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {BOARD_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col);
            return (
              <div
                key={col}
                className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[var(--color-surface1)] pb-2">
                  <span className="text-xs font-medium capitalize text-[var(--color-subtext1)]">
                    {col.replace("_", " ")}
                  </span>
                  <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] text-[var(--color-subtext0)]">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[var(--color-lavender)]">
                          {t.code}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${priorityBadgeClass(t.priority)}`}
                        >
                          {t.priority}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[var(--color-text)]">
                        {t.title}
                      </p>

                      {t.blockedBy.length > 0 && (
                        <p className="text-[11px] text-[var(--color-red)]">
                          Blocked by:{" "}
                          {t.blockedBy
                            .map((id) => codeById.get(id) ?? id)
                            .join(", ")}
                        </p>
                      )}

                      {t.claimedBy && (
                        <p className="text-[11px] text-[var(--color-teal)]">
                          Claimed by {t.claimedBy}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <select
                          aria-label={`Status for ${t.code}`}
                          value={t.status}
                          onChange={(e) =>
                            handleStatusChange(
                              t.id,
                              e.target.value as TaskStatus,
                            )
                          }
                          className="rounded border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-1.5 py-1 text-[11px] text-[var(--color-text)]"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>

                        {t.claimedBy ? (
                          <button
                            type="button"
                            onClick={() => handleRelease(t.id)}
                            className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] px-2 py-1 text-[11px] text-[var(--color-yellow)] hover:bg-[var(--color-surface0)]"
                          >
                            <Unlock className="h-3 w-3" />
                            Release
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleClaim(t.id)}
                            className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] px-2 py-1 text-[11px] text-[var(--color-teal)] hover:bg-[var(--color-surface0)]"
                          >
                            <Lock className="h-3 w-3" />
                            Claim
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={impactLoadingId === t.id}
                          onClick={() => handleInspectImpact(t.id)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] px-2 py-1 text-[11px] text-[var(--color-mauve)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
                        >
                          <GitBranch className="h-3 w-3" />
                          {impactLoadingId === t.id ? "..." : "Impact"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
              No tasks found for this project yet.
            </div>
          ) : (
            filteredTasks.map((t) => (
              <div
                key={t.id}
                className="flex flex-col gap-3 rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--color-lavender)]">
                      {t.code}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium capitalize ${priorityBadgeClass(t.priority)}`}
                    >
                      {t.priority}
                    </span>
                    {t.claimedBy && (
                      <span className="rounded bg-[var(--color-teal)]/15 px-2 py-0.5 text-[11px] text-[var(--color-teal)]">
                        Owner: {t.claimedBy}
                      </span>
                    )}
                    {t.blockedBy.length > 0 && (
                      <span className="rounded bg-[var(--color-red)]/15 px-2 py-0.5 text-[11px] text-[var(--color-red)]">
                        Blocked by{" "}
                        {t.blockedBy
                          .map((id) => codeById.get(id) ?? id)
                          .join(", ")}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[var(--color-text)]">
                    {t.title}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Add dependency to ${t.code}`}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        void handleAddDependency(t.id, e.target.value);
                        e.target.value = "";
                      }
                    }}
                    className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-1.5 text-xs text-[var(--color-subtext1)]"
                  >
                    <option value="">+ Depends on...</option>
                    {tasks
                      .filter((other) => other.id !== t.id)
                      .map((other) => (
                        <option key={other.id} value={other.id}>
                          {other.code}: {other.title}
                        </option>
                      ))}
                  </select>

                  <select
                    value={t.status}
                    onChange={(e) =>
                      handleStatusChange(t.id, e.target.value as TaskStatus)
                    }
                    className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-1.5 text-xs text-[var(--color-text)]"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>

                  {t.claimedBy ? (
                    <button
                      type="button"
                      onClick={() => handleRelease(t.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-surface1)] px-2.5 py-1.5 text-xs text-[var(--color-yellow)] hover:bg-[var(--color-surface0)]"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Release
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleClaim(t.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-surface1)] px-2.5 py-1.5 text-xs text-[var(--color-teal)] hover:bg-[var(--color-surface0)]"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Claim
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label="Delete task"
                    onClick={() => handleDeleteTask(t.id)}
                    className="rounded p-1.5 text-[var(--color-overlay1)] hover:bg-[var(--color-surface0)] hover:text-[var(--color-red)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import { Check, Database, Download } from "lucide-react";

export interface OverviewSummaryPayload {
  activeProjectsCount: number;
  totalProjectsCount: number;
  totalRepos: number;
  openTasksCount: number;
  inProgressTasksCount: number;
  blockedTasksCount: number;
  doneTasksCount: number;
  totalNotesCount: number;
  verifiedMemoriesCount: number;
  totalMemoriesCount: number;
  activeAgentSessionsCount: number;
  totalCheckpointsCount: number;
  backupsCount: number;
  projects: Array<{
    name: string;
    slug: string;
    status: string;
    openCount: number;
    doneCount: number;
    notesCount: number;
  }>;
}

export function OverviewQuickActions({
  summary,
}: {
  summary: OverviewSummaryPayload;
}) {
  const [backingUp, setBackingUp] = React.useState(false);
  const [backupState, setBackupState] = React.useState<
    "idle" | "done" | "error"
  >("idle");
  const [backupLabel, setBackupLabel] = React.useState<string>("");

  async function handleQuickBackup() {
    setBackingUp(true);
    setBackupState("idle");
    try {
      const res = await fetch("/api/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        setBackupState("error");
        return;
      }
      const data = (await res.json()) as {
        backup?: { filename?: string };
      };
      setBackupLabel(data.backup?.filename ?? "WAL backup created");
      setBackupState("done");
      window.setTimeout(() => setBackupState("idle"), 3000);
    } catch {
      setBackupState("error");
    } finally {
      setBackingUp(false);
    }
  }

  function handleExportMarkdown() {
    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      `# MintaAI Workspace Control-Plane Summary (${today})`,
      "",
      "## Control-Plane KPIs",
      "",
      "| Metric | Value |",
      "| --- | --- |",
      `| Active Projects | ${summary.activeProjectsCount} / ${summary.totalProjectsCount} (${summary.totalRepos} repos) |`,
      `| Open Tasks | ${summary.openTasksCount} (${summary.inProgressTasksCount} in progress, ${summary.blockedTasksCount} blocked) |`,
      `| Completed Tasks | ${summary.doneTasksCount} |`,
      `| Knowledge & Memory | ${summary.totalNotesCount} vault notes · ${summary.verifiedMemoriesCount}/${summary.totalMemoriesCount} verified memories |`,
      `| Agents & Checkpoints | ${summary.activeAgentSessionsCount} active sessions · ${summary.totalCheckpointsCount} checkpoints |`,
      `| SQLite WAL Backups | ${summary.backupsCount} |`,
      "",
      "## Projects",
      "",
      "| Project | Slug | Status | Open Tasks | Done Tasks | Notes |",
      "| --- | --- | --- | ---: | ---: | ---: |",
      ...summary.projects.map(
        (p) =>
          `| ${p.name} | \`${p.slug}\` | ${p.status} | ${p.openCount} | ${p.doneCount} | ${p.notesCount} |`,
      ),
      "",
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mintaai-workspace-summary-${today}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <details className="relative">
      <summary
        className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-1)]"
        title="Backup database or export a Markdown workspace summary"
      >
        {backupState === "done" ? (
          <Check
            className="h-4 w-4 text-[var(--status-success)]"
            aria-hidden="true"
          />
        ) : (
          <Database
            className="h-4 w-4 text-[var(--text-subtext)]"
            aria-hidden="true"
          />
        )}
        {backupState === "done"
          ? "Backup Saved"
          : backupState === "error"
            ? "Backup Failed"
            : "Utilities ▾"}
      </summary>
      <div className="absolute right-0 z-20 mt-1 flex w-56 flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-1.5 shadow-lg">
        <button
          type="button"
          disabled={backingUp}
          onClick={handleQuickBackup}
          title={
            backupState === "done"
              ? `Saved ${backupLabel}`
              : "Save a safe local SQLite backup copy"
          }
          className="flex items-center gap-2 rounded px-2.5 py-2 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] hover:bg-[var(--surface-0)] disabled:opacity-50"
        >
          {backupState === "done" ? (
            <Check
              className="h-3.5 w-3.5 text-[var(--status-success)]"
              aria-hidden="true"
            />
          ) : (
            <Database
              className="h-3.5 w-3.5 text-[var(--text-subtext)]"
              aria-hidden="true"
            />
          )}
          <span className="flex flex-col">
            <span className="font-medium">
              {backingUp
                ? "Creating Backup..."
                : backupState === "done"
                  ? "Backup Saved"
                  : "Quick Database Backup"}
            </span>
            <span className="text-[10px] text-[var(--text-subtext)]">
              Save a local SQLite snapshot
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={handleExportMarkdown}
          title="Download Workspace Summary as a Markdown (.md) file"
          className="flex items-center gap-2 rounded px-2.5 py-2 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] hover:bg-[var(--surface-0)]"
        >
          <Download
            className="h-3.5 w-3.5 text-[var(--text-subtext)]"
            aria-hidden="true"
          />
          <span className="flex flex-col">
            <span className="font-medium">Export Summary (.md)</span>
            <span className="text-[10px] text-[var(--text-subtext)]">
              Download workspace overview report
            </span>
          </span>
        </button>
      </div>
    </details>
  );
}

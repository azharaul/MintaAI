"use client";

import * as React from "react";
import { Check, Database, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    <>
      <Button
        type="button"
        variant="secondary"
        size="md"
        isLoading={backingUp}
        onClick={handleQuickBackup}
        title={
          backupState === "done"
            ? `Saved ${backupLabel}`
            : "Create online SQLite WAL backup (VACUUM INTO)"
        }
      >
        {backupState === "done" ? (
          <Check
            className="h-4 w-4 text-[var(--status-success)]"
            aria-hidden="true"
          />
        ) : (
          <Database className="h-4 w-4" aria-hidden="true" />
        )}
        {backupState === "done"
          ? "Backup Saved"
          : backupState === "error"
            ? "Backup Failed"
            : "Quick Backup"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="md"
        onClick={handleExportMarkdown}
        title="Download Workspace Control-Plane Summary as Markdown"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Export MD
      </Button>
    </>
  );
}

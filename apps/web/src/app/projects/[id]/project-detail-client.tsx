"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FolderOpen,
  GitBranch,
  Plus,
  Save,
  Search,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import type { ProjectWithRepositories } from "@mintaai/core";
import type { ActivityLog, GitRepoInfo, ProjectStatus } from "@mintaai/shared";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FolderPickerInput } from "@/components/ui/folder-picker-input";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/ui/state-views";

function statusVariant(status: ProjectStatus): BadgeVariant {
  switch (status) {
    case "active":
      return "success";
    case "paused":
      return "warning";
    case "archived":
      return "secondary";
  }
}

export function ProjectDetailClient({
  initialProject,
  initialActivity,
}: {
  initialProject: ProjectWithRepositories;
  initialActivity: ActivityLog[];
}) {
  const router = useRouter();
  const [project, setProject] = React.useState(initialProject);
  const [activities, setActivities] = React.useState(initialActivity);

  // Edit project state
  const [name, setName] = React.useState(initialProject.name);
  const [description, setDescription] = React.useState(
    initialProject.description ?? "",
  );
  const [status, setStatus] = React.useState<ProjectStatus>(
    initialProject.status,
  );
  const [localWorkspacePath, setLocalWorkspacePath] = React.useState(
    initialProject.localWorkspacePath ?? "",
  );
  const [saving, setSaving] = React.useState(false);
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  // Associate repo state
  const [repoPath, setRepoPath] = React.useState("");
  const [repoName, setRepoName] = React.useState("");
  const [inspecting, setInspecting] = React.useState(false);
  const [gitPreview, setGitPreview] = React.useState<GitRepoInfo | null>(null);
  const [associating, setAssociating] = React.useState(false);

  const [error, setError] = React.useState<string | null>(null);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [deletingProject, setDeletingProject] = React.useState(false);

  async function handleDeleteProjectPermanently() {
    setDeletingProject(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}?permanent=true`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? "Failed to delete project");
        setDeletingProject(false);
        return;
      }
      try {
        window.localStorage.removeItem(
          `mintaai.planner.session.v1.${project.id}`,
        );
        window.localStorage.removeItem(
          `mintaai.planner.session.v1.${project.id}::ui_ux`,
        );
        if (
          window.localStorage.getItem("mintaai.planner.lastProjectId") ===
          project.id
        ) {
          window.localStorage.removeItem("mintaai.planner.lastProjectId");
        }
      } catch {
        // Ignore storage errors
      }
      router.push("/projects");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project");
      setDeletingProject(false);
    }
  }

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      setError("Clipboard access denied by browser.");
    }
  }

  async function refreshAll() {
    const [projRes, actRes] = await Promise.all([
      fetch(`/api/projects/${project.id}`, { cache: "no-store" }),
      fetch(`/api/activity?projectId=${project.id}&limit=20`, {
        cache: "no-store",
      }),
    ]);
    if (projRes.ok) {
      const data = (await projRes.json()) as {
        project: ProjectWithRepositories;
      };
      setProject(data.project);
      setName(data.project.name);
      setDescription(data.project.description ?? "");
      setStatus(data.project.status);
      setLocalWorkspacePath(data.project.localWorkspacePath ?? "");
    }
    if (actRes.ok) {
      const data = (await actRes.json()) as { activities: ActivityLog[] };
      setActivities(data.activities);
    }
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          status,
          localWorkspacePath: localWorkspacePath.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to update project");
        return;
      }
      setSaveSuccess(true);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update project");
    } finally {
      setSaving(false);
    }
  }

  async function handleInspectGit() {
    if (!repoPath.trim()) return;
    setInspecting(true);
    setError(null);
    setGitPreview(null);
    try {
      const res = await fetch("/api/git/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ localPath: repoPath.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to inspect directory");
        return;
      }
      setGitPreview(data.gitInfo as GitRepoInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to inspect path");
    } finally {
      setInspecting(false);
    }
  }

  async function handleAssociateRepo(e: React.FormEvent) {
    e.preventDefault();
    setAssociating(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        localPath: repoPath.trim(),
      };
      if (repoName.trim()) payload.name = repoName.trim();

      const res = await fetch(`/api/projects/${project.id}/repositories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to associate repository");
        return;
      }
      setRepoPath("");
      setRepoName("");
      setGitPreview(null);
      await refreshAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to associate repository",
      );
    } finally {
      setAssociating(false);
    }
  }

  async function handleSetPrimary(repoId: string) {
    setError(null);
    const res = await fetch(
      `/api/projects/${project.id}/repositories/${repoId}`,
      { method: "PATCH" },
    );
    if (!res.ok) {
      const data = await res.json();
      setError(data.message ?? "Failed to update primary repository");
      return;
    }
    await refreshAll();
  }

  async function handleRemoveRepo(repoId: string) {
    setError(null);
    const res = await fetch(
      `/api/projects/${project.id}/repositories/${repoId}`,
      { method: "DELETE" },
    );
    if (!res.ok) {
      const data = await res.json();
      setError(data.message ?? "Failed to remove repository");
      return;
    }
    await refreshAll();
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/projects"
            className="mb-2 inline-flex items-center gap-1.5 text-[length:var(--text-xs)] text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
              {project.name}
            </h1>
            <Badge variant={statusVariant(project.status)}>
              {project.status}
            </Badge>
            <span className="font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              {project.slug}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/planner?projectId=${project.id}`}
            title="Start a Grill-Me interview or generate PRD, requirements, architecture, and roadmap"
          >
            <Button type="button" variant="primary" size="sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Plan with AI
            </Button>
          </Link>
          <details className="relative">
            <summary
              className="flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-1)]"
              title="Copy developer identifiers, CLI commands, or folder paths"
            >
              <Terminal
                className="h-3.5 w-3.5 text-[var(--text-subtext)]"
                aria-hidden="true"
              />
              Developer Copy ▾
            </summary>
            <div className="absolute right-0 z-20 mt-1 flex w-52 flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => handleCopy("project-id", project.id)}
                title={`Copy internal project ID: ${project.id}`}
                className="flex items-center gap-2 rounded px-2.5 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] hover:bg-[var(--surface-0)]"
              >
                {copiedKey === "project-id" ? (
                  <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[var(--text-subtext)]" />
                )}
                {copiedKey === "project-id"
                  ? "Copied Project ID"
                  : "Copy Project ID"}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    "cli-context",
                    `npx pnpm cli context ${project.id}`,
                  )
                }
                title={`Copy terminal command: npx pnpm cli context ${project.id}`}
                className="flex items-center gap-2 rounded px-2.5 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] hover:bg-[var(--surface-0)]"
              >
                {copiedKey === "cli-context" ? (
                  <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                ) : (
                  <Terminal className="h-3.5 w-3.5 text-[var(--text-subtext)]" />
                )}
                {copiedKey === "cli-context"
                  ? "Copied CLI Command"
                  : "Copy CLI Command"}
              </button>
              {project.localWorkspacePath ? (
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      "workspace-path",
                      project.localWorkspacePath ?? "",
                    )
                  }
                  title={`Copy local folder path: ${project.localWorkspacePath}`}
                  className="flex items-center gap-2 rounded px-2.5 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] hover:bg-[var(--surface-0)]"
                >
                  {copiedKey === "workspace-path" ? (
                    <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                  ) : (
                    <FolderOpen className="h-3.5 w-3.5 text-[var(--text-subtext)]" />
                  )}
                  {copiedKey === "workspace-path"
                    ? "Copied Folder Path"
                    : "Copy Folder Path"}
                </button>
              ) : null}
            </div>
          </details>
        </div>
      </div>

      {error ? <ErrorState title="Action failed" message={error} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Metadata + Repositories */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
              <CardDescription>
                Update project metadata, lifecycle status, or default workspace
                path.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSaveProject}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <label className="flex flex-col gap-1.5">
                  <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                    Name
                  </span>
                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                    Status
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] text-[var(--text-primary)]"
                  >
                    <option value="active">active</option>
                    <option value="paused">paused</option>
                    <option value="archived">archived</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                    Description
                  </span>
                  <Input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Project summary"
                  />
                </label>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                    Local Workspace Directory
                  </span>
                  <FolderPickerInput
                    value={localWorkspacePath}
                    onChange={setLocalWorkspacePath}
                    title="Select Project Workspace Folder"
                    placeholder="Click Browse... to choose a folder on your computer"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 hover:text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete Permanently
                    </Button>
                    {saveSuccess ? (
                      <span className="inline-flex items-center gap-1.5 text-[length:var(--text-xs)] text-[var(--status-success)]">
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Saved changes
                      </span>
                    ) : null}
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={saving}
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {confirmDeleteOpen ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-detail-project-title"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            >
              <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--status-danger)]/40 bg-[var(--bg-mantle)] p-5 shadow-xl">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Trash2
                      className="h-4 w-4 text-[var(--status-danger)]"
                      aria-hidden="true"
                    />
                    <h2
                      id="delete-detail-project-title"
                      className="text-[length:var(--text-base)] font-semibold text-[var(--text-primary)]"
                    >
                      Delete &ldquo;{project.name}&rdquo; permanently?
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={deletingProject}
                    onClick={() => setConfirmDeleteOpen(false)}
                    aria-label="Close confirmation"
                    className="rounded p-1 text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-3 text-[length:var(--text-xs)] leading-relaxed text-[var(--text-subtext)]">
                  This permanently removes the project and all of its MintaAI
                  records (specs, tasks, milestones, ADRs, memories, chat
                  history, and workflow checkpoints) from the local SQLite
                  database. This cannot be undone.
                </p>
                <p className="mt-2 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-3 py-2 text-[11px] text-[var(--text-subtext)]">
                  Your local source code folder and Obsidian Vault files on disk
                  will{" "}
                  <strong className="text-[var(--text-primary)]">not</strong> be
                  deleted.
                </p>

                <div className="mt-5 flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={deletingProject}
                    onClick={() => setConfirmDeleteOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    isLoading={deletingProject}
                    onClick={() => void handleDeleteProjectPermanently()}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Permanently
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Associated Repositories</CardTitle>
              <CardDescription>
                Bind local Git repositories. Paths are canonically resolved and
                remote credentials are automatically stripped.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {project.repositories.length === 0 ? (
                <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--surface-1)] bg-[var(--bg-base)] p-4 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  No repositories associated with this project yet.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {project.repositories.map((repo) => (
                    <div
                      key={repo.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <GitBranch
                            className="h-4 w-4 text-[var(--accent-info)]"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[var(--text-primary)]">
                            {repo.name}
                          </span>
                          <Badge variant="outline" className="font-mono">
                            {repo.defaultBranch}
                          </Badge>
                          {repo.isPrimary ? (
                            <Badge variant="primary">Primary</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                          {repo.localPath}
                        </p>
                        {repo.remoteUrl ? (
                          <p className="mt-0.5 truncate font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                            {repo.remoteUrl}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleCopy(`repo-${repo.id}`, repo.localPath)
                          }
                          title={`Copy repository path: ${repo.localPath}`}
                        >
                          {copiedKey === `repo-${repo.id}` ? (
                            <Check
                              className="h-3.5 w-3.5 text-[var(--status-success)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {copiedKey === `repo-${repo.id}`
                            ? "Copied"
                            : "Copy Path"}
                        </Button>
                        {!repo.isPrimary ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSetPrimary(repo.id)}
                          >
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            Set Primary
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove ${repo.name}`}
                          onClick={() => handleRemoveRepo(repo.id)}
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-[var(--status-danger)]"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleAssociateRepo}
                className="mt-2 flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-3.5"
              >
                <div className="text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                  Associate Local Repository
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <FolderPickerInput
                      required
                      value={repoPath}
                      onChange={setRepoPath}
                      title="Select Local Git Repository Folder"
                      placeholder="Click Browse... to pick a local Git folder"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      isLoading={inspecting}
                      onClick={handleInspectGit}
                      title="Check Git branch and remote info before linking"
                      className="shrink-0"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      Inspect
                    </Button>
                  </div>

                  <Input
                    value={repoName}
                    onChange={(e) => setRepoName(e.target.value)}
                    placeholder="Display name (optional)"
                  />

                  <div className="flex items-center justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      isLoading={associating}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Associate Repository
                    </Button>
                  </div>
                </div>

                {gitPreview ? (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-3 text-[length:var(--text-xs)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={gitPreview.isGitRepo ? "success" : "warning"}
                      >
                        {gitPreview.isGitRepo
                          ? "Git Repo Detected"
                          : "Not a Git Repo"}
                      </Badge>
                      {gitPreview.currentBranch ? (
                        <Badge variant="info" className="font-mono">
                          branch: {gitPreview.currentBranch}
                        </Badge>
                      ) : null}
                      {gitPreview.headCommit ? (
                        <Badge variant="outline" className="font-mono">
                          commit: {gitPreview.headCommit}
                        </Badge>
                      ) : null}
                      {gitPreview.isDirty ? (
                        <Badge variant="warning">dirty working tree</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1.5 font-mono text-[var(--text-subtext)]">
                      Root: {gitPreview.rootPath}
                    </p>
                    {gitPreview.remoteUrl ? (
                      <p className="mt-0.5 font-mono text-[var(--text-subtext)]">
                        Remote: {gitPreview.remoteUrl}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Project Activity */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Project Activity</CardTitle>
            <CardDescription>Recent events for this project</CardDescription>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                No activity logged yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {activities.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2.5"
                  >
                    <Badge variant="outline" className="font-mono">
                      {item.action}
                    </Badge>
                    <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-primary)]">
                      {item.summary}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-subtext)]">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

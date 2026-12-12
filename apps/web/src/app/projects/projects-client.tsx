"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FolderKanban,
  GitBranch,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { ProjectWithRepositories } from "@mintaai/core";
import type { ProjectStatus } from "@mintaai/shared";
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
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { queuePendingPlannerIdea } from "@/components/planner/planner-session-store";

type FilterStatus = "all" | ProjectStatus;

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

export function ProjectsClient({
  initialProjects,
}: {
  initialProjects: ProjectWithRepositories[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [projects, setProjects] =
    React.useState<ProjectWithRepositories[]>(initialProjects);
  const [filter, setFilter] = React.useState<FilterStatus>("active");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showCreate, setShowCreate] = React.useState(
    searchParams.get("new") === "1",
  );
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [localWorkspacePath, setLocalWorkspacePath] = React.useState("");
  const [showAdvancedCreate, setShowAdvancedCreate] = React.useState(false);
  const [submittingMode, setSubmittingMode] = React.useState<
    "plan" | "create_only" | null
  >(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [pendingDeleteProject, setPendingDeleteProject] =
    React.useState<ProjectWithRepositories | null>(null);
  const [deletingPermanent, setDeletingPermanent] = React.useState(false);

  async function handleCopyId(projectId: string) {
    try {
      await navigator.clipboard.writeText(projectId);
      setCopiedId(projectId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === projectId ? null : current));
      }, 1600);
    } catch {
      setError("Clipboard access denied by browser.");
    }
  }

  function handleExportCatalog() {
    const payload = {
      exportedAt: new Date().toISOString(),
      filter,
      searchQuery: searchQuery.trim() || null,
      count: filteredProjects.length,
      projects: filteredProjects,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mintaai-projects-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function refreshProjects() {
    const res = await fetch("/api/projects?includeArchived=true", {
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error("Failed to refresh projects");
    }
    const data = (await res.json()) as { projects: ProjectWithRepositories[] };
    setProjects(data.projects);
  }

  async function createProject(mode: "plan" | "create_only") {
    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }
    if (!localWorkspacePath.trim()) {
      setError(
        "Local project folder is required. Pick an existing folder or create a new one with Browse.",
      );
      return;
    }
    setError(null);
    setSubmittingMode(mode);
    const trimmedDescription = description.trim();
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        localWorkspacePath: localWorkspacePath.trim(),
      };
      if (slug.trim()) payload.slug = slug.trim();
      if (trimmedDescription) payload.description = trimmedDescription;

      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to create project");
        return;
      }

      setName("");
      setSlug("");
      setDescription("");
      setLocalWorkspacePath("");
      setShowAdvancedCreate(false);
      setShowCreate(false);
      const createdId = (data as { project?: { id?: string } }).project?.id;
      if (mode === "plan" && createdId) {
        if (trimmedDescription) {
          queuePendingPlannerIdea(createdId, trimmedDescription);
        }
        router.push(
          `/planner?projectId=${encodeURIComponent(createdId)}&welcome=1`,
        );
        return;
      }
      await refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setSubmittingMode(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await createProject("plan");
  }

  async function handleArchiveToggle(project: ProjectWithRepositories) {
    setBusyId(project.id);
    setError(null);
    try {
      const res =
        project.status === "archived"
          ? await fetch(`/api/projects/${project.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "active" }),
            })
          : await fetch(`/api/projects/${project.id}`, { method: "DELETE" });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message ?? "Failed to update project status");
        return;
      }
      await refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update project");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDeletePermanent() {
    if (!pendingDeleteProject) return;
    const target = pendingDeleteProject;
    setDeletingPermanent(true);
    setBusyId(target.id);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${target.id}?permanent=true`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? "Failed to permanently delete project");
        return;
      }
      try {
        window.localStorage.removeItem(
          `mintaai.planner.session.v1.${target.id}`,
        );
        window.localStorage.removeItem(
          `mintaai.planner.session.v1.${target.id}::ui_ux`,
        );
        if (
          window.localStorage.getItem("mintaai.planner.lastProjectId") ===
          target.id
        ) {
          window.localStorage.removeItem("mintaai.planner.lastProjectId");
        }
      } catch {
        // Ignore storage errors
      }
      setPendingDeleteProject(null);
      await refreshProjects();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to permanently delete project",
      );
    } finally {
      setDeletingPermanent(false);
      setBusyId(null);
    }
  }

  const filteredProjects = projects.filter((p) => {
    if (filter !== "all" && p.status !== filter) return false;
    const needle = searchQuery.trim().toLowerCase();
    if (needle.length > 0) {
      const hay =
        `${p.name} ${p.slug} ${p.description ?? ""} ${p.localWorkspacePath ?? ""}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const counts = {
    active: projects.filter((p) => p.status === "active").length,
    paused: projects.filter((p) => p.status === "paused").length,
    archived: projects.filter((p) => p.status === "archived").length,
    all: projects.length,
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
            Projects
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
            Register local development projects and bind canonical Git
            repositories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={handleExportCatalog}
            disabled={filteredProjects.length === 0}
            title="Download filtered projects catalog as JSON"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON
          </Button>
          <Button
            variant={showCreate ? "secondary" : "primary"}
            size="md"
            onClick={() => {
              setShowCreate((prev) => !prev);
              setError(null);
            }}
          >
            {showCreate ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                Close Form
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Project
              </>
            )}
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorState title="Project action failed" message={error} />
      ) : null}

      {showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>Create New Project</CardTitle>
            <CardDescription>
              Enter a project name and choose a local project folder — jump
              straight into AI Planner in 1 step, or create the project first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Project Name *
                </span>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Offline POS App or MintaAI Core"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Project Idea / Brief Summary (optional)
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe the app you want to build (e.g. an offline Android alarm clock requiring math problems to dismiss). If filled in and you click 'Create & Plan with AI', AI Planner starts the discovery interview right away."
                  className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-3 py-2 text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-overlay)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Local Project Folder *
                </span>
                <FolderPickerInput
                  required
                  value={localWorkspacePath}
                  onChange={setLocalWorkspacePath}
                  title="Select Local Project Folder"
                  placeholder="Click Browse to pick or create a local project folder"
                />
                <span className="text-[11px] text-[var(--text-overlay)]">
                  Pick the folder where your project files live (or click Browse
                  → New Folder to create one). Generated specs, Obsidian Vault
                  notes, and AGENTS.md will export here automatically.
                </span>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowAdvancedCreate((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-subtext)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {showAdvancedCreate ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Advanced options (Custom slug)
                </button>
                {showAdvancedCreate ? (
                  <label className="mt-2 flex flex-col gap-1.5">
                    <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                      Short Slug (optional — auto-generated from project name)
                    </span>
                    <Input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="e.g. offline-pos-app"
                    />
                  </label>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--surface-0)] pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={submittingMode !== null}
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={submittingMode !== null}
                  isLoading={submittingMode === "create_only"}
                  onClick={() => void createProject("create_only")}
                  title="Save the project to the list without opening AI Planner"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create Project Only
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={submittingMode !== null}
                  isLoading={submittingMode === "plan"}
                  title="Create the project and immediately start an AI Planner session"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Create &amp; Plan with AI
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Filter Tabs & Live Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["active", "paused", "archived", "all"] as const).map((tab) => (
            <Button
              key={tab}
              variant={filter === tab ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setFilter(tab)}
              className="capitalize"
            >
              {tab}
              <span className="ml-1 font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                {counts[tab]}
              </span>
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-overlay)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter projects by name, slug, or path..."
            className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] py-1.5 pl-8 pr-3 text-[length:var(--text-xs)] text-[var(--text-primary)] placeholder:text-[var(--text-overlay)]"
          />
        </div>
      </div>

      {/* Project List */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          title={`No ${filter === "all" ? "" : filter + " "}projects`}
          description={
            filter === "active"
              ? "Create your first project to start managing local repositories and workspace context."
              : "No projects match the selected status filter."
          }
          actionLabel={filter === "active" ? "New Project" : undefined}
          onAction={filter === "active" ? () => setShowCreate(true) : undefined}
          icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredProjects.map((project) => (
            <Card key={project.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/projects/${project.id}`}
                      className="block truncate text-[length:var(--text-md)] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-0.5 font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                      {project.slug}
                    </p>
                  </div>
                  <Badge variant={statusVariant(project.status)}>
                    {project.status}
                  </Badge>
                </div>
                {project.description ? (
                  <CardDescription className="mt-2 line-clamp-2">
                    {project.description}
                  </CardDescription>
                ) : null}
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                {project.localWorkspacePath ? (
                  <p className="truncate rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-2.5 py-1.5 font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                    {project.localWorkspacePath}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {(
                    [
                      [
                        "Specs",
                        `/projects/${project.id}/specs`,
                        "View PRD, requirements, architecture, and roadmap documents",
                      ],
                      [
                        "Tasks",
                        `/projects/${project.id}/tasks`,
                        "Track implementation tasks and milestones",
                      ],
                      [
                        "Memory",
                        `/projects/${project.id}/memory`,
                        "Saved decisions and conventions for AI agents",
                      ],
                      [
                        "Workflow",
                        `/projects/${project.id}/workflow`,
                        "Git checkpoints and release workflow",
                      ],
                      [
                        "Evidence",
                        `/projects/${project.id}/evidence`,
                        "Test and build verification records",
                      ],
                    ] as const
                  ).map(([label, href, tip]) => (
                    <Link
                      key={label}
                      href={href}
                      title={tip}
                      className="rounded border border-[var(--surface-0)] bg-[var(--bg-base)] px-2 py-0.5 font-medium text-[var(--text-subtext)] transition-colors hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
                    >
                      {label}
                    </Link>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Badge variant="info" title="Linked local Git repositories">
                    <GitBranch className="h-3 w-3" aria-hidden="true" />
                    {project.repositories.length}{" "}
                    {project.repositories.length === 1 ? "repo" : "repos"}
                  </Badge>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/planner?projectId=${project.id}`}
                      title="Open AI Planner to interview your idea and generate step-by-step specs"
                    >
                      <Button variant="primary" size="sm">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Plan with AI
                      </Button>
                    </Link>
                    <Link
                      href={`/projects/${project.id}`}
                      title="Open project dashboard, repositories, and settings"
                    >
                      <Button variant="secondary" size="sm">
                        Open
                      </Button>
                    </Link>
                    <details className="relative">
                      <summary
                        className="flex h-8 cursor-pointer list-none items-center rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2 text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                        title="More actions (Copy ID, Archive, Delete Permanently)"
                      >
                        More ▾
                      </summary>
                      <div className="absolute right-0 z-20 mt-1 flex w-44 flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-1.5 shadow-lg">
                        <button
                          type="button"
                          onClick={() => handleCopyId(project.id)}
                          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] hover:bg-[var(--surface-0)]"
                          title={`Copy internal project ID: ${project.id}`}
                        >
                          {copiedId === project.id ? (
                            <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedId === project.id ? "Copied ID" : "Copy ID"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === project.id}
                          onClick={() => handleArchiveToggle(project)}
                          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] hover:bg-[var(--surface-0)] disabled:opacity-50"
                        >
                          {project.status === "archived" ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" />
                              Restore
                            </>
                          ) : (
                            <>
                              <Archive className="h-3.5 w-3.5" />
                              Archive
                            </>
                          )}
                        </button>
                        <div className="my-0.5 border-t border-[var(--surface-1)]" />
                        <button
                          type="button"
                          disabled={busyId === project.id}
                          onClick={() => setPendingDeleteProject(project)}
                          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-[length:var(--text-xs)] font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete Permanently
                        </button>
                      </div>
                    </details>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {pendingDeleteProject ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-project-title"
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
                  id="delete-project-title"
                  className="text-[length:var(--text-base)] font-semibold text-[var(--text-primary)]"
                >
                  Delete &ldquo;{pendingDeleteProject.name}&rdquo; permanently?
                </h2>
              </div>
              <button
                type="button"
                disabled={deletingPermanent}
                onClick={() => setPendingDeleteProject(null)}
                aria-label="Close confirmation"
                className="rounded p-1 text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-[length:var(--text-xs)] leading-relaxed text-[var(--text-subtext)]">
              This permanently removes the project and all of its MintaAI
              records (specs, tasks, milestones, ADRs, memories, chat history,
              and workflow checkpoints) from the local SQLite database. This
              cannot be undone.
            </p>
            <p className="mt-2 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-3 py-2 text-[11px] text-[var(--text-subtext)]">
              Your local source code folder and Obsidian Vault files on disk
              will <strong className="text-[var(--text-primary)]">not</strong>{" "}
              be deleted.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={deletingPermanent}
                onClick={() => setPendingDeleteProject(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                isLoading={deletingPermanent}
                onClick={() => void handleConfirmDeletePermanent()}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete Permanently
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

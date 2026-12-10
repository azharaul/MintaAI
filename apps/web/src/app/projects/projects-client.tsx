"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  Check,
  Copy,
  Download,
  FolderKanban,
  GitBranch,
  Plus,
  RotateCcw,
  Search,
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
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/state-views";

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
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
      };
      if (slug.trim()) payload.slug = slug.trim();
      if (description.trim()) payload.description = description.trim();
      if (localWorkspacePath.trim()) {
        payload.localWorkspacePath = localWorkspacePath.trim();
      }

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
      setShowCreate(false);
      await refreshProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setSubmitting(false);
    }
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
            <CardTitle>Create Project</CardTitle>
            <CardDescription>
              Projects are stored locally in SQLite. Optional workspace paths
              are canonically verified on disk.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Project Name *
                </span>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. MintaAI Core"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Slug (optional, auto-generated)
                </span>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. mintaai-core"
                />
              </label>

              <label className="flex flex-col gap-1.5 md:col-span-2">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Description
                </span>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short summary of this project"
                />
              </label>

              <label className="flex flex-col gap-1.5 md:col-span-2">
                <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  Local Workspace Directory (optional)
                </span>
                <Input
                  value={localWorkspacePath}
                  onChange={(e) => setLocalWorkspacePath(e.target.value)}
                  placeholder="e.g. D:\Development\N2N-Projects\MintaAI"
                  className="font-mono"
                />
              </label>

              <div className="flex items-center justify-end gap-2 md:col-span-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={submitting}
                >
                  Create Project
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
                      ["Tasks", `/projects/${project.id}/tasks`],
                      ["Specs", `/projects/${project.id}/specs`],
                      ["Vault", "/knowledge"],
                      ["Memory", `/projects/${project.id}/memory`],
                      ["Evidence", `/projects/${project.id}/evidence`],
                      ["Workflow", `/projects/${project.id}/workflow`],
                    ] as const
                  ).map(([label, href]) => (
                    <Link
                      key={label}
                      href={href}
                      className="rounded border border-[var(--surface-0)] bg-[var(--bg-base)] px-2 py-0.5 font-medium text-[var(--text-subtext)] transition-colors hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
                    >
                      {label}
                    </Link>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Badge variant="info">
                    <GitBranch className="h-3 w-3" aria-hidden="true" />
                    {project.repositories.length}{" "}
                    {project.repositories.length === 1
                      ? "repository"
                      : "repositories"}
                  </Badge>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyId(project.id)}
                      title={`Copy project ID: ${project.id}`}
                    >
                      {copiedId === project.id ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-[var(--status-success)]"
                            aria-hidden="true"
                          />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          ID
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      isLoading={busyId === project.id}
                      onClick={() => handleArchiveToggle(project)}
                    >
                      {project.status === "archived" ? (
                        <>
                          <RotateCcw
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          Archive
                        </>
                      )}
                    </Button>
                    <Link href={`/projects/${project.id}`}>
                      <Button variant="secondary" size="sm">
                        Open
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

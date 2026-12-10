import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Database,
  FolderKanban,
  GitBranch,
  Plus,
  Settings,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default async function OverviewPage() {
  const { projects, activity } = await getServices();
  const [allProjects, recentActivity] = await Promise.all([
    projects.listProjectsWithRepositories({ includeArchived: true }),
    activity.listRecent({ limit: 8 }),
  ]);

  const activeProjects = allProjects.filter((p) => p.status === "active");
  const pausedProjects = allProjects.filter((p) => p.status === "paused");
  const totalRepos = allProjects.reduce((sum, p) => sum + p.repositories.length, 0);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
            Workspace Overview
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
            Local-first personal AI development workspace — Phase 1 Core Application.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/projects?new=1">
            <Button variant="primary" size="md">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Project
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="secondary" size="md">
              <Settings className="h-4 w-4" aria-hidden="true" />
              Settings
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Active Projects</CardDescription>
              <FolderKanban className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {activeProjects.length}
            </div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              {pausedProjects.length} paused · {allProjects.length} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Linked Repositories</CardDescription>
              <GitBranch className="h-4 w-4 text-[var(--accent-info)]" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {totalRepos}
            </div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              Canonical local Git associations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Recent Events</CardDescription>
              <Activity className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {recentActivity.length}
            </div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              Recorded in local audit log
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Storage Engine</CardDescription>
              <Database className="h-4 w-4 text-[var(--status-success)]" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--status-success)]" aria-hidden="true" />
              <span className="text-base font-semibold text-[var(--text-primary)]">
                SQLite WAL
              </span>
            </div>
            <p className="mt-1.5 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              Localhost-only · Foreign keys ON
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Active Projects</CardTitle>
              <CardDescription>
                Registered projects and their associated local repositories
              </CardDescription>
            </div>
            <Link href="/projects">
              <Button variant="ghost" size="sm">
                View all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {activeProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--surface-1)] bg-[var(--bg-base)] px-6 py-8 text-center">
                <p className="text-[length:var(--text-sm)] font-medium text-[var(--text-primary)]">
                  No active projects yet
                </p>
                <p className="mt-1 max-w-sm text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  Create your first project to organize local repositories, workspace settings, and
                  development history.
                </p>
                <Link href="/projects?new=1" className="mt-4">
                  <Button variant="primary" size="sm">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Create Project
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--surface-0)] rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)]">
                {activeProjects.slice(0, 6).map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 transition-colors duration-[var(--dur-micro)] hover:bg-[var(--surface-0)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[length:var(--text-sm)] font-medium text-[var(--text-primary)]">
                          {project.name}
                        </span>
                        <span className="font-mono text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                          {project.slug}
                        </span>
                      </div>
                      {project.description ? (
                        <p className="mt-0.5 truncate text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                          {project.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant="info">
                        <GitBranch className="h-3 w-3" aria-hidden="true" />
                        {project.repositories.length}
                      </Badge>
                      <Badge variant="success">active</Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest workspace mutations</CardDescription>
            </div>
            <Link href="/activity">
              <Button variant="ghost" size="sm">
                Full log
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <p className="rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-4 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                No activity recorded yet. Create a project or update settings to populate the audit
                trail.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {recentActivity.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="font-mono">
                        {item.action}
                      </Badge>
                      <span className="text-[length:var(--text-xs)] tabular-nums text-[var(--text-subtext)]">
                        {formatTimestamp(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[length:var(--text-xs)] text-[var(--text-primary)]">
                      {item.summary}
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

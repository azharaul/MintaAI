import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Brain,
  CheckSquare,
  FolderKanban,
  GitBranch,
  GitCommitHorizontal,
  Plus,
  Settings,
  Sparkles,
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
import { OverviewQuickActions } from "@/components/overview/overview-quick-actions";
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
  const { projects, activity, tasks, knowledge, agents, workflows, backups } =
    await getServices();

  const [allProjects, recentActivity, allMemories, agentSessions, backupList] =
    await Promise.all([
      projects.listProjectsWithRepositories({ includeArchived: true }),
      activity.listRecent({ limit: 8 }),
      knowledge.listMemories(),
      agents.listSessions(),
      backups.listBackups(),
    ]);

  const activeProjects = allProjects.filter((p) => p.status === "active");
  const pausedProjects = allProjects.filter((p) => p.status === "paused");
  const totalRepos = allProjects.reduce(
    (sum, p) => sum + p.repositories.length,
    0,
  );

  // Aggregate per-project metrics in parallel
  const perProjectMetrics = await Promise.all(
    allProjects.map(async (project) => {
      const [projectTasks, projectNotes, projectCheckpoints] =
        await Promise.all([
          tasks.listTasks(project.id),
          knowledge.listNotes(project.id),
          workflows.listCheckpoints(project.id),
        ]);
      const openTasks = projectTasks.filter(
        (t) => t.status !== "done" && t.status !== "cancelled",
      );
      const inProgressTasks = projectTasks.filter(
        (t) => t.status === "in_progress",
      );
      const blockedTasks = projectTasks.filter((t) => t.status === "blocked");
      const doneTasks = projectTasks.filter((t) => t.status === "done");

      return {
        projectId: project.id,
        projectName: project.name,
        openCount: openTasks.length,
        inProgressCount: inProgressTasks.length,
        blockedCount: blockedTasks.length,
        doneCount: doneTasks.length,
        notesCount: projectNotes.length,
        checkpoints: projectCheckpoints,
      };
    }),
  );

  const metricsByProjectId = new Map(
    perProjectMetrics.map((m) => [m.projectId, m]),
  );
  const openTasksCount = perProjectMetrics.reduce((s, m) => s + m.openCount, 0);
  const inProgressTasksCount = perProjectMetrics.reduce(
    (s, m) => s + m.inProgressCount,
    0,
  );
  const blockedTasksCount = perProjectMetrics.reduce(
    (s, m) => s + m.blockedCount,
    0,
  );
  const doneTasksCount = perProjectMetrics.reduce((s, m) => s + m.doneCount, 0);
  const totalNotesCount = perProjectMetrics.reduce(
    (s, m) => s + m.notesCount,
    0,
  );
  const verifiedMemoriesCount = allMemories.filter(
    (m) =>
      m.verificationStatus === "verified" ||
      m.verificationStatus === "human_confirmed",
  ).length;
  const activeAgentSessions = agentSessions.filter(
    (s) => s.status === "running",
  );

  const recentCheckpoints = perProjectMetrics
    .flatMap((m) =>
      m.checkpoints.map((cp) => ({
        ...cp,
        projectName: m.projectName,
      })),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const totalCheckpointsCount = perProjectMetrics.reduce(
    (s, m) => s + m.checkpoints.length,
    0,
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
            Workspace Overview
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
            Local-first personal AI development control plane — Projects, Tasks,
            Knowledge, Agents &amp; Checkpoints.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/projects?new=1">
            <Button variant="primary" size="md">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Project
            </Button>
          </Link>
          <Link href="/planner">
            <Button variant="secondary" size="md">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              AI Planner
            </Button>
          </Link>
          <Link href="/agents">
            <Button variant="secondary" size="md">
              <Bot className="h-4 w-4" aria-hidden="true" />
              Agents &amp; MCP
            </Button>
          </Link>
          <OverviewQuickActions
            summary={{
              activeProjectsCount: activeProjects.length,
              totalProjectsCount: allProjects.length,
              totalRepos,
              openTasksCount,
              inProgressTasksCount,
              blockedTasksCount,
              doneTasksCount,
              totalNotesCount,
              verifiedMemoriesCount,
              totalMemoriesCount: allMemories.length,
              activeAgentSessionsCount: activeAgentSessions.length,
              totalCheckpointsCount,
              backupsCount: backupList.length,
              projects: allProjects.map((p) => {
                const m = metricsByProjectId.get(p.id);
                return {
                  name: p.name,
                  slug: p.slug,
                  status: p.status,
                  openCount: m?.openCount ?? 0,
                  doneCount: m?.doneCount ?? 0,
                  notesCount: m?.notesCount ?? 0,
                };
              }),
            }}
          />
          <Link href="/settings">
            <Button variant="ghost" size="md">
              <Settings className="h-4 w-4" aria-hidden="true" />
              Settings
            </Button>
          </Link>
        </div>
      </div>

      {/* Cross-Module KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Active Projects</CardDescription>
              <FolderKanban
                className="h-4 w-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {activeProjects.length}
            </div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              {pausedProjects.length} paused · {totalRepos} linked repo
              {totalRepos === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Open Tasks</CardDescription>
              <CheckSquare
                className="h-4 w-4 text-[var(--accent-info)]"
                aria-hidden="true"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {openTasksCount}
            </div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              {inProgressTasksCount} in progress · {blockedTasksCount} blocked ·{" "}
              {doneTasksCount} done
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Knowledge &amp; Memory</CardDescription>
              <Brain
                className="h-4 w-4 text-[var(--accent-secondary)]"
                aria-hidden="true"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {totalNotesCount + allMemories.length}
            </div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              {totalNotesCount} vault notes · {verifiedMemoriesCount}/
              {allMemories.length} verified memories
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Runtime &amp; Safety</CardDescription>
              <Bot
                className="h-4 w-4 text-[var(--status-success)]"
                aria-hidden="true"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full bg-[var(--status-success)]"
                aria-hidden="true"
              />
              <span className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                {activeAgentSessions.length}
              </span>
              <span className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                active session{activeAgentSessions.length === 1 ? "" : "s"}
              </span>
            </div>
            <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              {totalCheckpointsCount} checkpoints · {backupList.length} WAL
              backup{backupList.length === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Active Projects</CardTitle>
                <CardDescription>
                  Registered projects with repository, task, and knowledge
                  telemetry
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
                    Create your first project to organize local repositories,
                    Obsidian knowledge, task dependencies, and Zed agent
                    workflows.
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
                  {activeProjects.slice(0, 6).map((project) => {
                    const stats = metricsByProjectId.get(project.id);
                    return (
                      <div
                        key={project.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors duration-[var(--dur-micro)] hover:bg-[var(--surface-0)]"
                      >
                        <Link
                          href={`/projects/${project.id}`}
                          className="min-w-0 flex-1"
                        >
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
                        </Link>
                        <div className="flex shrink-0 items-center gap-2">
                          <Link href={`/projects/${project.id}/tasks`}>
                            <Badge variant="outline">
                              <CheckSquare
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {stats?.openCount ?? 0} open
                            </Badge>
                          </Link>
                          <Badge variant="info">
                            <GitBranch className="h-3 w-3" aria-hidden="true" />
                            {project.repositories.length}
                          </Badge>
                          <Badge variant="success">active</Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Git Checkpoints */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Recent Checkpoints</CardTitle>
                <CardDescription>
                  Verified milestones and Git commit snapshots recorded across
                  projects
                </CardDescription>
              </div>
              <Link href="/integrations">
                <Button variant="ghost" size="sm">
                  Integrations
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentCheckpoints.length === 0 ? (
                <p className="rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-4 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  No checkpoints recorded yet. Open a project&apos;s Workflow
                  tab to log a verified Git checkpoint.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--surface-0)] rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)]">
                  {recentCheckpoints.map((cp) => (
                    <li
                      key={cp.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <GitCommitHorizontal
                            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                            aria-hidden="true"
                          />
                          <Link
                            href={`/projects/${cp.projectId}/workflow`}
                            className="truncate text-[length:var(--text-sm)] font-medium text-[var(--text-primary)] hover:underline"
                          >
                            {cp.code}
                          </Link>
                          <span className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                            {cp.projectName}
                          </span>
                        </div>
                        {cp.summary ? (
                          <p className="mt-0.5 truncate text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                            {cp.summary}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {cp.commitSha ? (
                          <Badge variant="outline" className="font-mono">
                            {cp.commitSha}
                          </Badge>
                        ) : null}
                        <span className="text-[length:var(--text-xs)] tabular-nums text-[var(--text-subtext)]">
                          {formatTimestamp(cp.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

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
                No activity recorded yet. Create a project or update settings to
                populate the audit trail.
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

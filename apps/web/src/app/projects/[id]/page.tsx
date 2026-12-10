import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Brain,
  CheckSquare,
  FileCode2,
  GitCommitHorizontal,
  Sparkles,
} from "lucide-react";
import { getServices } from "@/lib/server/services";
import { ProjectDetailClient } from "./project-detail-client";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { projects, activity, agents, workflows } = await getServices();
  const project = await projects.getProjectWithRepositories(id);

  if (!project) {
    notFound();
  }

  const [recentActivity, contextPacket, checkpoints] = await Promise.all([
    activity.listRecent({ projectId: project.id, limit: 20 }),
    agents.getProjectContextPacket(project.id),
    workflows.listCheckpoints(project.id),
  ]);

  const latestCheckpoint = checkpoints[0] ?? null;
  const nextTask = contextPacket.recommendedNextTask.task;

  return (
    <div className="space-y-6">
      {/* Live Project Control-Plane Summary Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href={`/projects/${project.id}/tasks`}
          className="group rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 transition-colors hover:border-[var(--color-mauve)]/50"
        >
          <div className="flex items-center justify-between text-xs text-[var(--color-subtext0)]">
            <span>Recommended Next Task</span>
            <CheckSquare className="h-4 w-4 text-[var(--color-sapphire)]" />
          </div>
          <div className="mt-2 truncate text-sm font-semibold text-[var(--color-text)]">
            {nextTask
              ? `${nextTask.code} — ${nextTask.title}`
              : "No queued tasks"}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--color-subtext0)]">
            <span>
              {contextPacket.inProgressTasks.length} in progress ·{" "}
              {contextPacket.recommendedNextTask.blockedCount} blocked
            </span>
            <ArrowRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5" />
          </div>
        </Link>

        <Link
          href={`/projects/${project.id}/memory`}
          className="group rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 transition-colors hover:border-[var(--color-mauve)]/50"
        >
          <div className="flex items-center justify-between text-xs text-[var(--color-subtext0)]">
            <span>Verified Memory</span>
            <Brain className="h-4 w-4 text-[var(--color-mauve)]" />
          </div>
          <div className="mt-2 text-xl font-semibold tabular-nums text-[var(--color-text)]">
            {contextPacket.verifiedMemories.length}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--color-subtext0)]">
            <span>Included in AGENTS.md &amp; MCP</span>
            <ArrowRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5" />
          </div>
        </Link>

        <Link
          href={`/projects/${project.id}/workflow`}
          className="group rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 transition-colors hover:border-[var(--color-mauve)]/50"
        >
          <div className="flex items-center justify-between text-xs text-[var(--color-subtext0)]">
            <span>Latest Checkpoint</span>
            <GitCommitHorizontal className="h-4 w-4 text-[var(--color-green)]" />
          </div>
          <div className="mt-2 truncate font-mono text-sm font-semibold text-[var(--color-text)]">
            {latestCheckpoint ? latestCheckpoint.code : "None yet"}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--color-subtext0)]">
            <span className="truncate">
              {latestCheckpoint?.commitSha
                ? `HEAD ${latestCheckpoint.commitSha}`
                : `${checkpoints.length} total checkpoints`}
            </span>
            <ArrowRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5" />
          </div>
        </Link>

        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--color-subtext0)]">
            <span>Agent Context &amp; Skills</span>
            <Sparkles className="h-4 w-4 text-[var(--color-peach)]" />
          </div>
          <div className="mt-2 text-xl font-semibold tabular-nums text-[var(--color-text)]">
            {contextPacket.enabledSkills.length}{" "}
            <span className="text-xs font-normal text-[var(--color-subtext0)]">
              active skill{contextPacket.enabledSkills.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-3 text-[11px]">
            <a
              href={`/api/projects/${project.id}/agents-md`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--color-lavender)] hover:underline"
            >
              <FileCode2 className="h-3 w-3" />
              AGENTS.md JSON
            </a>
            <a
              href={`/api/projects/${project.id}/context`}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[var(--color-teal)] hover:underline"
            >
              Context Packet
            </a>
          </div>
        </div>
      </section>

      <ProjectDetailClient
        initialProject={project}
        initialActivity={recentActivity}
      />
    </div>
  );
}

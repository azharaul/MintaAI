"use client";

import * as React from "react";
import { Activity, RotateCw } from "lucide-react";
import type { ActivityLog } from "@mintaai/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-views";

export function ActivityClient({
  initialActivities,
  projects,
}: {
  initialActivities: ActivityLog[];
  projects: Array<{ id: string; name: string }>;
}) {
  const [activities, setActivities] = React.useState(initialActivities);
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>("");
  const [loading, setLoading] = React.useState(false);

  const projectNames = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects],
  );

  async function refresh(projectId = selectedProjectId) {
    setLoading(true);
    try {
      const qs = projectId
        ? `?projectId=${encodeURIComponent(projectId)}&limit=100`
        : "?limit=100";
      const res = await fetch(`/api/activity${qs}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { activities: ActivityLog[] };
        setActivities(data.activities);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
            Activity Log
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
            Chronological audit trail of local workspace, project, repository, and setting events.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by project"
            value={selectedProjectId}
            onChange={(e) => {
              const next = e.target.value;
              setSelectedProjectId(next);
              void refresh(next);
            }}
            className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] text-[var(--text-primary)]"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <Button
            variant="secondary"
            size="md"
            isLoading={loading}
            onClick={() => refresh()}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {activities.length === 0 ? (
        <EmptyState
          title="No activity recorded"
          description="Events appear here automatically whenever you create or update projects, repositories, or settings."
          icon={<Activity className="h-5 w-5" aria-hidden="true" />}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Timeline ({activities.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-[var(--surface-0)]">
              {activities.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary" className="font-mono">
                        {item.action}
                      </Badge>
                      <Badge variant="outline">{item.actorType}</Badge>
                      {item.projectId && projectNames.has(item.projectId) ? (
                        <Badge variant="info">
                          {projectNames.get(item.projectId)}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-[length:var(--text-sm)] text-[var(--text-primary)]">
                      {item.summary}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[length:var(--text-xs)] tabular-nums text-[var(--text-subtext)]">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

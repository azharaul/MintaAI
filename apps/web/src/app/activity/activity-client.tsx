"use client";

import * as React from "react";
import { Activity, Download, RotateCw, Search, Trash2 } from "lucide-react";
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
  const [selectedActor, setSelectedActor] = React.useState<string>("");
  const [searchText, setSearchText] = React.useState<string>("");
  const [loading, setLoading] = React.useState(false);
  const [clearing, setClearing] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const projectNames = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects],
  );

  const actorCounts = React.useMemo(() => {
    let user = 0;
    let agent = 0;
    let system = 0;
    for (const item of activities) {
      if (item.actorType === "user") user += 1;
      else if (item.actorType === "agent") agent += 1;
      else if (item.actorType === "system") system += 1;
    }
    return { total: activities.length, user, agent, system };
  }, [activities]);

  const hasActiveFilters = Boolean(
    selectedProjectId || selectedActor || searchText.trim(),
  );

  const visibleActivities = React.useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return activities.filter((item) => {
      if (selectedActor && item.actorType !== selectedActor) return false;
      if (!q) return true;
      return (
        item.action.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.entityType.toLowerCase().includes(q) ||
        item.actorType.toLowerCase().includes(q)
      );
    });
  }, [activities, selectedActor, searchText]);

  const exportQuery = selectedProjectId
    ? `&projectId=${encodeURIComponent(selectedProjectId)}`
    : "";

  async function refresh(projectId = selectedProjectId) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = projectId
        ? `?projectId=${encodeURIComponent(projectId)}&limit=100`
        : "?limit=100";
      const res = await fetch(`/api/activity${qs}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { activities: ActivityLog[] };
        setActivities(data.activities);
      } else {
        setErrorMsg(`Failed to refresh activity log (HTTP ${res.status}).`);
      }
    } catch {
      setErrorMsg("Network error while refreshing activity log.");
    } finally {
      setLoading(false);
    }
  }

  async function handleClearActivity() {
    const scopeLabel = selectedProjectId
      ? `proyek "${projectNames.get(selectedProjectId) ?? selectedProjectId}"`
      : "semua proyek";
    const confirmed = window.confirm(
      `Hapus seluruh Activity Log untuk ${scopeLabel}? Tindakan ini tidak bisa dibatalkan.`,
    );
    if (!confirmed) return;

    setClearing(true);
    setErrorMsg(null);
    try {
      const qs = selectedProjectId
        ? `?projectId=${encodeURIComponent(selectedProjectId)}`
        : "";
      const res = await fetch(`/api/activity${qs}`, { method: "DELETE" });
      if (!res.ok) {
        setErrorMsg(`Failed to clear activity log (HTTP ${res.status}).`);
        return;
      }
      setActivities([]);
    } catch {
      setErrorMsg("Network error while clearing activity log.");
    } finally {
      setClearing(false);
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
            Chronological audit trail of local workspace, project, repository,
            and setting events.
          </p>
          {errorMsg ? (
            <p
              role="alert"
              className="mt-2 rounded-[var(--radius-md)] border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 py-1.5 text-[length:var(--text-xs)] text-[var(--status-danger)]"
            >
              {errorMsg}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--text-subtext)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter action or summary..."
              aria-label="Filter activity events"
              className="h-9 w-52 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] pl-8 pr-3 text-[length:var(--text-sm)] text-[var(--text-primary)] placeholder:text-[var(--text-subtext)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            />
          </div>

          <select
            aria-label="Filter by actor"
            value={selectedActor}
            onChange={(e) => setSelectedActor(e.target.value)}
            className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] text-[var(--text-primary)]"
          >
            <option value="">All Actors</option>
            <option value="user">user</option>
            <option value="agent">agent</option>
            <option value="system">system</option>
          </select>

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

          <a
            href={`/api/activity/export?format=csv${exportQuery}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-1)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV
          </a>

          <a
            href={`/api/activity/export?format=json${exportQuery}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-1)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            JSON
          </a>

          <Button
            variant="secondary"
            size="md"
            isLoading={loading}
            onClick={() => refresh()}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>

          <Button
            variant="ghost"
            size="md"
            isLoading={clearing}
            disabled={activities.length === 0}
            onClick={() => void handleClearActivity()}
            title="Hapus semua riwayat Activity Log yang sedang ditampilkan"
            className="text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Log
          </Button>
        </div>
      </div>

      {/* 4-Card Audit Telemetry KPI Strip (click to filter by actor) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            {
              id: "",
              label: "Total Events",
              value: actorCounts.total,
              tone: "text-[var(--text-primary)]",
            },
            {
              id: "user",
              label: "User Actions",
              value: actorCounts.user,
              tone: "text-[var(--accent-primary)]",
            },
            {
              id: "agent",
              label: "Agent Actions",
              value: actorCounts.agent,
              tone: "text-[var(--accent-secondary)]",
            },
            {
              id: "system",
              label: "System Events",
              value: actorCounts.system,
              tone: "text-[var(--text-subtext)]",
            },
          ] as const
        ).map((kpi) => {
          const active = selectedActor === kpi.id;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => setSelectedActor(kpi.id)}
              className={`rounded-[var(--radius-lg)] border p-4 text-left transition-colors ${
                active
                  ? "border-[var(--accent-primary)] bg-[var(--surface-0)]"
                  : "border-[var(--surface-1)] bg-[var(--bg-mantle)] hover:border-[var(--surface-2)]"
              }`}
            >
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                {kpi.label}
              </p>
              <p
                className={`mt-1.5 text-2xl font-semibold tabular-nums ${kpi.tone}`}
              >
                {kpi.value}
              </p>
            </button>
          );
        })}
      </div>

      {hasActiveFilters ? (
        <div className="flex items-center justify-between gap-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
          <span>
            Showing {visibleActivities.length} of {activities.length} loaded
            events
          </span>
          <button
            type="button"
            onClick={() => {
              setSearchText("");
              setSelectedActor("");
              if (selectedProjectId) {
                setSelectedProjectId("");
                void refresh("");
              }
            }}
            className="font-medium text-[var(--accent-primary)] hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : null}

      {visibleActivities.length === 0 ? (
        <EmptyState
          title="No matching activity recorded"
          description="Events appear here automatically whenever you create or update projects, repositories, tasks, or settings."
          icon={<Activity className="h-5 w-5" aria-hidden="true" />}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              Timeline ({visibleActivities.length}
              {visibleActivities.length !== activities.length
                ? ` of ${activities.length}`
                : ""}
              )
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-[var(--surface-0)]">
              {visibleActivities.map((item) => (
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

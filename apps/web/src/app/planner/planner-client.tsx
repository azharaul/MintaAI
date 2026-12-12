"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare, Settings, Sparkles } from "lucide-react";
import type {
  AiProviderPublic,
  ChatThread,
  PlannerArtifactType,
} from "@mintaai/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-views";
import type { SpecChecklistSummary } from "@/components/planner/document-checklist";
import { FreeChatWorkspace } from "@/components/planner/free-chat-workspace";
import {
  PlannerChatWorkspace,
  type PlannerProjectOption,
} from "@/components/planner/planner-chat-workspace";
import {
  setLastPlannerProjectId,
  useLastPlannerProjectId,
} from "@/components/planner/planner-session-store";

export function PlannerClient({
  projects,
  providers,
  initialThreads,
  initialSpecsByProject = {},
  initialProjectId,
  initialTab = "planner",
  isWelcomeFlow = false,
}: {
  projects: PlannerProjectOption[];
  providers: AiProviderPublic[];
  initialThreads: ChatThread[];
  initialSpecsByProject?: Record<string, SpecChecklistSummary[]>;
  initialProjectId?: string;
  initialArtifact?: PlannerArtifactType;
  initialTab?: "planner" | "chat";
  isWelcomeFlow?: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<"planner" | "chat">(
    initialTab,
  );
  const [projectList, setProjectList] =
    React.useState<PlannerProjectOption[]>(projects);
  const [manualProjectId, setManualProjectId] = React.useState<string | null>(
    initialProjectId ?? null,
  );
  const lastStoredProjectId = useLastPlannerProjectId();
  const projectId =
    manualProjectId ??
    (lastStoredProjectId &&
    projectList.some((p) => p.id === lastStoredProjectId)
      ? lastStoredProjectId
      : (projectList[0]?.id ?? ""));

  function handleSelectProject(nextId: string) {
    setManualProjectId(nextId);
    setLastPlannerProjectId(nextId);
  }

  const [providerId, setProviderId] = React.useState(
    providers.find((p) => p.isDefault)?.id ?? providers[0]?.id ?? "",
  );
  const [specsByProject, setSpecsByProject] = React.useState<
    Record<string, SpecChecklistSummary[]>
  >(initialSpecsByProject);
  const [threads, setThreads] = React.useState<ChatThread[]>(initialThreads);

  const projectNameById = React.useMemo(
    () => new Map(projectList.map((p) => [p.id, p.name])),
    [projectList],
  );
  const selectedProjectName =
    projectNameById.get(projectId) ?? projectList[0]?.name ?? null;

  const currentProjectSpecs = React.useMemo(
    () => specsByProject[projectId] ?? [],
    [specsByProject, projectId],
  );

  const activeThreadCount = React.useMemo(
    () => threads.filter((t) => !t.archivedAt).length,
    [threads],
  );

  function handleSpecsUpdated(
    targetProjectId: string,
    newSpecs: SpecChecklistSummary[],
  ) {
    setSpecsByProject((prev) => {
      const existing = prev[targetProjectId] ?? [];
      const merged = [...existing];
      for (const spec of newSpecs) {
        const idx = merged.findIndex((s) => s.id === spec.id);
        if (idx >= 0) {
          merged[idx] = spec;
        } else {
          merged.push(spec);
        }
      }
      return { ...prev, [targetProjectId]: merged };
    });
  }

  function handleVaultUpdated(
    targetProjectId: string,
    vault: { vaultName: string; vaultRootPath: string },
  ) {
    setProjectList((prev) =>
      prev.map((p) =>
        p.id === targetProjectId
          ? {
              ...p,
              vaultName: vault.vaultName,
              vaultRootPath: vault.vaultRootPath,
            }
          : p,
      ),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Compact top mode switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[length:var(--text-lg)] font-semibold tracking-tight text-[var(--text-primary)]">
            {activeTab === "planner" ? "AI Planner" : "Diskusi Bebas"}
          </h1>
          <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
            {activeTab === "planner"
              ? "Ceritakan ide aplikasimu seperti chat biasa — AI bantu tanya-jawab lalu susun PRD, Requirements, Architecture, UI/UX, Tech Spec, dan Roadmap."
              : "Chat bebas tersimpan per thread untuk brainstorm, riset, atau review ide — tidak mengubah dokumen spesifikasi proyek."}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Planner mode"
          className="inline-flex items-center rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "planner"}
            onClick={() => setActiveTab("planner")}
            title="Mode utama: tanya-jawab terstruktur untuk menyusun 6 dokumen spesifikasi & setup workspace"
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-[length:var(--text-xs)] font-medium transition-colors ${
              activeTab === "planner"
                ? "bg-[var(--accent-primary)] text-[var(--bg-crust)] shadow-xs"
                : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI Planner
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chat"}
            onClick={() => setActiveTab("chat")}
            title="Mode opsional: diskusi bebas / brainstorm / review tersimpan per thread"
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-[length:var(--text-xs)] font-medium transition-colors ${
              activeTab === "chat"
                ? "bg-[var(--bg-base)] text-[var(--text-primary)] shadow-xs ring-1 ring-[var(--surface-1)]"
                : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Diskusi Bebas</span>
            {activeThreadCount > 0 ? (
              <span className="rounded-full bg-[var(--surface-0)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--text-subtext)]">
                {activeThreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {providers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <p className="text-[length:var(--text-sm)] font-medium text-[var(--text-primary)]">
                Belum ada AI provider yang terpasang
              </p>
              <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                Tambahkan provider OpenAI-compatible (Ollama, OpenRouter,
                OpenAI, atau BakpaoToba) di Settings terlebih dahulu.
              </p>
            </div>
            <Link href="/settings">
              <Button variant="primary" size="sm">
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                Configure Providers
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {activeTab === "planner" ? (
        projectList.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title="Buat proyek pertamamu dulu"
            description="Buat proyek baru beserta ide singkatnya — kamu akan langsung kembali ke sini untuk mulai merencanakan bersama AI Planner."
            actionLabel="Buat Proyek Baru"
            onAction={() => router.push("/projects?new=1")}
          />
        ) : (
          <PlannerChatWorkspace
            projects={projectList}
            providers={providers}
            projectId={projectId}
            providerId={providerId}
            currentProjectSpecs={currentProjectSpecs}
            isWelcomeFlow={isWelcomeFlow}
            onSelectProject={handleSelectProject}
            onSelectProvider={setProviderId}
            onSpecsUpdated={handleSpecsUpdated}
            onVaultUpdated={handleVaultUpdated}
          />
        )
      ) : (
        <FreeChatWorkspace
          threads={threads}
          onThreadsChange={setThreads}
          projectId={projectId}
          selectedProjectName={selectedProjectName}
          projectNameById={projectNameById}
          providers={providers}
          providerId={providerId}
          onBackToPlanner={() => setActiveTab("planner")}
        />
      )}
    </div>
  );
}

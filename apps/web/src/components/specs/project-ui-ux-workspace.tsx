"use client";

import * as React from "react";
import { FileText, Sparkles } from "lucide-react";
import type { AiProviderPublic, SpecificationDocument } from "@mintaai/shared";
import {
  PlannerChatWorkspace,
  type PlannerProjectOption,
} from "@/components/planner/planner-chat-workspace";
import type { SpecChecklistSummary } from "@/components/planner/document-checklist";
import { ProjectSpecsClient } from "./project-specs-client";

export function ProjectUiUxWorkspace({
  project,
  providers,
  initialUiUxSpecs,
  initialAllSpecs,
}: {
  project: PlannerProjectOption;
  providers: AiProviderPublic[];
  initialUiUxSpecs: SpecificationDocument[];
  initialAllSpecs: SpecChecklistSummary[];
}) {
  const [activeTab, setActiveTab] = React.useState<"chat" | "specs">(
    initialUiUxSpecs.length === 0 ? "chat" : "chat",
  );
  const [providerId, setProviderId] = React.useState(
    providers.find((p) => p.isDefault)?.id ?? providers[0]?.id ?? "",
  );
  const [projectState, setProjectState] =
    React.useState<PlannerProjectOption>(project);
  const [uiUxSpecs, setUiUxSpecs] =
    React.useState<SpecificationDocument[]>(initialUiUxSpecs);
  const [allSpecs, setAllSpecs] =
    React.useState<SpecChecklistSummary[]>(initialAllSpecs);

  async function refreshUiUxSpecs() {
    try {
      const res = await fetch(
        `/api/projects/${project.id}/specifications?docType=ui_ux`,
        { cache: "no-store" },
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        specifications?: SpecificationDocument[];
      };
      if (Array.isArray(data.specifications)) {
        setUiUxSpecs(data.specifications);
      }
    } catch {
      // ignore transient reload error
    }
  }

  function handleSpecsUpdated(
    _targetProjectId: string,
    newSpecs: SpecChecklistSummary[],
  ) {
    setAllSpecs((prev) => {
      const merged = [...prev];
      for (const spec of newSpecs) {
        const idx = merged.findIndex((s) => s.id === spec.id);
        if (idx >= 0) merged[idx] = spec;
        else merged.push(spec);
      }
      return merged;
    });
    void refreshUiUxSpecs();
  }

  function handleVaultUpdated(
    _targetProjectId: string,
    vault: { vaultName: string; vaultRootPath: string },
  ) {
    setProjectState((prev) => ({
      ...prev,
      vaultName: vault.vaultName,
      vaultRootPath: vault.vaultRootPath,
    }));
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[length:var(--text-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
            UI/UX Specifications — {project.name}
          </h1>
          <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
            Diskusikan tema, layout layar, user flow, dan aksesibilitas lewat
            chatbot AI, lalu simpan langsung ke Obsidian Vault.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-[length:var(--text-xs)] font-medium transition-colors ${
              activeTab === "chat"
                ? "bg-[var(--bg-base)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI UI/UX Chatbot
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("specs")}
            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-[length:var(--text-xs)] font-medium transition-colors ${
              activeTab === "specs"
                ? "bg-[var(--bg-base)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Saved UI/UX Specs ({uiUxSpecs.length})
          </button>
        </div>
      </div>

      {activeTab === "chat" ? (
        <PlannerChatWorkspace
          projects={[projectState]}
          providers={providers}
          projectId={projectState.id}
          providerId={providerId}
          currentProjectSpecs={allSpecs}
          isWelcomeFlow={false}
          mode="ui_ux"
          onSelectProject={() => {}}
          onSelectProvider={setProviderId}
          onSpecsUpdated={handleSpecsUpdated}
          onVaultUpdated={handleVaultUpdated}
        />
      ) : (
        <ProjectSpecsClient
          key={uiUxSpecs.map((s) => `${s.id}:${s.version}:${s.status}`).join(",")}
          projectId={project.id}
          projectName={project.name}
          hasWorkspacePath={project.hasWorkspacePath}
          sectionTitle="UI/UX Specifications"
          defaultDocType="ui_ux"
          initialSpecs={uiUxSpecs}
        />
      )}
    </div>
  );
}

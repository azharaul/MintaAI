"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  FileCode2,
  MessageSquare,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Undo2,
} from "lucide-react";
import type {
  BootstrapWorkspaceResult,
  PlannerArtifactType,
  RevisePlanBundleResult,
} from "@mintaai/shared";
import { Badge } from "@/components/ui/badge";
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
import {
  PLANNER_DOC_STEPS,
  type SpecChecklistSummary,
} from "./document-checklist";

export interface StagedDraftItem {
  artifactType: PlannerArtifactType;
  title: string;
  contentMd: string;
  modelUsed: string;
  included: boolean;
  status: "review" | "edited" | "ai_revised" | "saved";
  savedVaultPath?: string | null;
}

export interface ApproveBundleClientResult {
  specifications: SpecChecklistSummary[];
  vaultMapping: { vaultName: string; vaultRootPath: string } | null;
  vaultCreated: boolean;
  vaultNotesCount: number;
  memorySaved: boolean;
  vaultSkippedReason?: string;
  bootstrap?: BootstrapWorkspaceResult | null;
  bootstrapWarning?: string | null;
  agentsMdExportedPath?: string | null;
  agentsMdWarning?: string | null;
}

interface RevisionChatEntry {
  role: "user" | "assistant";
  content: string;
  updatedFiles?: PlannerArtifactType[];
}

function SafeMarkdownPreview({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith("```")) {
      if (inCode) {
        blocks.push(
          <pre
            key={`code-${idx}`}
            className="my-2 overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--surface-0)] p-3 font-mono text-[11px] text-[var(--text-primary)]"
          >
            {codeLines.join("\n")}
          </pre>,
        );
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }

    if (inCode) {
      codeLines.push(line);
      return;
    }

    if (line.startsWith("### ")) {
      blocks.push(
        <h3
          key={idx}
          className="mt-3 text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]"
        >
          {line.slice(4)}
        </h3>,
      );
    } else if (line.startsWith("## ")) {
      blocks.push(
        <h2
          key={idx}
          className="mt-4 border-b border-[var(--surface-1)] pb-1 text-[length:var(--text-base)] font-semibold text-[var(--text-primary)]"
        >
          {line.slice(3)}
        </h2>,
      );
    } else if (line.startsWith("# ")) {
      blocks.push(
        <h1
          key={idx}
          className="mb-2 text-[length:var(--text-lg)] font-semibold text-[var(--text-primary)]"
        >
          {line.slice(2)}
        </h1>,
      );
    } else if (/^\s*[-*]\s+/.test(line)) {
      blocks.push(
        <div
          key={idx}
          className="ml-3 flex items-start gap-2 text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)]"
        >
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
          <span>{line.replace(/^\s*[-*]\s+/, "")}</span>
        </div>,
      );
    } else if (line.trim() === "") {
      blocks.push(<div key={idx} className="h-2" />);
    } else {
      blocks.push(
        <p
          key={idx}
          className="text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)]"
        >
          {line}
        </p>,
      );
    }
  });

  return <div className="space-y-0.5">{blocks}</div>;
}

export function BundleReviewStudio({
  projectId,
  projectName,
  projectSlug,
  localWorkspacePath,
  vaultName,
  vaultRootPath,
  providerId,
  drafts,
  settledDecisions,
  onUpdateDrafts,
  onRegenerateOne,
  onCancelRegenerate,
  regeneratingType,
  onApprovedAll,
}: {
  projectId: string;
  projectName: string;
  projectSlug: string;
  localWorkspacePath: string | null;
  vaultName: string | null;
  vaultRootPath: string | null;
  providerId: string;
  drafts: StagedDraftItem[];
  settledDecisions: string[];
  onUpdateDrafts: React.Dispatch<React.SetStateAction<StagedDraftItem[]>>;
  onRegenerateOne: (artifactType: PlannerArtifactType) => Promise<void>;
  onCancelRegenerate?: () => void;
  regeneratingType: PlannerArtifactType | null;
  onApprovedAll: (result: ApproveBundleClientResult) => void;
}) {
  const [activeType, setActiveType] = React.useState<PlannerArtifactType>(
    drafts[0]?.artifactType ?? "prd",
  );
  const [viewMode, setViewMode] = React.useState<"edit" | "preview">("edit");
  const [copiedActive, setCopiedActive] = React.useState(false);

  // Conversational AI revision state (7C)
  const [revisionInput, setRevisionInput] = React.useState("");
  const [revising, setRevising] = React.useState(false);
  const [revisionError, setRevisionError] = React.useState<string | null>(null);
  const [revisionNotice, setRevisionNotice] = React.useState<string | null>(
    null,
  );
  const [chatLog, setChatLog] = React.useState<RevisionChatEntry[]>([]);
  const [undoSnapshot, setUndoSnapshot] = React.useState<
    StagedDraftItem[] | null
  >(null);
  const revisionAbortRef = React.useRef<AbortController | null>(null);
  const bootstrapAbortRef = React.useRef<AbortController | null>(null);
  const revisionInputRef = React.useRef<HTMLInputElement | null>(null);

  // Vault & save automation options (2A + 3A)
  const [liveVault, setLiveVault] = React.useState<{
    projectId: string;
    vaultName: string | null;
    vaultRootPath: string | null;
  } | null>(null);
  const resolvedVaultName =
    liveVault && liveVault.projectId === projectId
      ? liveVault.vaultName
      : vaultName;
  const resolvedVaultRootPath =
    liveVault && liveVault.projectId === projectId
      ? liveVault.vaultRootPath
      : vaultRootPath;

  const [exportToVault, setExportToVault] = React.useState(true);
  const [customVaultPath, setCustomVaultPath] = React.useState(
    vaultRootPath ?? (localWorkspacePath ? `${localWorkspacePath}/vault` : ""),
  );
  const [exportToWorkspace, setExportToWorkspace] = React.useState(
    Boolean(localWorkspacePath),
  );
  const [saveMemory, setSaveMemory] = React.useState(true);
  const [autoBootstrapWorkspace, setAutoBootstrapWorkspace] =
    React.useState(true);
  const [autoExportAgentsMd, setAutoExportAgentsMd] = React.useState(
    Boolean(localWorkspacePath),
  );
  const [showAdvancedOptions, setShowAdvancedOptions] = React.useState(false);
  const [approvingAll, setApprovingAll] = React.useState(false);
  const [approvingPhase, setApprovingPhase] = React.useState<
    "saving" | "bootstrapping" | "exporting_agents"
  >("saving");
  const [saveResult, setSaveResult] =
    React.useState<ApproveBundleClientResult | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function syncVaultMapping() {
      try {
        const res = await fetch(`/api/projects/${projectId}/vault`, {
          cache: "no-store",
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          mapping?: { vaultName: string; vaultRootPath: string } | null;
        };
        if (cancelled) return;
        const nextName = data.mapping?.vaultName ?? null;
        const nextRoot = data.mapping?.vaultRootPath ?? null;
        setLiveVault({
          projectId,
          vaultName: nextName,
          vaultRootPath: nextRoot,
        });
        if (nextRoot) {
          setCustomVaultPath(nextRoot);
        }
      } catch {
        // Keep prop fallback if offline/transient error
      }
    }

    void syncVaultMapping();

    function handleFocus() {
      void syncVaultMapping();
    }
    function handleVaultUpdatedEvent(evt: Event) {
      const detail = (
        evt as CustomEvent<{
          projectId?: string;
          vaultName?: string;
          vaultRootPath?: string;
        }>
      ).detail;
      if (detail?.projectId === projectId) {
        setLiveVault({
          projectId,
          vaultName: detail.vaultName ?? null,
          vaultRootPath: detail.vaultRootPath ?? null,
        });
        if (detail.vaultRootPath) {
          setCustomVaultPath(detail.vaultRootPath);
        }
      }
    }

    window.addEventListener("focus", handleFocus);
    window.addEventListener("mintaai:vault-updated", handleVaultUpdatedEvent);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(
        "mintaai:vault-updated",
        handleVaultUpdatedEvent,
      );
    };
  }, [projectId]);

  const activeDraft =
    drafts.find((d) => d.artifactType === activeType) ?? drafts[0] ?? null;

  const includedDrafts = drafts.filter((d) => d.included);
  const includedCount = includedDrafts.length;
  const dirtyIncludedDrafts = includedDrafts.filter(
    (d) => d.status !== "saved",
  );
  const dirtyIncludedCount = dirtyIncludedDrafts.length;
  const vaultPathChanged = Boolean(
    exportToVault &&
    resolvedVaultRootPath &&
    includedDrafts.some(
      (d) =>
        d.status === "saved" &&
        d.savedVaultPath &&
        d.savedVaultPath !== resolvedVaultRootPath,
    ),
  );
  const allIncludedSaved =
    includedCount > 0 && dirtyIncludedCount === 0 && !vaultPathChanged;

  function getStepLabel(type: PlannerArtifactType): string {
    const step = PLANNER_DOC_STEPS.find((s) => s.type === type);
    return step ? `${step.stepNumber}. ${step.label}` : type;
  }

  async function handleCopyActive() {
    if (!activeDraft) return;
    try {
      await navigator.clipboard.writeText(activeDraft.contentMd);
      setCopiedActive(true);
      setTimeout(() => setCopiedActive(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  function handleDownloadActive() {
    if (!activeDraft) return;
    const blob = new Blob([activeDraft.contentMd], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectSlug}-${activeDraft.artifactType}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleCancelRevisionChat() {
    revisionAbortRef.current?.abort();
  }

  function handleCancelBootstrap() {
    bootstrapAbortRef.current?.abort();
  }

  async function handleSendRevisionChat(e: React.FormEvent) {
    e.preventDefault();
    const instruction = revisionInput.trim();
    if (instruction.length < 3 || drafts.length === 0) return;

    revisionAbortRef.current?.abort();
    const controller = new AbortController();
    revisionAbortRef.current = controller;

    setRevising(true);
    setRevisionError(null);
    setRevisionNotice(null);
    const snapshot = drafts.map((d) => ({ ...d }));

    try {
      const res = await fetch("/api/planner/revise-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          projectId,
          instruction,
          drafts: drafts.map((d) => ({
            artifactType: d.artifactType,
            title: d.title,
            contentMd: d.contentMd,
          })),
          conversationHistory: chatLog.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (
        controller.signal.aborted ||
        res.status === 499 ||
        data.code === "REQUEST_ABORTED"
      ) {
        setRevisionNotice(
          "Cancelled — edit your instruction below and click Apply again.",
        );
        requestAnimationFrame(() => revisionInputRef.current?.focus());
        return;
      }
      if (!res.ok) {
        setRevisionError(data.message ?? "AI revision failed");
        return;
      }

      const result = data.result as RevisePlanBundleResult;
      if (result.updates.length > 0) {
        setUndoSnapshot(snapshot);
        const updateMap = new Map(
          result.updates.map((u) => [u.artifactType, u]),
        );
        onUpdateDrafts((prev) =>
          prev.map((item) => {
            const upd = updateMap.get(item.artifactType);
            if (!upd) return item;
            return {
              ...item,
              title: upd.title,
              contentMd: upd.contentMd,
              modelUsed: result.modelUsed,
              status: "ai_revised",
            };
          }),
        );
        setActiveType(result.updates[0]!.artifactType);
      }

      setChatLog((prev) => [
        ...prev,
        { role: "user", content: instruction },
        {
          role: "assistant",
          content: result.assistantReply,
          updatedFiles: result.updates.map((u) => u.artifactType),
        },
      ]);
      setRevisionInput("");
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        setRevisionNotice(
          "Cancelled — edit your instruction below and click Apply again.",
        );
        requestAnimationFrame(() => revisionInputRef.current?.focus());
        return;
      }
      setRevisionError(
        err instanceof Error ? err.message : "Failed to revise drafts",
      );
    } finally {
      if (revisionAbortRef.current === controller) {
        revisionAbortRef.current = null;
      }
      setRevising(false);
    }
  }

  function handleUndoAiRevision() {
    if (!undoSnapshot) return;
    onUpdateDrafts(undoSnapshot);
    setUndoSnapshot(null);
    setChatLog((prev) => [
      ...prev,
      {
        role: "assistant",
        content: "Reverted the last AI revision back to your previous drafts.",
      },
    ]);
  }

  async function handleApproveAll() {
    const selectedItems =
      vaultPathChanged || dirtyIncludedCount === 0
        ? drafts.filter((d) => d.included)
        : drafts.filter((d) => d.included && d.status !== "saved");
    if (selectedItems.length === 0 || allIncludedSaved) {
      return;
    }

    setApprovingAll(true);
    setApprovingPhase("saving");
    setSaveError(null);
    try {
      const res = await fetch("/api/planner/approve-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          items: selectedItems.map((item) => ({
            docType: item.artifactType,
            title: item.title.trim(),
            contentMd: item.contentMd,
          })),
          approveImmediately: true,
          exportToWorkspace: Boolean(localWorkspacePath) && exportToWorkspace,
          exportToVault,
          autoCreateVault: exportToVault && !resolvedVaultRootPath,
          vaultName: resolvedVaultName ?? `${projectName} Vault`,
          vaultRootPath:
            exportToVault && !resolvedVaultRootPath && customVaultPath.trim()
              ? customVaultPath.trim()
              : undefined,
          settledDecisions:
            saveMemory && settledDecisions.length > 0
              ? settledDecisions
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.message ?? "Failed to approve and save bundle");
        return;
      }

      const savedVaultRoot =
        data.vaultMapping?.vaultRootPath ?? resolvedVaultRootPath ?? null;

      let bootstrapResult: BootstrapWorkspaceResult | null = null;
      let bootstrapWarning: string | null = null;
      if (autoBootstrapWorkspace) {
        setApprovingPhase("bootstrapping");
        bootstrapAbortRef.current?.abort();
        const bootstrapController = new AbortController();
        bootstrapAbortRef.current = bootstrapController;
        try {
          const bRes = await fetch("/api/planner/bootstrap-workspace", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: bootstrapController.signal,
            body: JSON.stringify({
              projectId,
              targets: [
                "tasks",
                "adrs",
                "memory",
                "workflow",
                "evidence_checklist",
              ],
              providerId: providerId || undefined,
            }),
          });
          const bJson = (await bRes.json().catch(() => ({}))) as {
            result?: BootstrapWorkspaceResult;
            code?: string;
            message?: string;
          };
          if (
            bootstrapController.signal.aborted ||
            bRes.status === 499 ||
            bJson.code === "REQUEST_ABORTED"
          ) {
            bootstrapWarning =
              "Specs saved! Auto-generating Tasks, ADRs, Memory & Workflow was cancelled — you can run Generate with AI on each page anytime.";
          } else if (bRes.ok && bJson.result) {
            bootstrapResult = bJson.result;
          } else {
            bootstrapWarning =
              bJson.message ??
              "Specs saved, but auto-populating workspace sections could not complete. You can run Generate with AI on each page anytime.";
          }
        } catch (err) {
          if (
            bootstrapController.signal.aborted ||
            (err instanceof DOMException && err.name === "AbortError") ||
            (err instanceof Error && err.name === "AbortError")
          ) {
            bootstrapWarning =
              "Specs saved! Auto-generating Tasks, ADRs, Memory & Workflow was cancelled — you can run Generate with AI on each page anytime.";
          } else {
            bootstrapWarning =
              "Specs saved, but auto-populating workspace sections hit a network error. You can run Generate with AI on each page anytime.";
          }
        } finally {
          if (bootstrapAbortRef.current === bootstrapController) {
            bootstrapAbortRef.current = null;
          }
        }
      }

      let agentsMdExportedPath: string | null = null;
      let agentsMdWarning: string | null = null;
      if (Boolean(localWorkspacePath) && autoExportAgentsMd) {
        setApprovingPhase("exporting_agents");
        try {
          const aRes = await fetch(`/api/projects/${projectId}/agents-md`, {
            method: "POST",
          });
          const aJson = (await aRes.json().catch(() => ({}))) as {
            exported?: { exportedPath?: string };
            message?: string;
          };
          if (aRes.ok && aJson.exported?.exportedPath) {
            agentsMdExportedPath = aJson.exported.exportedPath;
          } else {
            agentsMdWarning =
              aJson.message ??
              "Specs saved, but AGENTS.md export did not complete. You can export it anytime from Agents or Project Overview.";
          }
        } catch {
          agentsMdWarning =
            "Specs saved, but AGENTS.md export hit a network error. You can export it anytime from Agents or Project Overview.";
        }
      }

      const clientResult: ApproveBundleClientResult = {
        specifications: (data.specifications ?? []) as SpecChecklistSummary[],
        vaultMapping: data.vaultMapping
          ? {
              vaultName: data.vaultMapping.vaultName,
              vaultRootPath: data.vaultMapping.vaultRootPath,
            }
          : null,
        vaultCreated: Boolean(data.vaultCreated),
        vaultNotesCount: Array.isArray(data.vaultNotes)
          ? data.vaultNotes.length
          : 0,
        memorySaved: Boolean(data.memorySaved),
        vaultSkippedReason: data.vaultSkippedReason,
        bootstrap: bootstrapResult,
        bootstrapWarning,
        agentsMdExportedPath,
        agentsMdWarning,
      };

      if (clientResult.vaultMapping) {
        setLiveVault({
          projectId,
          vaultName: clientResult.vaultMapping.vaultName,
          vaultRootPath: clientResult.vaultMapping.vaultRootPath,
        });
      }

      const savedTypes = new Set(selectedItems.map((i) => i.artifactType));
      onUpdateDrafts((prev) =>
        prev.map((item) =>
          savedTypes.has(item.artifactType)
            ? { ...item, status: "saved", savedVaultPath: savedVaultRoot }
            : item,
        ),
      );
      setSaveResult(clientResult);
      onApprovedAll(clientResult);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save bundle",
      );
    } finally {
      setApprovingAll(false);
    }
  }

  if (!activeDraft) return null;

  return (
    <Card className="border-[var(--accent-primary)]/40">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>
              Review &amp; Edit Generated Files ({drafts.length})
            </CardTitle>
            <CardDescription>
              Check every file below, edit manually or chat with AI to revise
              any file, then click Approve &amp; Save to populate your Obsidian
              Vault automatically.
            </CardDescription>
          </div>
          <Badge variant="info" className="font-mono">
            {includedCount}/{drafts.length} selected
          </Badge>
        </div>

        {/* File Tabs */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {drafts.map((item) => {
            const isActive = item.artifactType === activeDraft.artifactType;
            return (
              <button
                key={item.artifactType}
                type="button"
                onClick={() => setActiveType(item.artifactType)}
                className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-2.5 py-1.5 text-[length:var(--text-xs)] font-medium transition-colors ${
                  isActive
                    ? "border-[var(--accent-primary)] bg-[var(--surface-0)] text-[var(--text-primary)]"
                    : "border-[var(--surface-1)] bg-[var(--bg-base)] text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                } ${!item.included ? "opacity-55 line-through" : ""}`}
              >
                <span>{getStepLabel(item.artifactType)}</span>
                {item.status === "saved" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success)]" />
                ) : item.status === "ai_revised" ? (
                  <span className="rounded bg-[var(--accent-primary)]/15 px-1 py-0.5 text-[10px] text-[var(--accent-primary)]">
                    AI Edited
                  </span>
                ) : item.status === "edited" ? (
                  <span className="rounded bg-[var(--status-warning)]/15 px-1 py-0.5 text-[10px] text-[var(--status-warning)]">
                    Edited
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left 7 cols: Active File Editor / Preview */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={activeDraft.included}
                  onChange={(e) =>
                    onUpdateDrafts((prev) =>
                      prev.map((d) =>
                        d.artifactType === activeDraft.artifactType
                          ? { ...d, included: e.target.checked }
                          : d,
                      ),
                    )
                  }
                />
                Include {getStepLabel(activeDraft.artifactType)} when saving
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant={viewMode === "edit" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("edit")}
                >
                  <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant={viewMode === "preview" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("preview")}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  isLoading={regeneratingType === activeDraft.artifactType}
                  onClick={() => void onRegenerateOne(activeDraft.artifactType)}
                  title="Regenerate this document from scratch using your Grill-Me answers"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Regenerate
                </Button>
                {regeneratingType === activeDraft.artifactType &&
                onCancelRegenerate ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onCancelRegenerate}
                    title="Cancel regenerating this file"
                    className="text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                  >
                    <Square
                      className="h-3 w-3 fill-current"
                      aria-hidden="true"
                    />
                    Cancel
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyActive}
                  title="Copy Markdown"
                >
                  {copiedActive ? (
                    <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDownloadActive}
                  title="Download .md file"
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <Input
              value={activeDraft.title}
              onChange={(e) =>
                onUpdateDrafts((prev) =>
                  prev.map((d) =>
                    d.artifactType === activeDraft.artifactType
                      ? { ...d, title: e.target.value, status: "edited" }
                      : d,
                  ),
                )
              }
              placeholder="Document Title"
              aria-label="Document Title"
            />

            {viewMode === "edit" ? (
              <textarea
                rows={16}
                value={activeDraft.contentMd}
                onChange={(e) =>
                  onUpdateDrafts((prev) =>
                    prev.map((d) =>
                      d.artifactType === activeDraft.artifactType
                        ? { ...d, contentMd: e.target.value, status: "edited" }
                        : d,
                    ),
                  )
                }
                className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-3 font-mono text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)]"
              />
            ) : (
              <div className="max-h-[420px] overflow-y-auto rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-4">
                <SafeMarkdownPreview content={activeDraft.contentMd} />
              </div>
            )}
          </div>

          {/* Right 5 cols: Conversational AI Revision Chat (7C) */}
          <div className="flex flex-col rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-3.5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--surface-1)] pb-2.5">
              <div className="flex items-center gap-1.5">
                <MessageSquare
                  className="h-4 w-4 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span className="text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                  Chat to Edit Any File with AI
                </span>
              </div>
              {undoSnapshot ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleUndoAiRevision}
                  title="Revert the last AI edit across all files"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Undo AI Edit
                </Button>
              ) : null}
            </div>

            <div className="mt-3 flex max-h-[310px] min-h-[180px] flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
              {chatLog.length === 0 ? (
                <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--surface-1)] bg-[var(--bg-mantle)] p-3 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  <p className="font-medium text-[var(--text-primary)]">
                    Need to change something across your docs?
                  </p>
                  <p className="mt-1">
                    Just tell the AI in plain language, for example:
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px]">
                    <li>
                      &ldquo;Ubah requirements.md: tidak jadi pakai Python,
                      ganti Rust saja&rdquo;
                    </li>
                    <li>
                      &ldquo;Persingkat roadmap jadi 3 fase MVP saja&rdquo;
                    </li>
                    <li>
                      &ldquo;Tambahkan fitur export PDF di PRD dan Tech
                      Spec&rdquo;
                    </li>
                  </ul>
                </div>
              ) : (
                chatLog.map((entry, idx) => (
                  <div
                    key={idx}
                    className={`rounded-[var(--radius-md)] border px-3 py-2 text-[length:var(--text-xs)] ${
                      entry.role === "user"
                        ? "border-[var(--accent-primary)]/40 bg-[var(--surface-0)] text-[var(--text-primary)]"
                        : "border-[var(--surface-1)] bg-[var(--bg-mantle)] text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="mb-1 text-[10px] font-semibold text-[var(--text-subtext)]">
                      {entry.role === "user" ? "You" : "AI Revision Assistant"}
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">
                      {entry.content}
                    </p>
                    {entry.updatedFiles && entry.updatedFiles.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {entry.updatedFiles.map((fileType) => (
                          <button
                            key={fileType}
                            type="button"
                            onClick={() => setActiveType(fileType)}
                            className="rounded bg-[var(--accent-primary)]/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-primary)] hover:underline"
                          >
                            Updated: {getStepLabel(fileType)}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            {revisionError ? (
              <p
                role="alert"
                className="mt-2 text-[length:var(--text-xs)] text-[var(--status-danger)]"
              >
                {revisionError}
              </p>
            ) : null}

            {revisionNotice ? (
              <p
                role="status"
                className="mt-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]"
              >
                {revisionNotice}
              </p>
            ) : null}

            <form
              onSubmit={handleSendRevisionChat}
              className="mt-3 flex items-center gap-2 border-t border-[var(--surface-1)] pt-2.5"
            >
              <Input
                ref={revisionInputRef}
                value={revisionInput}
                onChange={(e) => {
                  if (revisionNotice) setRevisionNotice(null);
                  setRevisionInput(e.target.value);
                }}
                placeholder="Tell AI what to edit in any file..."
                disabled={revising}
              />
              {revising ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCancelRevisionChat}
                  title="Cancel AI revision and edit your instruction"
                  className="border-[var(--status-danger)]/45 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                >
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  Cancel
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={revisionInput.trim().length < 3}
                  title="Apply AI edit to the affected file(s)"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Apply
                </Button>
              )}
            </form>
          </div>
        </div>

        {/* Automated Workspace Setup & Approval Panel */}
        <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col gap-1">
              <div className="text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                1-Click Workspace Setup (Otomatis saat Approve)
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-subtext)]">
                {exportToVault ? (
                  <span className="rounded bg-[var(--surface-0)] px-1.5 py-0.5 font-medium text-[var(--text-primary)]">
                    Obsidian Vault
                  </span>
                ) : null}
                {localWorkspacePath && exportToWorkspace ? (
                  <span className="rounded bg-[var(--surface-0)] px-1.5 py-0.5 font-medium text-[var(--text-primary)]">
                    docs/mintaai/
                  </span>
                ) : null}
                {autoBootstrapWorkspace ? (
                  <span className="rounded bg-[var(--surface-0)] px-1.5 py-0.5 font-medium text-[var(--text-primary)]">
                    Tasks · ADRs · Memory · Workflow · Checklist
                  </span>
                ) : null}
                {localWorkspacePath && autoExportAgentsMd ? (
                  <span className="rounded bg-[var(--surface-0)] px-1.5 py-0.5 font-medium text-[var(--text-primary)]">
                    AGENTS.md (Zed)
                  </span>
                ) : null}
                {settledDecisions.length > 0 && saveMemory ? (
                  <span className="rounded bg-[var(--surface-0)] px-1.5 py-0.5 font-medium text-[var(--text-primary)]">
                    {settledDecisions.length} Grill-Me Decisions
                  </span>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedOptions((prev) => !prev)}
              aria-expanded={showAdvancedOptions || vaultPathChanged}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-subtext)] transition-colors hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Pengaturan lanjutan
              {showAdvancedOptions || vaultPathChanged ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {showAdvancedOptions || vaultPathChanged ? (
            <div className="grid grid-cols-1 gap-3 border-t border-[var(--surface-1)]/70 pt-3 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="flex items-start gap-2 text-[length:var(--text-xs)] text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={exportToVault}
                    onChange={(e) => setExportToVault(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="font-medium">
                      {resolvedVaultRootPath
                        ? `Save all files to Obsidian Vault (${resolvedVaultName ?? `${projectName} Vault`})`
                        : "Auto-create & populate Obsidian Vault"}
                    </span>
                    <span className="block text-[11px] text-[var(--text-subtext)]">
                      Writes <code>00-index.md</code> (with wikilinks) +{" "}
                      <code>specs/01-prd.md</code>… and indexes immediately in
                      FTS5.
                    </span>
                  </span>
                </label>

                {exportToVault && !resolvedVaultRootPath ? (
                  <div className="pl-5">
                    <span className="mb-1 block text-[11px] text-[var(--text-subtext)]">
                      Vault folder (leave default or click the folder icon to
                      pick an existing Obsidian Vault):
                    </span>
                    <FolderPickerInput
                      value={customVaultPath}
                      onChange={setCustomVaultPath}
                      title="Choose Obsidian Vault Folder"
                      placeholder={`Auto: ~/MintaAI-Vaults/${projectSlug}`}
                    />
                  </div>
                ) : exportToVault && resolvedVaultRootPath ? (
                  <div className="pl-5">
                    <p className="font-mono text-[11px] text-[var(--text-subtext)]">
                      Vault path: {resolvedVaultRootPath}
                    </p>
                    {vaultPathChanged ? (
                      <p className="mt-1 text-[11px] font-medium text-[var(--accent-primary)]">
                        Vault path changed in Knowledge — click below to sync
                        these files to the new folder.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                {localWorkspacePath ? (
                  <label className="flex items-start gap-2 text-[length:var(--text-xs)] text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      checked={exportToWorkspace}
                      onChange={(e) => setExportToWorkspace(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="font-medium">
                        Also export to project <code>docs/mintaai/</code>
                      </span>
                      <span className="block text-[11px] text-[var(--text-subtext)]">
                        Keeps Markdown specs right beside your source code.
                      </span>
                    </span>
                  </label>
                ) : null}

                {localWorkspacePath ? (
                  <label className="flex items-start gap-2 text-[length:var(--text-xs)] text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      checked={autoExportAgentsMd}
                      onChange={(e) => setAutoExportAgentsMd(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="font-medium">
                        Auto-export <code>AGENTS.md</code> for Zed &amp; coding
                        agents
                      </span>
                      <span className="block text-[11px] text-[var(--text-subtext)]">
                        Writes up-to-date specs, memory &amp; MCP rules directly
                        into your workspace root so Zed is ready immediately.
                      </span>
                    </span>
                  </label>
                ) : null}

                <label className="flex items-start gap-2 text-[length:var(--text-xs)] text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={autoBootstrapWorkspace}
                    onChange={(e) =>
                      setAutoBootstrapWorkspace(e.target.checked)
                    }
                    className="mt-0.5"
                  />
                  <span>
                    <span className="font-medium">
                      Auto-generate Tasks, Decisions (ADRs), Memory, Workflow
                      &amp; Verification Checklist
                    </span>
                    <span className="block text-[11px] text-[var(--text-subtext)]">
                      Turns your approved specs into actionable milestones, DAG
                      tasks, ADR records, verified rules, Phase 1 workflow, and
                      a draft checklist automatically.
                    </span>
                  </span>
                </label>

                {settledDecisions.length > 0 ? (
                  <label className="flex items-start gap-2 text-[length:var(--text-xs)] text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      checked={saveMemory}
                      onChange={(e) => setSaveMemory(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="font-medium">
                        Save {settledDecisions.length} Grill-Me decisions to
                        Project Memory
                      </span>
                      <span className="block text-[11px] text-[var(--text-subtext)]">
                        Marked as human-confirmed so Zed &amp; coding agents
                        follow them automatically.
                      </span>
                    </span>
                  </label>
                ) : null}
              </div>
            </div>
          ) : null}

          {saveError ? (
            <p
              role="alert"
              className="text-[length:var(--text-xs)] text-[var(--status-danger)]"
            >
              {saveError}
            </p>
          ) : null}

          {saveResult ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--status-success)] bg-[var(--bg-mantle)] p-3 text-[length:var(--text-xs)]">
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--status-success)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Approved {saveResult.specifications.length} specification
                  document(s)
                  {saveResult.vaultNotesCount > 0
                    ? ` & wrote ${saveResult.vaultNotesCount} note(s) to Obsidian Vault`
                    : ""}
                  {saveResult.memorySaved ? " + saved Project Memory" : ""}
                </span>
                {saveResult.vaultMapping ? (
                  <span className="font-mono text-[11px] text-[var(--text-subtext)]">
                    {saveResult.vaultCreated
                      ? "Auto-created vault: "
                      : "Vault: "}
                    {saveResult.vaultMapping.vaultRootPath}
                  </span>
                ) : null}
                {saveResult.bootstrap ? (
                  <span className="text-[11px] text-[var(--text-primary)]">
                    Auto-populated: {saveResult.bootstrap.milestonesCreated}{" "}
                    milestone(s), {saveResult.bootstrap.tasksCreated} task(s),{" "}
                    {saveResult.bootstrap.adrsCreated} ADR(s),{" "}
                    {saveResult.bootstrap.memoriesCreated} memory item(s),{" "}
                    {saveResult.bootstrap.workflowsCreated} workflow,{" "}
                    {saveResult.bootstrap.checklistItemsCreated} checklist
                    item(s).
                  </span>
                ) : null}
                {saveResult.bootstrapWarning ? (
                  <span className="text-[11px] text-[var(--status-warning)]">
                    {saveResult.bootstrapWarning}
                  </span>
                ) : null}
                {saveResult.agentsMdExportedPath ? (
                  <span className="font-mono text-[11px] text-[var(--status-success)]">
                    AGENTS.md ready for Zed: {saveResult.agentsMdExportedPath}
                  </span>
                ) : null}
                {saveResult.agentsMdWarning ? (
                  <span className="text-[11px] text-[var(--status-warning)]">
                    {saveResult.agentsMdWarning}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link href="/knowledge">
                  <Button type="button" variant="secondary" size="sm">
                    <BookOpen className="h-3.5 w-3.5" />
                    Open Vault
                  </Button>
                </Link>
                <Link href={`/projects/${projectId}/tasks`}>
                  <Button type="button" variant="secondary" size="sm">
                    Open Tasks
                  </Button>
                </Link>
                <Link href={`/projects/${projectId}`}>
                  <Button type="button" variant="primary" size="sm">
                    Open Project
                  </Button>
                </Link>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {allIncludedSaved ? (
              <span className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                Semua file sudah disimpan. Edit dokumen atau minta revisi AI
                jika ingin menyimpan ulang.
              </span>
            ) : null}
            {approvingAll && approvingPhase === "bootstrapping" ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleCancelBootstrap}
                title="Cancel auto-generating Tasks, ADRs, Memory & Workflow (specs are already saved)"
                className="border-[var(--status-danger)]/45 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
              >
                <Square
                  className="h-3.5 w-3.5 fill-current"
                  aria-hidden="true"
                />
                Cancel AI Auto-Fill
              </Button>
            ) : null}
            <Button
              type="button"
              variant={allIncludedSaved ? "secondary" : "primary"}
              size="md"
              isLoading={approvingAll}
              disabled={includedCount === 0 || allIncludedSaved}
              onClick={handleApproveAll}
              title={
                allIncludedSaved
                  ? "No changes since last approval — edit any file or ask AI to revise first"
                  : "Approve and save changed files to Specifications and Obsidian Vault"
              }
            >
              {approvingAll && approvingPhase === "bootstrapping" ? (
                <>Generating Tasks, ADRs, Memory &amp; Workflow...</>
              ) : approvingAll && approvingPhase === "exporting_agents" ? (
                <>Exporting AGENTS.md for Zed...</>
              ) : allIncludedSaved ? (
                <>
                  <CheckCircle2
                    className="h-4 w-4 text-[var(--status-success)]"
                    aria-hidden="true"
                  />
                  Approved &amp; Workspace Ready ({includedCount}{" "}
                  {includedCount === 1 ? "File" : "Files"})
                </>
              ) : vaultPathChanged ? (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Sync {includedCount} {includedCount === 1 ? "File" : "Files"}{" "}
                  to Updated Vault
                </>
              ) : dirtyIncludedCount < includedCount ? (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Approve &amp; Update Workspace ({
                    dirtyIncludedCount
                  } Changed {dirtyIncludedCount === 1 ? "File" : "Files"})
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Approve &amp; Setup Workspace ({includedCount}{" "}
                  {includedCount === 1 ? "File" : "Files"})
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

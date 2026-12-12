"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  XCircle,
} from "lucide-react";
import type {
  BootstrapWorkspaceResult,
  BootstrapWorkspaceTarget,
} from "@mintaai/shared";

interface AiAutoFillButtonProps {
  projectId: string;
  targets: BootstrapWorkspaceTarget[];
  label?: string;
  refreshLabel?: string;
  hasExistingData?: boolean;
  onCompleted?: (result: BootstrapWorkspaceResult) => void | Promise<void>;
}

function summarizeBootstrap(result: BootstrapWorkspaceResult): string {
  const parts: string[] = [];
  if (result.milestonesCreated > 0) {
    parts.push(`+${result.milestonesCreated} milestone(s)`);
  }
  if (result.tasksCreated > 0) {
    parts.push(`+${result.tasksCreated} task(s)`);
  }
  if (result.adrsCreated > 0) {
    parts.push(`+${result.adrsCreated} ADR(s)`);
  }
  if (result.memoriesCreated > 0) {
    parts.push(`+${result.memoriesCreated} memory item(s)`);
  }
  if (result.workflowsCreated > 0 || result.checkpointsCreated > 0) {
    parts.push(
      `+${result.workflowsCreated} workflow, +${result.checkpointsCreated} checkpoint`,
    );
  }
  if (result.checklistItemsCreated > 0) {
    parts.push(`+${result.checklistItemsCreated} checklist item(s)`);
  }
  return parts.length > 0
    ? `AI generated ${parts.join(", ")}`
    : "Workspace is already up to date with your approved specs.";
}

export function AiAutoFillButton({
  projectId,
  targets,
  label = "Generate / Refresh with AI",
  refreshLabel = "Refresh from Specs",
  hasExistingData = false,
  onCompleted,
}: AiAutoFillButtonProps) {
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [cancelledMsg, setCancelledMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  function handleCancel() {
    abortControllerRef.current?.abort();
  }

  async function handleRun() {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setStatusMsg(null);
    setCancelledMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/planner/bootstrap-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, targets }),
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => ({}))) as {
        result?: BootstrapWorkspaceResult;
        code?: string;
        message?: string;
        error?: { code?: string; message?: string };
      };
      if (
        controller.signal.aborted ||
        res.status === 499 ||
        json.code === "REQUEST_ABORTED" ||
        json.error?.code === "REQUEST_ABORTED"
      ) {
        setCancelledMsg("Generation cancelled — no items were added.");
        return;
      }
      if (!res.ok || !json.result) {
        setErrorMsg(
          json.message ??
            json.error?.message ??
            "Could not generate from specs. Save at least one spec in AI Planner first.",
        );
        return;
      }
      setStatusMsg(summarizeBootstrap(json.result));
      if (onCompleted) {
        await onCompleted(json.result);
      }
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        setCancelledMsg("Generation cancelled — no items were added.");
        return;
      }
      setErrorMsg("Network error while asking AI to populate this section.");
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={loading}
          onClick={() => void handleRun()}
          title={
            hasExistingData
              ? "Already populated from your specs. Click to sync any newly added items from updated specifications."
              : "Read this project's approved specs and let AI populate this section automatically"
          }
          className={
            hasExistingData
              ? "inline-flex items-center gap-1.5 rounded-lg border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-3 py-1.5 text-xs font-medium text-[var(--text-subtext)] transition-colors hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)] disabled:opacity-55"
              : "inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary-fg)] transition-opacity hover:opacity-90 disabled:opacity-55"
          }
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : hasExistingData ? (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {loading
            ? hasExistingData
              ? "Refreshing from Specs..."
              : "Generating with AI..."
            : hasExistingData
              ? refreshLabel
              : label}
        </button>

        {loading ? (
          <button
            type="button"
            onClick={handleCancel}
            title="Cancel AI generation immediately"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--status-danger)]/45 bg-[var(--bg-mantle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger)]/10"
          >
            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            Cancel
          </button>
        ) : null}
      </div>

      {statusMsg ? (
        <span
          role="status"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--status-success)]"
        >
          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          {statusMsg}
        </span>
      ) : null}

      {cancelledMsg ? (
        <span
          role="status"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-subtext)]"
        >
          <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          {cancelledMsg}
        </span>
      ) : null}

      {errorMsg ? (
        <span
          role="alert"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--status-danger)]"
        >
          <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
          {errorMsg}
        </span>
      ) : null}
    </div>
  );
}

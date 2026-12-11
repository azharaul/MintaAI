"use client";

import * as React from "react";
import { Check, Copy, FileCode2, Loader2 } from "lucide-react";

type CopyKind = "agents-md" | "context" | "handover";

export function ProjectContextQuickCopy({ projectId }: { projectId: string }) {
  const [busy, setBusy] = React.useState<CopyKind | null>(null);
  const [copied, setCopied] = React.useState<CopyKind | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  async function handleCopy(kind: CopyKind) {
    setBusy(kind);
    setErrorMsg(null);
    try {
      let text = "";
      if (kind === "agents-md") {
        const res = await fetch(`/api/projects/${projectId}/agents-md`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { bundle?: { markdown?: string } };
        text = json.bundle?.markdown ?? JSON.stringify(json, null, 2);
      } else if (kind === "context") {
        const res = await fetch(`/api/projects/${projectId}/context`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        text = JSON.stringify(json, null, 2);
      } else {
        const res = await fetch(`/api/projects/${projectId}/zed/handover`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { handover?: { markdown?: string } };
        text = json.handover?.markdown ?? JSON.stringify(json, null, 2);
      }

      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => {
        setCopied((prev) => (prev === kind ? null : prev));
      }, 1800);
    } catch {
      setErrorMsg("Unable to copy packet (API or clipboard unavailable).");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => handleCopy("agents-md")}
        className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-0.5 font-medium text-[var(--color-lavender)] hover:border-[var(--color-lavender)]/60 disabled:opacity-60 transition-colors"
      >
        {busy === "agents-md" ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : copied === "agents-md" ? (
          <Check className="h-3 w-3 text-[var(--color-green)]" />
        ) : (
          <FileCode2 className="h-3 w-3" />
        )}
        {copied === "agents-md" ? "Copied" : "Copy AGENTS.md"}
      </button>

      <button
        type="button"
        disabled={busy !== null}
        onClick={() => handleCopy("context")}
        className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-0.5 font-medium text-[var(--color-teal)] hover:border-[var(--color-teal)]/60 disabled:opacity-60 transition-colors"
      >
        {busy === "context" ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : copied === "context" ? (
          <Check className="h-3 w-3 text-[var(--color-green)]" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
        {copied === "context" ? "Copied" : "Context JSON"}
      </button>

      <button
        type="button"
        disabled={busy !== null}
        onClick={() => handleCopy("handover")}
        className="inline-flex items-center gap-1 rounded border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-0.5 font-medium text-[var(--color-sapphire)] hover:border-[var(--color-sapphire)]/60 disabled:opacity-60 transition-colors"
      >
        {busy === "handover" ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : copied === "handover" ? (
          <Check className="h-3 w-3 text-[var(--color-green)]" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
        {copied === "handover" ? "Copied" : "Handover MD"}
      </button>

      {errorMsg ? (
        <span role="alert" className="text-[var(--color-red)]">
          {errorMsg}
        </span>
      ) : null}
    </div>
  );
}

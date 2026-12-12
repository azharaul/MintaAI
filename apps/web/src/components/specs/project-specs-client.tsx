"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type {
  SpecDocStatus,
  SpecDocType,
  SpecificationDocument,
} from "@mintaai/shared";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { AiAutoFillButton } from "@/components/planner/ai-autofill-button";

function specStatusVariant(status: SpecDocStatus): BadgeVariant {
  switch (status) {
    case "approved":
      return "success";
    case "in_review":
      return "info";
    case "draft":
      return "warning";
    case "superseded":
      return "secondary";
  }
}

export function ProjectSpecsClient({
  projectId,
  projectName,
  hasWorkspacePath,
  sectionTitle,
  defaultDocType,
  initialSpecs,
}: {
  projectId: string;
  projectName: string;
  hasWorkspacePath: boolean;
  sectionTitle: string;
  defaultDocType: SpecDocType;
  initialSpecs: SpecificationDocument[];
}) {
  const [specs, setSpecs] = React.useState(initialSpecs);
  const [showCreate, setShowCreate] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [contentMd, setContentMd] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | SpecDocStatus>(
    "all",
  );
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const filteredSpecs = React.useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return specs.filter((spec) => {
      if (statusFilter !== "all" && spec.status !== statusFilter) return false;
      if (needle.length > 0) {
        const hay =
          `${spec.title} ${spec.contentMd} ${spec.filePath ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [specs, statusFilter, searchQuery]);

  async function handleCopyMarkdown(spec: SpecificationDocument) {
    try {
      await navigator.clipboard.writeText(spec.contentMd);
      setCopiedId(spec.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  function handleDownloadBundleMarkdown() {
    if (filteredSpecs.length === 0) return;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const lines: string[] = [
      `# ${projectName} — ${sectionTitle} Bundle (${filteredSpecs.length})`,
      "",
      `- **Exported:** ${new Date().toISOString()}`,
      `- **Doc Type:** \`${defaultDocType}\``,
      "",
      ...filteredSpecs.flatMap((spec) => [
        `---`,
        "",
        `## ${spec.title} (v${spec.version} · ${spec.status})`,
        spec.filePath ? `- **Workspace File:** \`${spec.filePath}\`` : "",
        "",
        spec.contentMd,
        "",
      ]),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-${defaultDocType}-bundle-${dateStamp}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadMarkdown(spec: SpecificationDocument) {
    const safeSlug = spec.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const blob = new Blob([spec.contentMd], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${safeSlug || spec.docType}-v${spec.version}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function refresh() {
    const res = await fetch(
      `/api/projects/${projectId}/specifications?docType=${defaultDocType}`,
      { cache: "no-store" },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        specifications: SpecificationDocument[];
      };
      setSpecs(data.specifications);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/specifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: defaultDocType,
          title: title.trim(),
          contentMd: contentMd.trim() || `# ${title.trim()}\n`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to create specification");
        return;
      }
      setTitle("");
      setContentMd("");
      setShowCreate(false);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create specification",
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleApprove(specId: string) {
    setBusyId(specId);
    setError(null);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/specifications/${specId}/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ exportToWorkspace: hasWorkspacePath }),
        },
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.message ?? "Failed to approve specification");
        return;
      }
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(specId: string) {
    setBusyId(specId);
    setError(null);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/specifications/${specId}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.message ?? "Failed to delete specification");
        return;
      }
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href={`/projects/${projectId}`}
            className="mb-2 inline-flex items-center gap-1.5 text-[length:var(--text-xs)] text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {projectName}
          </Link>
          <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
            {sectionTitle}
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--text-subtext)]">
            {defaultDocType === "adr"
              ? `Key architectural choices (Context → Decision → Consequences) for ${projectName} so you and coding agents remember why technical decisions were made.`
              : `Versioned Markdown specifications scoped to ${projectName}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {defaultDocType === "adr" ? (
            <AiAutoFillButton
              projectId={projectId}
              targets={["adrs"]}
              label="Extract ADRs with AI"
              refreshLabel="Refresh ADRs from Specs"
              hasExistingData={specs.length > 0}
              onCompleted={refresh}
            />
          ) : null}
          <Button
            variant="secondary"
            size="md"
            disabled={filteredSpecs.length === 0}
            onClick={handleDownloadBundleMarkdown}
            title="Download all visible specification documents as one Markdown bundle"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Bundle MD
          </Button>
          <Button
            variant={showCreate ? "secondary" : "primary"}
            size="md"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            {showCreate ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                Cancel
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Document
              </>
            )}
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorState title="Specification error" message={error} />
      ) : null}

      {showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>Create {sectionTitle} Document</CardTitle>
            <CardDescription>
              Saved as a draft until explicitly approved.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="flex flex-col gap-3">
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g. ${projectName} ${sectionTitle}`}
              />
              <textarea
                rows={8}
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                placeholder="# Overview&#10;&#10;Write Markdown specification content..."
                className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] p-3 font-mono text-[length:var(--text-xs)] text-[var(--text-primary)]"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={creating}
                >
                  Save Draft
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {specs.length === 0 ? (
        <EmptyState
          title={`No ${sectionTitle.toLowerCase()} documents yet`}
          description="Create a specification manually here or generate a draft in the AI Product Planner."
          actionLabel="New Document"
          onAction={() => setShowCreate(true)}
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Search & Status Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-overlay)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter ${sectionTitle.toLowerCase()} by title or content...`}
                className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] py-1.5 pl-8 pr-3 text-[length:var(--text-xs)] text-[var(--text-primary)] placeholder:text-[var(--text-overlay)]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                ["all", "approved", "in_review", "draft", "superseded"] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                    statusFilter === st
                      ? "bg-[var(--accent-primary)] text-[var(--bg-crust)]"
                      : "bg-[var(--surface-0)] text-[var(--text-subtext)] hover:bg-[var(--surface-1)]"
                  }`}
                >
                  {st.replace("_", " ")}
                </button>
              ))}
              <span className="ml-1 text-[11px] text-[var(--text-overlay)]">
                {filteredSpecs.length}/{specs.length}
              </span>
            </div>
          </div>

          {filteredSpecs.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--surface-1)] p-8 text-center text-[length:var(--text-sm)] text-[var(--text-subtext)]">
              No specifications match the current search or status filter.
            </div>
          ) : (
            filteredSpecs.map((spec) => (
              <Card key={spec.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <CardTitle>{spec.title}</CardTitle>
                      <Badge variant="outline" className="font-mono">
                        v{spec.version}
                      </Badge>
                      <Badge variant={specStatusVariant(spec.status)}>
                        {spec.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyMarkdown(spec)}
                        title="Copy Markdown"
                      >
                        {copiedId === spec.id ? (
                          <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === spec.id ? "Copied" : "Copy MD"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Download ${spec.title} as Markdown`}
                        title="Download .md"
                        onClick={() => handleDownloadMarkdown(spec)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      {spec.status !== "approved" ? (
                        <Button
                          variant="primary"
                          size="sm"
                          isLoading={busyId === spec.id}
                          onClick={() => handleApprove(spec.id)}
                        >
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Approve
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${spec.title}`}
                        onClick={() => handleDelete(spec.id)}
                      >
                        <Trash2
                          className="h-3.5 w-3.5 text-[var(--status-danger)]"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </div>
                  {spec.filePath ? (
                    <CardDescription className="font-mono text-[length:var(--text-xs)]">
                      Exported: {spec.filePath}
                    </CardDescription>
                  ) : null}
                </CardHeader>
                <CardContent>
                  <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-3.5 font-mono text-[length:var(--text-xs)] text-[var(--text-primary)]">
                    {spec.contentMd}
                  </pre>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}

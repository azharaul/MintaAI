"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileText,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Sparkles,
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
import { SafeMarkdownPreview } from "@/components/ui/markdown-preview";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { AiAutoFillButton } from "@/components/planner/ai-autofill-button";

type SpecTabKey = "all" | SpecDocType;

const CORE_SPEC_TABS: ReadonlyArray<{
  key: SpecTabKey;
  label: string;
  segment: string;
}> = [
  { key: "all", label: "All", segment: "specs" },
  { key: "prd", label: "PRD", segment: "prd" },
  { key: "requirements", label: "Requirements", segment: "requirements" },
  { key: "architecture", label: "Architecture", segment: "architecture" },
  { key: "ui_ux", label: "UI/UX", segment: "ui-ux" },
  { key: "tech_spec", label: "Tech Spec", segment: "tech-spec" },
  { key: "roadmap", label: "Roadmap", segment: "roadmap" },
  { key: "adr", label: "Decisions (ADRs)", segment: "decisions" },
];

const DOC_TYPE_LABELS: Record<SpecDocType, string> = {
  vision: "Vision",
  prd: "PRD",
  requirements: "Requirements",
  architecture: "Architecture",
  tech_spec: "Tech Spec",
  database: "Database",
  api: "API",
  ui_ux: "UI/UX",
  user_flows: "User Flows",
  roadmap: "Roadmap",
  testing: "Testing",
  security: "Security",
  deployment: "Deployment",
  adr: "ADR",
};

const ALL_DOC_TYPES: SpecDocType[] = [
  "prd",
  "requirements",
  "architecture",
  "ui_ux",
  "tech_spec",
  "roadmap",
  "adr",
  "vision",
  "database",
  "api",
  "user_flows",
  "testing",
  "security",
  "deployment",
];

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
  initialDocType = "all",
  initialSpecs,
}: {
  projectId: string;
  projectName: string;
  hasWorkspacePath: boolean;
  sectionTitle: string;
  initialDocType?: SpecTabKey;
  initialSpecs: SpecificationDocument[];
}) {
  const [specs, setSpecs] = React.useState(initialSpecs);
  const [activeTab, setActiveTab] = React.useState<SpecTabKey>(initialDocType);
  const [showCreate, setShowCreate] = React.useState(false);
  const [createDocType, setCreateDocType] = React.useState<SpecDocType>(
    initialDocType === "all" ? "prd" : initialDocType,
  );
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
  const [confirmDeleteSpec, setConfirmDeleteSpec] =
    React.useState<SpecificationDocument | null>(null);
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>(
    {},
  );
  const [boxHeights, setBoxHeights] = React.useState<Record<string, number>>(
    {},
  );
  const [viewModes, setViewModes] = React.useState<
    Record<string, "preview" | "raw">
  >({});

  React.useEffect(() => {
    if (!confirmDeleteSpec) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && busyId === null) {
        setConfirmDeleteSpec(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDeleteSpec, busyId]);

  function toggleExpandSpec(specId: string) {
    setExpandedIds((prev) => ({ ...prev, [specId]: !prev[specId] }));
  }

  function setSpecViewMode(specId: string, mode: "preview" | "raw") {
    setViewModes((prev) => ({ ...prev, [specId]: mode }));
  }

  function startResizeSpec(
    specId: string,
    event: React.PointerEvent<HTMLButtonElement>,
  ) {
    event.preventDefault();
    const startY = event.clientY;
    const viewerEl =
      event.currentTarget.parentElement?.querySelector("[data-spec-viewer]");
    const initialHeight =
      boxHeights[specId] ??
      (viewerEl ? viewerEl.getBoundingClientRect().height : 320);

    setExpandedIds((prev) =>
      prev[specId] ? { ...prev, [specId]: false } : prev,
    );

    function onPointerMove(moveEvent: PointerEvent) {
      const deltaY = moveEvent.clientY - startY;
      const nextHeight = Math.max(180, Math.min(1600, initialHeight + deltaY));
      setBoxHeights((prev) => ({ ...prev, [specId]: Math.round(nextHeight) }));
    }

    function onPointerUp() {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  }

  const countsByType = React.useMemo(() => {
    const map = new Map<SpecDocType, number>();
    for (const s of specs) {
      map.set(s.docType, (map.get(s.docType) ?? 0) + 1);
    }
    return map;
  }, [specs]);

  const visibleTabs = React.useMemo(() => {
    const coreKeys = new Set<SpecTabKey>(CORE_SPEC_TABS.map((t) => t.key));
    const extras: Array<{ key: SpecTabKey; label: string; segment?: string }> =
      [];
    for (const dt of ALL_DOC_TYPES) {
      if (!coreKeys.has(dt) && (countsByType.get(dt) ?? 0) > 0) {
        extras.push({ key: dt, label: DOC_TYPE_LABELS[dt] });
      }
    }
    return [...CORE_SPEC_TABS, ...extras];
  }, [countsByType]);

  const tabSpecs = React.useMemo(() => {
    if (activeTab === "all") return specs;
    return specs.filter((spec) => spec.docType === activeTab);
  }, [specs, activeTab]);

  const filteredSpecs = React.useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return tabSpecs.filter((spec) => {
      if (statusFilter !== "all" && spec.status !== statusFilter) return false;
      if (needle.length > 0) {
        const hay =
          `${spec.title} ${spec.contentMd} ${spec.filePath ?? ""} ${DOC_TYPE_LABELS[spec.docType]}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [tabSpecs, statusFilter, searchQuery]);

  const activeTabLabel =
    activeTab === "all" ? sectionTitle : DOC_TYPE_LABELS[activeTab];
  const adrCount = countsByType.get("adr") ?? 0;

  function handleSelectTab(nextTab: SpecTabKey) {
    setActiveTab(nextTab);
    if (nextTab !== "all") {
      setCreateDocType(nextTab);
    }
    const core = CORE_SPEC_TABS.find((t) => t.key === nextTab);
    if (core && typeof window !== "undefined") {
      const nextUrl = `/projects/${projectId}/${core.segment}`;
      if (window.location.pathname !== nextUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    }
  }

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
      `# ${projectName} — ${activeTabLabel} Bundle (${filteredSpecs.length})`,
      "",
      `- **Exported:** ${new Date().toISOString()}`,
      `- **Filter:** \`${activeTab}\``,
      "",
      ...filteredSpecs.flatMap((spec) => [
        `---`,
        "",
        `## ${spec.title} (${DOC_TYPE_LABELS[spec.docType]} · v${spec.version} · ${spec.status})`,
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
    anchor.download = `mintaai-${activeTab}-bundle-${dateStamp}.md`;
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
    const res = await fetch(`/api/projects/${projectId}/specifications`, {
      cache: "no-store",
    });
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
          docType: createDocType,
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

  async function handleConfirmDelete() {
    if (!confirmDeleteSpec) return;
    const specId = confirmDeleteSpec.id;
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
      setConfirmDeleteSpec(null);
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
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
            {activeTab === "adr"
              ? `Key architectural choices (Context → Decision → Consequences) for ${projectName} so you and coding agents remember why technical decisions were made.`
              : `All versioned planning & technical specifications for ${projectName} in one unified hub.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "adr" ? (
            <AiAutoFillButton
              projectId={projectId}
              targets={["adrs"]}
              label="Extract ADRs with AI"
              refreshLabel="Refresh ADRs from Specs"
              hasExistingData={adrCount > 0}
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

      {/* Unified Spec Type Tabs */}
      <div
        role="tablist"
        aria-label="Specification categories"
        className="flex flex-wrap items-center gap-1.5 rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-1.5"
      >
        {visibleTabs.map((tab) => {
          const count =
            tab.key === "all" ? specs.length : (countsByType.get(tab.key) ?? 0);
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 py-1.5 text-[length:var(--text-xs)] font-medium transition-colors ${
                isActive
                  ? "bg-[var(--bg-base)] text-[var(--text-primary)] shadow-xs ring-1 ring-[var(--surface-1)]"
                  : "text-[var(--text-subtext)] hover:bg-[var(--surface-0)]/60 hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  isActive
                    ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                    : "bg-[var(--surface-0)] text-[var(--text-muted)]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {error ? (
        <ErrorState title="Specification error" message={error} />
      ) : null}

      {showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Specification Document</CardTitle>
            <CardDescription>
              Saved as a draft until explicitly approved.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  aria-label="Document type"
                  value={createDocType}
                  onChange={(e) =>
                    setCreateDocType(e.target.value as SpecDocType)
                  }
                  className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)]"
                >
                  {ALL_DOC_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {DOC_TYPE_LABELS[dt]}
                    </option>
                  ))}
                </select>
                <div className="sm:col-span-2">
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={`e.g. ${projectName} ${DOC_TYPE_LABELS[createDocType]}`}
                  />
                </div>
              </div>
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

      {tabSpecs.length === 0 ? (
        <div className="flex flex-col gap-3">
          <EmptyState
            title={`No ${activeTabLabel.toLowerCase()} documents yet`}
            description="Generate your specifications together in AI Planner or create a Markdown document manually here."
            actionLabel="New Document"
            onAction={() => setShowCreate(true)}
            icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          />
          <div className="flex justify-center">
            <Link
              href={`/planner?projectId=${projectId}`}
              className="inline-flex items-center gap-1.5 text-[length:var(--text-xs)] font-medium text-[var(--accent-primary)] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Open AI Planner for {projectName}
            </Link>
          </div>
        </div>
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
                placeholder={`Filter ${activeTabLabel.toLowerCase()} by title or content...`}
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
                {filteredSpecs.length}/{tabSpecs.length}
              </span>
            </div>
          </div>

          {filteredSpecs.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--surface-1)] p-8 text-center text-[length:var(--text-sm)] text-[var(--text-subtext)]">
              No specifications match the current search or status filter.
            </div>
          ) : (
            filteredSpecs.map((spec) => {
              const mode = viewModes[spec.id] ?? "preview";
              const isExpanded = Boolean(expandedIds[spec.id]);
              return (
                <Card key={spec.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <CardTitle>{spec.title}</CardTitle>
                        <Badge variant="secondary" className="font-mono">
                          {DOC_TYPE_LABELS[spec.docType]}
                        </Badge>
                        <Badge variant="outline" className="font-mono">
                          v{spec.version}
                        </Badge>
                        <Badge variant={specStatusVariant(spec.status)}>
                          {spec.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div
                          role="group"
                          aria-label={`View mode for ${spec.title}`}
                          className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => setSpecViewMode(spec.id, "preview")}
                            aria-pressed={mode === "preview"}
                            title="Tampilan Markdown rapi (Preview)"
                            className={`inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium transition-colors ${
                              mode === "preview"
                                ? "bg-[var(--surface-1)] text-[var(--text-primary)] shadow-xs"
                                : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => setSpecViewMode(spec.id, "raw")}
                            aria-pressed={mode === "raw"}
                            title="Tampilan mentah Markdown (Raw MD)"
                            className={`inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium transition-colors ${
                              mode === "raw"
                                ? "bg-[var(--surface-1)] text-[var(--text-primary)] shadow-xs"
                                : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            <FileCode2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Raw MD
                          </button>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpandSpec(spec.id)}
                          title={
                            isExpanded
                              ? "Perkecil tampilan dokumen"
                              : "Perbesar dokumen penuh"
                          }
                        >
                          {isExpanded ? (
                            <Minimize2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Maximize2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {isExpanded ? "Compact" : "Expand"}
                        </Button>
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
                          <Download
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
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
                          title="Delete specification"
                          onClick={() => setConfirmDeleteSpec(spec)}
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
                    <div className="relative">
                      {mode === "preview" ? (
                        <div
                          data-spec-viewer="true"
                          style={
                            isExpanded
                              ? undefined
                              : { height: `${boxHeights[spec.id] ?? 320}px` }
                          }
                          className={`rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-4 pb-8 ${
                            isExpanded
                              ? "min-h-[200px]"
                              : "min-h-[180px] overflow-y-auto"
                          }`}
                        >
                          <SafeMarkdownPreview content={spec.contentMd} />
                        </div>
                      ) : (
                        <pre
                          data-spec-viewer="true"
                          style={
                            isExpanded
                              ? undefined
                              : { height: `${boxHeights[spec.id] ?? 320}px` }
                          }
                          className={`whitespace-pre-wrap rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-3.5 pb-7 font-mono text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)] ${
                            isExpanded
                              ? "min-h-[200px]"
                              : "min-h-[180px] overflow-y-auto"
                          }`}
                        >
                          {spec.contentMd}
                        </pre>
                      )}
                      <button
                        type="button"
                        onPointerDown={(e) => startResizeSpec(spec.id, e)}
                        aria-label={`Tarik untuk mengatur tinggi kotak ${spec.title}`}
                        title="Tarik ke atas/bawah untuk mengatur tinggi tampilan dokumen"
                        className="group absolute bottom-1.5 right-1.5 inline-flex h-6 w-6 cursor-ns-resize items-center justify-center rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--bg-mantle)]/90 text-[var(--text-subtext)] shadow-xs transition-colors hover:border-[var(--accent-primary)]/60 hover:text-[var(--text-primary)]"
                      >
                        <svg
                          viewBox="0 0 12 12"
                          className="h-3 w-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          aria-hidden="true"
                        >
                          <path d="M10 4L4 10" />
                          <path d="M10 8L8 10" />
                        </svg>
                      </button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {confirmDeleteSpec ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-spec-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-crust)]/75 p-4 backdrop-blur-[1px]"
          onClick={() => {
            if (busyId === null) setConfirmDeleteSpec(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--status-danger)]/15 text-[var(--status-danger)]">
                <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="delete-spec-dialog-title"
                  className="text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]"
                >
                  Hapus Dokumen Spesifikasi?
                </h2>
                <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  Kamu yakin ingin menghapus{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {confirmDeleteSpec.title}
                  </span>{" "}
                  ({DOC_TYPE_LABELS[confirmDeleteSpec.docType]} v
                  {confirmDeleteSpec.version} · {confirmDeleteSpec.status}) dari
                  database MintaAI?
                </p>
                <p className="mt-2 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-3 py-2 text-[11px] text-[var(--text-subtext)]">
                  Tindakan ini tidak dapat dibatalkan di database. File Markdown
                  yang sudah ter-export di folder proyek atau Obsidian Vault
                  tidak ikut terhapus.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busyId !== null}
                onClick={() => setConfirmDeleteSpec(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                isLoading={busyId === confirmDeleteSpec.id}
                onClick={() => void handleConfirmDelete()}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ya, Hapus Dokumen
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

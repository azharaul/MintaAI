"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Cpu,
  Download,
  Search,
  Trash2,
} from "lucide-react";
import type {
  MemoryCategory,
  MemoryItem,
  MemoryVerificationStatus,
} from "@mintaai/shared";
import { AiAutoFillButton } from "@/components/planner/ai-autofill-button";

const MEMORY_CATEGORIES: { value: MemoryCategory; label: string }[] = [
  { value: "architecture_decision", label: "Architecture Decision" },
  { value: "convention", label: "Convention" },
  { value: "constraint", label: "Constraint" },
  { value: "troubleshooting", label: "Troubleshooting" },
  { value: "domain_fact", label: "Domain Fact" },
  { value: "workflow_note", label: "Workflow Note" },
  { value: "preference", label: "Preference" },
  { value: "lesson_learned", label: "Lesson Learned" },
  { value: "handover", label: "Handover" },
];

const VERIFICATION_STATUSES: MemoryVerificationStatus[] = [
  "unverified",
  "agent_reported",
  "verified",
  "human_confirmed",
];

interface ProjectMemoryClientProps {
  projectId: string;
  projectName: string;
  initialMemories: MemoryItem[];
}

export function ProjectMemoryClient({
  projectId,
  projectName,
  initialMemories,
}: ProjectMemoryClientProps) {
  const [memories, setMemories] = useState<MemoryItem[]>(initialMemories);
  const [category, setCategory] = useState<MemoryCategory>("convention");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [provenance, setProvenance] = useState("manual");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | MemoryCategory>(
    "all",
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | MemoryVerificationStatus
  >("all");
  const [copiedMd, setCopiedMd] = useState(false);

  const stats = useMemo(() => {
    const total = memories.length;
    const trusted = memories.filter(
      (m) =>
        m.verificationStatus === "verified" ||
        m.verificationStatus === "human_confirmed",
    ).length;
    const agentReported = memories.filter(
      (m) => m.verificationStatus === "agent_reported",
    ).length;
    const unverified = memories.filter(
      (m) => m.verificationStatus === "unverified",
    ).length;
    return { total, trusted, agentReported, unverified };
  }, [memories]);

  const filteredMemories = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return memories.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "all" && item.verificationStatus !== statusFilter) {
        return false;
      }
      if (needle.length > 0) {
        const hay =
          `${item.title} ${item.content} ${item.category} ${item.provenance}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [memories, categoryFilter, statusFilter, searchQuery]);

  const hasActiveFilters =
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim().length > 0;

  function buildMemoryMarkdown() {
    return [
      `# ${projectName} — Persistent Memory (${filteredMemories.length})`,
      "",
      `- **Exported:** ${new Date().toISOString()}`,
      `- **Trusted:** ${stats.trusted}/${stats.total} · **Agent-Reported:** ${stats.agentReported} · **Unverified:** ${stats.unverified}`,
      "",
      ...filteredMemories.map(
        (m) =>
          `## [${m.category}] ${m.title}\n- Status: \`${m.verificationStatus}\` · Provenance: \`${m.provenance}\`\n\n${m.content}\n`,
      ),
    ].join("\n");
  }

  async function handleCopyMarkdown() {
    const md = buildMemoryMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  function handleExportMarkdown() {
    const md = buildMemoryMarkdown();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-memory-${projectId}-${new Date().toISOString().slice(0, 10)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleExportJson() {
    const payload = {
      projectId,
      projectName,
      exportedAt: new Date().toISOString(),
      stats,
      memories: filteredMemories,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mintaai-memory-${projectId}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function refreshMemories() {
    const res = await fetch(
      `/api/memory?projectId=${encodeURIComponent(projectId)}`,
      { cache: "no-store" },
    );
    const json = (await res.json().catch(() => ({}))) as {
      memories?: MemoryItem[];
    };
    if (res.ok && Array.isArray(json.memories)) {
      setMemories(json.memories);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          category,
          title: title.trim(),
          content: content.trim(),
          provenance: provenance.trim() || "manual",
          verificationStatus: "unverified",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to create memory item");
        return;
      }
      setMemories((prev) => [json.memory, ...prev]);
      setTitle("");
      setContent("");
    } catch {
      setErrorMsg("Network error while creating memory item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(
    id: string,
    verificationStatus: MemoryVerificationStatus,
  ) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/memory/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationStatus }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        memory?: MemoryItem;
        message?: string;
      };
      if (res.ok && json.memory) {
        const updated = json.memory;
        setMemories((prev) => prev.map((m) => (m.id === id ? updated : m)));
      } else {
        setErrorMsg(
          json.message ?? `Failed to update status (HTTP ${res.status}).`,
        );
      }
    } catch {
      setErrorMsg("Failed to update status.");
    }
  }

  async function handleDelete(id: string) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/memory/${id}`, { method: "DELETE" });
      if (res.ok) {
        setMemories((prev) => prev.filter((m) => m.id !== id));
      } else {
        const json = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setErrorMsg(
          json.message ?? `Failed to delete memory (HTTP ${res.status}).`,
        );
      }
    } catch {
      setErrorMsg("Failed to delete memory.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            {projectName} — Persistent Memory
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Verified rules, constraints, and tech decisions that coding agents
            automatically obey so you never repeat yourself across sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <AiAutoFillButton
            projectId={projectId}
            targets={["memory"]}
            label="Generate Memory with AI"
            refreshLabel="Refresh Memory from Specs"
            hasExistingData={memories.length > 0}
            onCompleted={refreshMemories}
          />
          <button
            type="button"
            onClick={handleCopyMarkdown}
            disabled={filteredMemories.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
          >
            {copiedMd ? (
              <Check className="h-3.5 w-3.5 text-[var(--color-green)]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[var(--color-mauve)]" />
            )}
            {copiedMd ? "Copied MD" : "Copy Markdown"}
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={filteredMemories.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
            title="Download filtered memories as Markdown"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-teal)]" />
            Export MD
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={filteredMemories.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface0)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-sky)]" />
            Export JSON ({filteredMemories.length})
          </button>
          <Link
            href="/knowledge"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-2 text-xs font-medium text-[var(--color-lavender)] hover:bg-[var(--color-surface1)]"
          >
            Open Obsidian &amp; FTS5 Hub
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Memory Trust KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Total Entries
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-text)]">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Trusted (AGENTS.md)
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-green)]">
            {stats.trusted}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Agent-Reported
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-peach)]">
            {stats.agentReported}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5">
          <div className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Unverified
          </div>
          <div className="mt-1 text-xl font-semibold text-[var(--color-subtext0)]">
            {stats.unverified}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--color-red)]/40 bg-[var(--color-red)]/10 px-4 py-3 text-sm text-[var(--color-red)]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-3 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[var(--color-mauve)]" />
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Add Project Memory
            </h2>
          </div>

          <select
            aria-label="Memory category"
            value={category}
            onChange={(e) => setCategory(e.target.value as MemoryCategory)}
            className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
          >
            {MEMORY_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            aria-label="Memory title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
          />

          <textarea
            required
            rows={4}
            aria-label="Memory details"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Details, rationale, or rule..."
            className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
          />

          <input
            type="text"
            aria-label="Memory provenance"
            value={provenance}
            onChange={(e) => setProvenance(e.target.value)}
            placeholder="Provenance (e.g., manual, review, adr)"
            className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[var(--color-mauve)] px-4 py-2 text-sm font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Record Memory"}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {/* Filter Bar */}
          <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-overlay1)]" />
                <input
                  type="text"
                  aria-label="Search project memories"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search memory title, content, or provenance..."
                  className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] py-1.5 pl-8 pr-3 text-xs text-[var(--color-text)] placeholder:text-[var(--color-overlay0)]"
                />
              </div>
              <select
                aria-label="Filter by memory category"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as "all" | MemoryCategory)
                }
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-2.5 py-1.5 text-xs text-[var(--color-text)]"
              >
                <option value="all">All categories</option>
                {MEMORY_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["all", ...VERIFICATION_STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      statusFilter === st
                        ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
                        : "bg-[var(--color-surface0)] text-[var(--color-subtext0)] hover:bg-[var(--color-surface1)]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[var(--color-overlay1)]">
                <span>
                  {filteredMemories.length} / {memories.length}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("all");
                      setStatusFilter("all");
                      setSearchQuery("");
                    }}
                    className="text-[var(--color-sky)] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {memories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
              No memory entries recorded for {projectName} yet.
            </div>
          ) : filteredMemories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
              No memory entries match the current filters.
            </div>
          ) : (
            filteredMemories.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-lavender)]">
                        {item.category}
                      </span>
                      <span className="text-xs text-[var(--color-overlay1)]">
                        via {item.provenance}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[var(--color-text)]">
                      {item.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Verification status"
                      value={item.verificationStatus}
                      onChange={(e) =>
                        handleStatusChange(
                          item.id,
                          e.target.value as MemoryVerificationStatus,
                        )
                      }
                      className="rounded border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-1 text-xs text-[var(--color-text)]"
                    >
                      {VERIFICATION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label="Delete memory"
                      onClick={() => handleDelete(item.id)}
                      className="rounded p-1.5 text-[var(--color-overlay1)] hover:bg-[var(--color-surface0)] hover:text-[var(--color-red)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-xs text-[var(--color-subtext1)]">
                  {item.content}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

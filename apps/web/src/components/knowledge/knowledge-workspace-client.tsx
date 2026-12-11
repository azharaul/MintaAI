"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FilePlus2,
  FolderSync,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { FolderPickerInput } from "@/components/ui/folder-picker-input";
import type {
  KnowledgeNote,
  KnowledgeSearchResult,
  MemoryCategory,
  MemoryItem,
  MemoryVerificationStatus,
  ObsidianVaultMapping,
  Project,
} from "@mintaai/shared";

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

function safeParseArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

interface KnowledgeWorkspaceClientProps {
  projects: Project[];
  initialProjectId: string;
  initialMapping: ObsidianVaultMapping | null;
  initialNotes: KnowledgeNote[];
  initialMemories: MemoryItem[];
  initialSearchQuery?: string;
  initialSearchResults?: KnowledgeSearchResult[];
}

export function KnowledgeWorkspaceClient({
  projects,
  initialProjectId,
  initialMapping,
  initialNotes,
  initialMemories,
  initialSearchQuery = "",
  initialSearchResults = [],
}: KnowledgeWorkspaceClientProps) {
  const [activeTab, setActiveTab] = useState<"vault" | "search" | "memory">(
    initialSearchQuery.length >= 2 ? "search" : "vault",
  );
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId);
  const [mapping, setMapping] = useState<ObsidianVaultMapping | null>(
    initialMapping,
  );
  const [notes, setNotes] = useState<KnowledgeNote[]>(initialNotes);
  const [memories, setMemories] = useState<MemoryItem[]>(initialMemories);

  // Vault config form
  const [vaultName, setVaultName] = useState(initialMapping?.vaultName ?? "");
  const [vaultRootPath, setVaultRootPath] = useState(
    initialMapping?.vaultRootPath ?? "",
  );
  const [projectSubfolder, setProjectSubfolder] = useState(
    initialMapping?.projectSubfolder ?? "",
  );
  const [vaultBusy, setVaultBusy] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create Note form
  const [noteTitle, setNoteTitle] = useState("");
  const [notePath, setNotePath] = useState("");
  const [noteTags, setNoteTags] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [creatingNote, setCreatingNote] = useState(false);

  // FTS5 Search state
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [searchScopeAll, setSearchScopeAll] = useState(
    initialSearchQuery.length >= 2,
  );
  const [searchResults, setSearchResults] =
    useState<KnowledgeSearchResult[]>(initialSearchResults);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(
    initialSearchQuery.length >= 2,
  );

  // Persistent Memory state
  const [memoryCategoryFilter, setMemoryCategoryFilter] = useState<string>("");
  const [memCategory, setMemCategory] = useState<MemoryCategory>(
    "architecture_decision",
  );
  const [memTitle, setMemTitle] = useState("");
  const [memContent, setMemContent] = useState("");
  const [memProvenance, setMemProvenance] = useState("manual");
  const [memSaving, setMemSaving] = useState(false);

  async function handleSelectProject(nextProjectId: string) {
    setSelectedProjectId(nextProjectId);
    setErrorMsg(null);
    setSyncMessage(null);
    if (!nextProjectId) {
      setMapping(null);
      setNotes([]);
      return;
    }
    try {
      const [vaultRes, notesRes, memRes] = await Promise.all([
        fetch(`/api/projects/${nextProjectId}/vault`),
        fetch(
          `/api/knowledge/notes?projectId=${encodeURIComponent(nextProjectId)}`,
        ),
        fetch(`/api/memory?projectId=${encodeURIComponent(nextProjectId)}`),
      ]);
      const vaultJson = await vaultRes.json();
      const notesJson = await notesRes.json();
      const memJson = await memRes.json();

      const nextMap: ObsidianVaultMapping | null = vaultJson.mapping ?? null;
      setMapping(nextMap);
      setVaultName(nextMap?.vaultName ?? "");
      setVaultRootPath(nextMap?.vaultRootPath ?? "");
      setProjectSubfolder(nextMap?.projectSubfolder ?? "");
      setNotes(notesJson.notes ?? []);
      setMemories(memJson.memories ?? []);
    } catch {
      setErrorMsg("Failed to load project knowledge state.");
    }
  }

  async function handleSaveVault(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setVaultBusy(true);
    setErrorMsg(null);
    setSyncMessage(null);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/vault`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vaultName: vaultName.trim(),
          vaultRootPath: vaultRootPath.trim(),
          projectSubfolder: projectSubfolder.trim(),
          autoIndex: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to save vault mapping");
        return;
      }
      setMapping(json.mapping);
      if (typeof window !== "undefined" && json.mapping) {
        window.dispatchEvent(
          new CustomEvent("mintaai:vault-updated", {
            detail: {
              projectId: selectedProjectId,
              vaultName: json.mapping.vaultName,
              vaultRootPath: json.mapping.vaultRootPath,
            },
          }),
        );
      }
      setSyncMessage(
        "Vault mapping saved. Click Sync Vault Now to index notes.",
      );
    } catch {
      setErrorMsg("Network error while saving vault mapping.");
    } finally {
      setVaultBusy(false);
    }
  }

  async function handleSyncVault() {
    if (!selectedProjectId) return;
    setVaultBusy(true);
    setErrorMsg(null);
    setSyncMessage(null);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/vault/sync`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Vault sync failed");
        return;
      }
      const s = json.summary;
      setSyncMessage(
        `Synced ${s.scannedFiles} files (${s.indexedNotes} updated, ${s.unchangedNotes} unchanged, ${s.removedNotes} removed, ${s.skippedSensitive} sensitive skipped).`,
      );
      const notesRes = await fetch(
        `/api/knowledge/notes?projectId=${encodeURIComponent(selectedProjectId)}`,
      );
      const notesJson = await notesRes.json();
      setNotes(notesJson.notes ?? []);
    } catch {
      setErrorMsg("Network error during vault sync.");
    } finally {
      setVaultBusy(false);
    }
  }

  async function handleCreateNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setCreatingNote(true);
    setErrorMsg(null);
    try {
      const tags = noteTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/knowledge/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProjectId,
          relativePath: notePath.trim(),
          title: noteTitle.trim(),
          contentMd: noteContent,
          tags,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to write note");
        return;
      }
      setNotes((prev) => [
        json.note,
        ...prev.filter((n) => n.id !== json.note.id),
      ]);
      setNoteTitle("");
      setNotePath("");
      setNoteTags("");
      setNoteContent("");
      setSyncMessage(`Atomically wrote & indexed "${json.note.relativePath}".`);
    } catch {
      setErrorMsg("Network error while creating vault note.");
    } finally {
      setCreatingNote(false);
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ q: searchQuery.trim() });
      if (!searchScopeAll && selectedProjectId) {
        params.set("projectId", selectedProjectId);
      }
      const res = await fetch(`/api/knowledge/search?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Search failed");
        return;
      }
      setSearchResults(json.results ?? []);
      setHasSearched(true);
    } catch {
      setErrorMsg("Network error while searching FTS5 index.");
    } finally {
      setSearching(false);
    }
  }

  async function handleCreateMemory(e: React.FormEvent) {
    e.preventDefault();
    if (!memTitle.trim() || !memContent.trim()) return;
    setMemSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProjectId || null,
          category: memCategory,
          title: memTitle.trim(),
          content: memContent.trim(),
          provenance: memProvenance.trim() || "manual",
          verificationStatus: "unverified",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to save memory item");
        return;
      }
      setMemories((prev) => [json.memory, ...prev]);
      setMemTitle("");
      setMemContent("");
    } catch {
      setErrorMsg("Network error while creating memory item.");
    } finally {
      setMemSaving(false);
    }
  }

  async function handleUpdateMemoryStatus(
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
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Failed to update memory status");
        return;
      }
      setMemories((prev) => prev.map((m) => (m.id === id ? json.memory : m)));
    } catch {
      setErrorMsg("Network error while updating memory.");
    }
  }

  async function handleDeleteMemory(id: string) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/memory/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json();
        setErrorMsg(json.message ?? "Failed to delete memory");
        return;
      }
      setMemories((prev) => prev.filter((m) => m.id !== id));
    } catch {
      setErrorMsg("Network error while deleting memory.");
    }
  }

  const filteredMemories = memoryCategoryFilter
    ? memories.filter((m) => m.category === memoryCategoryFilter)
    : memories;

  const verifiedMemoriesCount = memories.filter(
    (m) =>
      m.verificationStatus === "verified" ||
      m.verificationStatus === "human_confirmed",
  ).length;
  const trustRatePct =
    memories.length > 0
      ? Math.round((verifiedMemoriesCount / memories.length) * 100)
      : 0;

  function handleExportKnowledgeMarkdown() {
    const selectedProject = projects.find((p) => p.id === selectedProjectId);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const lines: string[] = [
      `# ${selectedProject?.name ?? "MintaAI Workspace"} — Knowledge & Memory Brief`,
      "",
      `- **Exported:** ${new Date().toISOString()}`,
      `- **Obsidian Vault:** ${mapping ? `${mapping.vaultName} (\`${mapping.vaultRootPath}\`)` : "Not linked"}`,
      `- **Indexed Notes:** ${notes.length} · **Memories:** ${memories.length} (${verifiedMemoriesCount} trusted · ${trustRatePct}%)`,
      "",
      `## Persistent Memories (${memories.length})`,
      "",
      ...(memories.length === 0
        ? ["_No persistent memories recorded for this scope._", ""]
        : memories.flatMap((m) => [
            `### [${m.category}] ${m.title}`,
            `- Status: \`${m.verificationStatus}\` · Provenance: \`${m.provenance}\``,
            "",
            m.content,
            "",
          ])),
      `## Indexed Obsidian Notes (${notes.length})`,
      "",
      ...(notes.length === 0
        ? ["_No indexed vault notes._", ""]
        : notes.map((n) => {
            const tags = safeParseArray(n.tagsJson);
            const tagSuffix =
              tags.length > 0 ? ` — ${tags.map((t) => `#${t}`).join(" ")}` : "";
            return `- **${n.title}** (\`${n.relativePath}\`)${tagSuffix}`;
          })),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mintaai-knowledge-${selectedProject?.slug ?? "workspace"}-${dateStamp}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportKnowledgeJson() {
    const selectedProject = projects.find((p) => p.id === selectedProjectId);
    const payload = {
      exportedAt: new Date().toISOString(),
      project: selectedProject
        ? {
            id: selectedProject.id,
            name: selectedProject.name,
            slug: selectedProject.slug,
          }
        : null,
      vaultMapping: mapping,
      stats: {
        indexedNotes: notes.length,
        totalMemories: memories.length,
        verifiedMemories: verifiedMemoriesCount,
        trustRatePct,
      },
      notes,
      memories,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mintaai-knowledge-${selectedProject?.slug ?? "workspace"}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header & Project Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            Knowledge &amp; Obsidian Hub
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Markdown-first Obsidian vault indexing (SQLite FTS5) and verified
            persistent project memory.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="knowledge-project-select"
            className="text-xs font-medium text-[var(--color-subtext0)]"
          >
            Project
          </label>
          <select
            id="knowledge-project-select"
            value={selectedProjectId}
            onChange={(e) => handleSelectProject(e.target.value)}
            className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-[var(--color-mauve)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            {projects.length === 0 ? (
              <option value="">No projects registered</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            onClick={handleExportKnowledgeMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:border-[var(--color-teal)] transition-colors"
            title="Download Knowledge & Memory Brief as Markdown"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-teal)]" />
            Export MD
          </button>
          <button
            type="button"
            onClick={handleExportKnowledgeJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-mantle)] px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:border-[var(--color-sapphire)] transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-sapphire)]" />
            Export JSON
          </button>
        </div>
      </div>

      {/* 4-Card Knowledge Hub KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Obsidian Vault
          </p>
          <p
            className={`mt-1.5 truncate text-base font-semibold ${
              mapping
                ? "text-[var(--color-green)]"
                : "text-[var(--color-subtext0)]"
            }`}
          >
            {mapping ? mapping.vaultName : "Not Linked"}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Indexed Notes (FTS5)
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--color-sapphire)]">
            {notes.length}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Persistent Memories
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--color-mauve)]">
            {memories.length}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4">
          <p className="text-[11px] font-medium text-[var(--color-overlay1)]">
            Trusted Memory Rate
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--color-teal)]">
            {trustRatePct}%
            <span className="ml-1.5 text-xs font-normal text-[var(--color-subtext0)]">
              ({verifiedMemoriesCount}/{memories.length})
            </span>
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--color-surface1)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("vault")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "vault"
              ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
              : "bg-[var(--color-surface0)] text-[var(--color-subtext1)] hover:bg-[var(--color-surface1)]"
          }`}
        >
          <FolderSync className="h-4 w-4" />
          Obsidian Vault ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("search")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "search"
              ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
              : "bg-[var(--color-surface0)] text-[var(--color-subtext1)] hover:bg-[var(--color-surface1)]"
          }`}
        >
          <Search className="h-4 w-4" />
          FTS5 Search
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("memory")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "memory"
              ? "bg-[var(--color-mauve)] text-[var(--color-crust)]"
              : "bg-[var(--color-surface0)] text-[var(--color-subtext1)] hover:bg-[var(--color-surface1)]"
          }`}
        >
          <Cpu className="h-4 w-4" />
          Persistent Memory ({memories.length})
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[var(--color-red)]/40 bg-[var(--color-red)]/10 px-4 py-3 text-sm text-[var(--color-red)]"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {syncMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[var(--color-green)]/40 bg-[var(--color-green)]/10 px-4 py-3 text-sm text-[var(--color-green)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* TAB 1: OBSIDIAN VAULT & NOTES */}
      {activeTab === "vault" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            {/* Vault Configuration */}
            <form
              onSubmit={handleSaveVault}
              className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[var(--color-text)]">
                  Vault Mapping
                </h2>
                {mapping && (
                  <button
                    type="button"
                    disabled={vaultBusy}
                    onClick={handleSyncVault}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-sapphire)] px-3 py-1.5 text-xs font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${vaultBusy ? "animate-spin" : ""}`}
                    />
                    Sync Vault Now
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--color-subtext0)]">
                    Obsidian Vault Name
                  </label>
                  <input
                    type="text"
                    required
                    value={vaultName}
                    onChange={(e) => setVaultName(e.target.value)}
                    placeholder="MySecondBrain"
                    className="mt-1 w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--color-subtext0)] mb-1">
                    Local Vault Root Path
                  </label>
                  <FolderPickerInput
                    required
                    value={vaultRootPath}
                    onChange={setVaultRootPath}
                    title="Select Obsidian Vault Folder"
                    placeholder="Click Browse... to pick your Obsidian vault folder"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--color-subtext0)]">
                    Project Subfolder (optional)
                  </label>
                  <input
                    type="text"
                    value={projectSubfolder}
                    onChange={(e) => setProjectSubfolder(e.target.value)}
                    placeholder="Projects/MintaAI"
                    className="mt-1 w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 font-mono text-xs text-[var(--color-text)]"
                  />
                </div>
              </div>

              <p className="text-xs text-[var(--color-overlay1)]">
                Security: <code>.obsidian</code>, <code>.git</code>,{" "}
                <code>.env</code>, and private key files are strictly excluded
                from indexing.
              </p>

              <button
                type="submit"
                disabled={vaultBusy || !selectedProjectId}
                className="w-full rounded-lg bg-[var(--color-mauve)] px-4 py-2 text-sm font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
              >
                {vaultBusy ? "Saving..." : "Save Vault Configuration"}
              </button>
            </form>

            {/* Atomic Note Creator */}
            <form
              onSubmit={handleCreateNote}
              className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FilePlus2 className="h-4 w-4 text-[var(--color-teal)]" />
                  <h2 className="text-base font-semibold text-[var(--color-text)]">
                    Write Note to Vault
                  </h2>
                </div>
                <p className="text-xs text-[var(--color-subtext0)]">
                  Optional manual scratchpad for extra ideas, meeting notes, or
                  reference docs. Specs created in AI Planner are already saved
                  to your Obsidian Vault automatically—you don&apos;t need to
                  fill this unless you want an extra custom note.
                </p>
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title (e.g., Auth Architecture)"
                  className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
                />
                <input
                  type="text"
                  required
                  value={notePath}
                  onChange={(e) => setNotePath(e.target.value)}
                  placeholder="Relative path (e.g., Architecture/auth.md)"
                  className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 font-mono text-xs text-[var(--color-text)]"
                />
                <input
                  type="text"
                  value={noteTags}
                  onChange={(e) => setNoteTags(e.target.value)}
                  placeholder="Tags (comma-separated, e.g., auth, adr)"
                  className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
                />
                <textarea
                  required
                  rows={5}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Markdown body (supports [[wikilinks]] and #tags)..."
                  className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 font-mono text-xs text-[var(--color-text)]"
                />
              </div>

              <button
                type="submit"
                disabled={creatingNote || !mapping}
                className="w-full rounded-lg bg-[var(--color-teal)] px-4 py-2 text-sm font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
              >
                {creatingNote ? "Writing..." : "Create & Index Note"}
              </button>
            </form>
          </div>

          {/* Indexed Notes List */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[var(--color-text)]">
                  Indexed Vault Notes ({notes.length})
                </h2>
                {mapping?.lastSyncedAt && (
                  <span className="text-xs text-[var(--color-subtext0)]">
                    Last synced:{" "}
                    {new Date(mapping.lastSyncedAt).toLocaleString()}
                  </span>
                )}
              </div>

              {notes.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--color-surface1)] p-8 text-center">
                  <BookOpen className="mx-auto h-8 w-8 text-[var(--color-overlay0)]" />
                  <p className="mt-2 text-sm text-[var(--color-subtext0)]">
                    No notes indexed yet. Configure a vault mapping and run Sync
                    Vault Now.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notes.map((note) => {
                    const tags = safeParseArray(note.tagsJson);
                    const links = safeParseArray(note.wikilinksJson);
                    return (
                      <div
                        key={note.id}
                        className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-[var(--color-text)]">
                              {note.title}
                            </h3>
                            <p className="font-mono text-xs text-[var(--color-subtext0)]">
                              {note.relativePath}
                            </p>
                          </div>
                          {mapping && (
                            <a
                              href={`obsidian://open?vault=${encodeURIComponent(mapping.vaultName)}&file=${encodeURIComponent(mapping.projectSubfolder ? `${mapping.projectSubfolder}/${note.relativePath}` : note.relativePath)}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--color-surface1)] px-2.5 py-1 text-xs text-[var(--color-lavender)] hover:bg-[var(--color-surface0)]"
                            >
                              Open
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs text-[var(--color-subtext1)]">
                          {note.contentMd}
                        </p>
                        {(tags.length > 0 || links.length > 0) && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] text-[var(--color-mauve)]"
                              >
                                #{tag}
                              </span>
                            ))}
                            {links.map((link) => (
                              <span
                                key={link}
                                className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] text-[var(--color-sapphire)]"
                              >
                                [[{link}]]
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FTS5 SEARCH */}
      {activeTab === "search" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-3 rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-overlay1)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search indexed Markdown notes, tags, or concepts..."
                className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] py-2 pl-9 pr-3 text-sm text-[var(--color-text)]"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--color-subtext1)]">
              <input
                type="checkbox"
                checked={searchScopeAll}
                onChange={(e) => setSearchScopeAll(e.target.checked)}
                className="rounded border-[var(--color-surface1)]"
              />
              All projects
            </label>
            <button
              type="submit"
              disabled={searching}
              className="rounded-lg bg-[var(--color-mauve)] px-5 py-2 text-sm font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              {searching ? "Searching..." : "Search FTS5"}
            </button>
          </form>

          {hasSearched && searchResults.length === 0 && (
            <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
              No matching notes found in the SQLite FTS5 index.
            </div>
          )}

          <div className="space-y-3">
            {searchResults.map((hit) => (
              <div
                key={hit.noteId}
                className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--color-text)]">
                      {hit.title}
                    </h3>
                    <p className="font-mono text-xs text-[var(--color-subtext0)]">
                      {hit.relativePath}
                    </p>
                  </div>
                  {hit.obsidianUri?.startsWith("obsidian://") && (
                    <a
                      href={hit.obsidianUri}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--color-surface1)] px-2.5 py-1 text-xs text-[var(--color-lavender)] hover:bg-[var(--color-surface0)]"
                    >
                      Open in Obsidian
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--color-subtext1)]">
                  {hit.snippet}
                </p>
                {hit.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {hit.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] text-[var(--color-mauve)]"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PERSISTENT MEMORY */}
      {activeTab === "memory" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateMemory}
            className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4 lg:col-span-5"
          >
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Record Persistent Memory
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--color-subtext0)]">
                  Category
                </label>
                <select
                  value={memCategory}
                  onChange={(e) =>
                    setMemCategory(e.target.value as MemoryCategory)
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
                >
                  {MEMORY_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                value={memTitle}
                onChange={(e) => setMemTitle(e.target.value)}
                placeholder="Memory title"
                className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
              <textarea
                required
                rows={4}
                value={memContent}
                onChange={(e) => setMemContent(e.target.value)}
                placeholder="Verified project fact, rule, convention, or known issue..."
                className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
              <input
                type="text"
                value={memProvenance}
                onChange={(e) => setMemProvenance(e.target.value)}
                placeholder="Provenance (e.g., manual, adr-001, session)"
                className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs text-[var(--color-text)]"
              />
            </div>
            <button
              type="submit"
              disabled={memSaving}
              className="w-full rounded-lg bg-[var(--color-mauve)] px-4 py-2 text-sm font-medium text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
            >
              {memSaving ? "Saving..." : "Save Memory Item"}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                Memory Ledger ({filteredMemories.length})
              </h2>
              <select
                value={memoryCategoryFilter}
                onChange={(e) => setMemoryCategoryFilter(e.target.value)}
                className="rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-1.5 text-xs text-[var(--color-text)]"
              >
                <option value="">All 9 categories</option>
                {MEMORY_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            {filteredMemories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
                No persistent memory records yet.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMemories.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[var(--color-surface0)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-lavender)]">
                            {item.category}
                          </span>
                          <span className="text-xs text-[var(--color-overlay1)]">
                            via {item.provenance}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-semibold text-[var(--color-text)]">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Verification status"
                          value={item.verificationStatus}
                          onChange={(e) =>
                            handleUpdateMemoryStatus(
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
                          onClick={() => handleDeleteMemory(item.id)}
                          className="rounded p-1.5 text-[var(--color-overlay1)] hover:bg-[var(--color-surface0)] hover:text-[var(--color-red)]"
                          title="Delete memory"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs text-[var(--color-subtext1)]">
                      {item.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

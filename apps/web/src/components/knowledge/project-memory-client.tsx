"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Cpu, Trash2 } from "lucide-react";
import type {
  MemoryCategory,
  MemoryItem,
  MemoryVerificationStatus,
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
    try {
      const res = await fetch(`/api/memory/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationStatus }),
      });
      const json = await res.json();
      if (res.ok) {
        setMemories((prev) => prev.map((m) => (m.id === id ? json.memory : m)));
      }
    } catch {
      setErrorMsg("Failed to update status.");
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/memory/${id}`, { method: "DELETE" });
      if (res.ok) {
        setMemories((prev) => prev.filter((m) => m.id !== id));
      }
    } catch {
      setErrorMsg("Failed to delete memory.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
            {projectName} — Persistent Memory
          </h1>
          <p className="mt-1 text-sm text-[var(--color-subtext0)]">
            Structured conventions, decisions, known issues, and verification
            patterns scoped to this project.
          </p>
        </div>
        <Link
          href="/knowledge"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3 py-2 text-xs font-medium text-[var(--color-lavender)] hover:bg-[var(--color-surface1)]"
        >
          Open Obsidian &amp; FTS5 Hub
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-[var(--color-red)]/40 bg-[var(--color-red)]/10 px-4 py-3 text-sm text-[var(--color-red)]">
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
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
          />

          <textarea
            required
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Details, rationale, or rule..."
            className="w-full rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-sm text-[var(--color-text)]"
          />

          <input
            type="text"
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
          {memories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-surface1)] p-8 text-center text-sm text-[var(--color-subtext0)]">
              No memory entries recorded for {projectName} yet.
            </div>
          ) : (
            memories.map((item) => (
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
                      onClick={() => handleDelete(item.id)}
                      className="rounded p-1.5 text-[var(--color-overlay1)] hover:bg-[var(--color-surface0)] hover:text-[var(--color-red)]"
                    >
                      <Trash2 className="h-4 w-4" />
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

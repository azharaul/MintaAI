"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
} from "lucide-react";
import type {
  AiProviderPublic,
  ChatMessage,
  ChatMode,
  ChatThread,
  PlannerArtifactType,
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
import { Input } from "@/components/ui/input";
import { SafeMarkdownPreview } from "@/components/ui/markdown-preview";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import type { SpecChecklistSummary } from "@/components/planner/document-checklist";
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

  // Project Chat Workspace state
  const [threads, setThreads] = React.useState<ChatThread[]>(initialThreads);
  const [activeThreadId, setActiveThreadId] = React.useState<string | null>(
    initialThreads[0]?.id ?? null,
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [chatMode, setChatMode] = React.useState<ChatMode>("plan");
  const [chatInput, setChatInput] = React.useState("");
  const [sendingChat, setSendingChat] = React.useState(false);
  const [creatingThread, setCreatingThread] = React.useState(false);
  const [threadSearch, setThreadSearch] = React.useState("");
  const [threadScope, setThreadScope] = React.useState<"project" | "all">(
    "all",
  );
  const [copiedTranscript, setCopiedTranscript] = React.useState(false);
  const [chatError, setChatError] = React.useState<string | null>(null);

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

  React.useEffect(() => {
    if (activeTab !== "chat" || !activeThreadId) return;
    let cancelled = false;
    fetch(`/api/chat/threads/${activeThreadId}/messages`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: ChatMessage[] } | null) => {
        if (!cancelled && Array.isArray(data?.messages)) {
          setMessages(data.messages);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeTab, activeThreadId]);

  const projectThreadCount = React.useMemo(
    () =>
      projectId ? threads.filter((t) => t.projectId === projectId).length : 0,
    [threads, projectId],
  );

  const filteredThreads = React.useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    return threads.filter((t) => {
      if (threadScope === "project" && projectId && t.projectId !== projectId) {
        return false;
      }
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) || t.mode.toLowerCase().includes(q)
      );
    });
  }, [threads, threadSearch, threadScope, projectId]);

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

  async function handleCreateThread() {
    setCreatingThread(true);
    setChatError(null);
    try {
      const res = await fetch("/api/chat/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: projectId || null,
          providerId: providerId || null,
          title: `${chatMode.toUpperCase()} Discussion`,
          mode: chatMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.message ?? "Failed to create thread");
        return;
      }
      if (!data?.thread) {
        setChatError("Unexpected response while creating thread");
        return;
      }
      setThreads((prev) => [data.thread, ...prev]);
      setActiveThreadId(data.thread.id);
      setMessages([]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Failed to create thread",
      );
    } finally {
      setCreatingThread(false);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThreadId || !chatInput.trim()) return;
    setSendingChat(true);
    setChatError(null);
    try {
      const res = await fetch(`/api/chat/threads/${activeThreadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: chatInput.trim(),
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.message ?? "Failed to send message");
        return;
      }
      const payload = (
        data && typeof data === "object" && "result" in data && data.result
          ? data.result
          : data
      ) as {
        userMessage?: ChatMessage;
        assistantMessage?: ChatMessage;
      } | null;
      const appended = [payload?.userMessage, payload?.assistantMessage].filter(
        (msg): msg is ChatMessage =>
          Boolean(
            msg && typeof msg.id === "string" && typeof msg.role === "string",
          ),
      );

      setChatInput("");
      if (appended.length > 0) {
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const fresh = appended.filter((m) => !seen.has(m.id));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
      } else {
        const refreshRes = await fetch(
          `/api/chat/threads/${activeThreadId}/messages`,
          { cache: "no-store" },
        );
        if (refreshRes.ok) {
          const refreshed = (await refreshRes.json()) as {
            messages?: ChatMessage[];
          };
          if (Array.isArray(refreshed.messages)) {
            setMessages(refreshed.messages);
          }
        }
      }
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Failed to send message",
      );
    } finally {
      setSendingChat(false);
    }
  }

  function buildTranscriptMarkdown(): string {
    const activeThread = threads.find((t) => t.id === activeThreadId);
    const header = `# ${activeThread?.title ?? "Chat Transcript"}\n\n`;
    return (
      header +
      messages
        .map((m) => `### ${m.role.toUpperCase()}\n\n${m.content}\n`)
        .join("\n")
    );
  }

  async function handleCopyTranscript() {
    try {
      await navigator.clipboard.writeText(buildTranscriptMarkdown());
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  function handleDownloadTranscript() {
    const blob = new Blob([buildTranscriptMarkdown()], {
      type: "text/markdown",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chat-${activeThreadId ?? "transcript"}.md`;
    a.click();
    URL.revokeObjectURL(url);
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
            {threads.length > 0 ? (
              <span className="rounded-full bg-[var(--surface-0)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--text-subtext)]">
                {threads.length}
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
        /* Secondary Freeform Discussion Tab */
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-4 py-2.5">
            <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
              <span className="font-medium text-[var(--text-primary)]">
                Mode Diskusi Bebas:
              </span>{" "}
              Cocok untuk brainstorm, riset teknis, atau review tanpa mengubah
              spesifikasi. Ingin menyusun atau merevisi dokumen proyek?
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setActiveTab("planner")}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke AI Planner
            </Button>
          </div>
          {chatError ? (
            <ErrorState title="Chat error" message={chatError} />
          ) : null}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Chat Threads</CardTitle>
                <CardDescription>
                  Sesi diskusi tersimpan lokal (SQLite)
                  {selectedProjectName
                    ? ` · Proyek aktif: ${selectedProjectName}`
                    : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {projectId ? (
                  <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setThreadScope("project")}
                      className={`flex-1 rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium transition-colors ${
                        threadScope === "project"
                          ? "bg-[var(--surface-1)] text-[var(--text-primary)]"
                          : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Proyek ini ({projectThreadCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setThreadScope("all")}
                      className={`flex-1 rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium transition-colors ${
                        threadScope === "all"
                          ? "bg-[var(--surface-1)] text-[var(--text-primary)]"
                          : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Semua ({threads.length})
                    </button>
                  </div>
                ) : null}
                <div className="flex gap-2">
                  <select
                    aria-label="Chat mode"
                    value={chatMode}
                    onChange={(e) => setChatMode(e.target.value as ChatMode)}
                    className="h-8 flex-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-2 text-[length:var(--text-xs)] text-[var(--text-primary)]"
                  >
                    <option value="plan">plan</option>
                    <option value="brainstorm">brainstorm</option>
                    <option value="requirements">requirements</option>
                    <option value="architecture">architecture</option>
                    <option value="research">research</option>
                    <option value="review">review</option>
                    <option value="general">general</option>
                  </select>
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={creatingThread}
                    onClick={handleCreateThread}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    New
                  </Button>
                </div>

                {threads.length > 0 ? (
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-overlay)]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={threadSearch}
                      onChange={(e) => setThreadSearch(e.target.value)}
                      placeholder="Filter threads..."
                      className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] py-1.5 pl-8 pr-2.5 text-[length:var(--text-xs)] text-[var(--text-primary)] placeholder:text-[var(--text-overlay)]"
                    />
                  </div>
                ) : null}

                {threads.length === 0 ? (
                  <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                    Start a new thread to discuss ideas or architecture with
                    your configured AI provider.
                  </p>
                ) : filteredThreads.length === 0 ? (
                  <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                    No threads match &ldquo;{threadSearch}&rdquo;.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {filteredThreads.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveThreadId(t.id)}
                        className={`flex flex-col items-start rounded-[var(--radius-md)] border px-3 py-2 text-left transition-colors ${
                          activeThreadId === t.id
                            ? "border-[var(--accent-primary)] bg-[var(--surface-0)]"
                            : "border-[var(--surface-0)] bg-[var(--bg-base)] hover:bg-[var(--surface-0)]"
                        }`}
                      >
                        <span className="truncate text-[length:var(--text-xs)] font-medium text-[var(--text-primary)]">
                          {t.title}
                        </span>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <Badge variant="outline">{t.mode}</Badge>
                          {threadScope === "all" &&
                          t.projectId &&
                          projectNameById.get(t.projectId) ? (
                            <span className="truncate text-[10px] text-[var(--text-muted)]">
                              {projectNameById.get(t.projectId)}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="flex flex-col lg:col-span-2">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Conversation</CardTitle>
                    <CardDescription>
                      Messages and context attributions are persisted locally in
                      SQLite.
                    </CardDescription>
                  </div>
                  {messages.length > 0 ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCopyTranscript}
                      >
                        {copiedTranscript ? (
                          <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedTranscript ? "Copied" : "Copy MD"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDownloadTranscript}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export .md
                      </Button>
                    </div>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {!activeThreadId ? (
                  <p className="py-8 text-center text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                    Select or create a chat thread on the left.
                  </p>
                ) : (
                  <>
                    <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] p-3.5">
                      {messages.length === 0 ? (
                        <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                          No messages yet. Ask a question or describe what you
                          want to plan.
                        </p>
                      ) : (
                        messages.map((m) => (
                          <div
                            key={m.id}
                            className={`rounded-[var(--radius-md)] border px-3.5 py-2.5 text-[length:var(--text-sm)] ${
                              m.role === "user"
                                ? "border-[var(--surface-1)] bg-[var(--surface-0)]"
                                : "border-[var(--surface-0)] bg-[var(--bg-mantle)]"
                            }`}
                          >
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <Badge
                                variant={m.role === "user" ? "info" : "primary"}
                              >
                                {m.role}
                              </Badge>
                              {m.modelUsed ? (
                                <span className="font-mono text-[11px] text-[var(--text-subtext)]">
                                  {m.modelUsed}
                                </span>
                              ) : null}
                            </div>
                            {m.role === "assistant" ? (
                              <SafeMarkdownPreview content={m.content} />
                            ) : (
                              <pre className="whitespace-pre-wrap font-sans text-[length:var(--text-sm)] text-[var(--text-primary)]">
                                {m.content}
                              </pre>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    <form onSubmit={handleSendChat} className="flex gap-2">
                      <Input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Write a message..."
                        disabled={providers.length === 0}
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        disabled={providers.length === 0}
                        isLoading={sendingChat}
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        Send
                      </Button>
                    </form>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

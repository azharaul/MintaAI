"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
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
  PlanDraftResult,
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
import { EmptyState, ErrorState } from "@/components/ui/state-views";

interface ProjectOption {
  id: string;
  name: string;
  slug: string;
  hasWorkspacePath: boolean;
}

export function PlannerClient({
  projects,
  providers,
  initialThreads,
}: {
  projects: ProjectOption[];
  providers: AiProviderPublic[];
  initialThreads: ChatThread[];
}) {
  const [activeTab, setActiveTab] = React.useState<"planner" | "chat">(
    "planner",
  );
  const [error, setError] = React.useState<string | null>(null);

  // Planner state
  const [projectId, setProjectId] = React.useState(projects[0]?.id ?? "");
  const [providerId, setProviderId] = React.useState(
    providers.find((p) => p.isDefault)?.id ?? providers[0]?.id ?? "",
  );
  const [artifactType, setArtifactType] =
    React.useState<PlannerArtifactType>("prd");
  const [ideaPrompt, setIdeaPrompt] = React.useState("");
  const [constraints, setConstraints] = React.useState("");
  const [generating, setGenerating] = React.useState(false);
  const [draft, setDraft] = React.useState<PlanDraftResult | null>(null);
  const [draftTitle, setDraftTitle] = React.useState("");
  const [draftContent, setDraftContent] = React.useState("");
  const [exportToWorkspace, setExportToWorkspace] = React.useState(false);
  const [approving, setApproving] = React.useState(false);
  const [approvedNotice, setApprovedNotice] = React.useState<string | null>(
    null,
  );

  // Chat workspace state
  const [threads, setThreads] = React.useState<ChatThread[]>(initialThreads);
  const [activeThreadId, setActiveThreadId] = React.useState<string | null>(
    initialThreads[0]?.id ?? null,
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [chatMode, setChatMode] = React.useState<ChatMode>("plan");
  const [chatInput, setChatInput] = React.useState("");
  const [sendingChat, setSendingChat] = React.useState(false);
  const [creatingThread, setCreatingThread] = React.useState(false);

  const selectedProject = projects.find((p) => p.id === projectId);

  React.useEffect(() => {
    if (activeTab !== "chat" || !activeThreadId) return;
    let cancelled = false;
    fetch(`/api/chat/threads/${activeThreadId}/messages`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages: ChatMessage[] } | null) => {
        if (!cancelled && data) {
          setMessages(data.messages);
        }
      })
      .catch(() => {
        // Ignore transient fetch errors on thread switch
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, activeThreadId]);

  async function handleGenerateDraft(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setApprovedNotice(null);
    try {
      const res = await fetch("/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          artifactType,
          ideaPrompt: ideaPrompt.trim(),
          constraints: constraints.trim() || undefined,
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to generate draft");
        return;
      }
      const nextDraft = data.draft as PlanDraftResult;
      setDraft(nextDraft);
      setDraftTitle(nextDraft.suggestedTitle);
      setDraftContent(nextDraft.contentMd);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate draft");
    } finally {
      setGenerating(false);
    }
  }

  async function handleApproveDraft() {
    if (!draft || !projectId) return;
    setApproving(true);
    setError(null);
    try {
      const res = await fetch("/api/planner/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          docType: draft.artifactType,
          title: draftTitle.trim(),
          contentMd: draftContent,
          approveImmediately: true,
          exportToWorkspace,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to approve specification");
        return;
      }
      setApprovedNotice(
        `Saved & approved "${data.specification.title}" (v${data.specification.version})`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve draft");
    } finally {
      setApproving(false);
    }
  }

  async function handleCreateThread() {
    setCreatingThread(true);
    setError(null);
    try {
      const res = await fetch("/api/chat/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: projectId || null,
          providerId: providerId || null,
          mode: chatMode,
          title: `${chatMode} — ${selectedProject?.name ?? "Workspace"}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to create thread");
        return;
      }
      const created = data.thread as ChatThread;
      setThreads((prev) => [created, ...prev]);
      setActiveThreadId(created.id);
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create thread");
    } finally {
      setCreatingThread(false);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThreadId || !chatInput.trim()) return;
    setSendingChat(true);
    setError(null);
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
        setError(data.message ?? "Failed to send message");
        return;
      }
      setChatInput("");
      setMessages((prev) => [
        ...prev,
        data.userMessage as ChatMessage,
        data.assistantMessage as ChatMessage,
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSendingChat(false);
    }
  }

  const [copiedDraft, setCopiedDraft] = React.useState(false);
  const [copiedTranscript, setCopiedTranscript] = React.useState(false);
  const [threadSearch, setThreadSearch] = React.useState("");

  const filteredThreads = React.useMemo(() => {
    const needle = threadSearch.trim().toLowerCase();
    if (!needle) return threads;
    return threads.filter((t) =>
      `${t.title} ${t.mode}`.toLowerCase().includes(needle),
    );
  }, [threads, threadSearch]);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  async function handleCopyDraft() {
    if (!draftContent) return;
    try {
      await navigator.clipboard.writeText(draftContent);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  function handleDownloadDraft() {
    if (!draftContent) return;
    const slug = (draftTitle || artifactType)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const blob = new Blob([draftContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slug || artifactType}-draft.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function buildTranscriptMd() {
    const header = `# ${activeThread?.title ?? "MintaAI Chat Transcript"}\n\n`;
    return (
      header +
      messages
        .map(
          (m) =>
            `## ${m.role === "user" ? "User" : `Assistant${m.modelUsed ? ` (${m.modelUsed})` : ""}`}\n\n${m.content}\n`,
        )
        .join("\n")
    );
  }

  async function handleCopyTranscript() {
    if (messages.length === 0) return;
    try {
      await navigator.clipboard.writeText(buildTranscriptMd());
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  function handleDownloadTranscript() {
    if (messages.length === 0) return;
    const slug = (activeThread?.title ?? "chat-transcript")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const blob = new Blob([buildTranscriptMd()], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slug || "chat-transcript"}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
            AI Product Planner &amp; Chat
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
            Generate structured PRDs, requirements, architecture, and roadmaps
            with human approval before saving.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "planner" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab("planner")}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Product Planner
          </Button>
          <Button
            variant={activeTab === "chat" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab("chat")}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            AI Chat ({threads.length})
          </Button>
        </div>
      </div>

      {providers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="text-[length:var(--text-sm)] font-medium text-[var(--text-primary)]">
                No AI provider configured
              </p>
              <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                Add an OpenAI-compatible provider (Ollama, LM Studio,
                OpenRouter, or OpenAI) in Settings to run live AI generations.
              </p>
            </div>
            <Link href="/settings">
              <Button variant="primary" size="sm">
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                Configure Provider
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {error ? <ErrorState title="Planner error" message={error} /> : null}

      {activeTab === "planner" ? (
        projects.length === 0 ? (
          <EmptyState
            title="Create a project first"
            description="The AI Product Planner binds generated PRDs, architecture specs, and roadmaps to a registered project."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Generate Specification Draft</CardTitle>
                <CardDescription>
                  Drafts are previewed first and never silently overwrite
                  approved specifications.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleGenerateDraft}
                  className="flex flex-col gap-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                        Project
                      </span>
                      <select
                        value={projectId}
                        onChange={(e) => setProjectId(e.target.value)}
                        className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] text-[var(--text-primary)]"
                      >
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                        Artifact Type
                      </span>
                      <select
                        value={artifactType}
                        onChange={(e) =>
                          setArtifactType(e.target.value as PlannerArtifactType)
                        }
                        className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] text-[var(--text-primary)]"
                      >
                        <option value="prd">PRD</option>
                        <option value="requirements">Requirements</option>
                        <option value="architecture">Architecture</option>
                        <option value="roadmap">Roadmap</option>
                        <option value="tech_spec">Tech Spec</option>
                      </select>
                    </label>
                  </div>

                  {providers.length > 0 ? (
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                        AI Provider
                      </span>
                      <select
                        value={providerId}
                        onChange={(e) => setProviderId(e.target.value)}
                        className="h-9 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-3 text-[length:var(--text-sm)] text-[var(--text-primary)]"
                      >
                        {providers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.defaultModel})
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                      Product Idea &amp; Goals *
                    </span>
                    <textarea
                      required
                      rows={5}
                      value={ideaPrompt}
                      onChange={(e) => setIdeaPrompt(e.target.value)}
                      placeholder="Describe the feature, problem statement, target user, and core requirements..."
                      className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] p-3 text-[length:var(--text-sm)] text-[var(--text-primary)] placeholder:text-[var(--text-subtext)]"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                      Constraints (optional)
                    </span>
                    <Input
                      value={constraints}
                      onChange={(e) => setConstraints(e.target.value)}
                      placeholder="e.g. Local-first SQLite, Windows desktop, zero cloud dependencies"
                    />
                  </label>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={providers.length === 0}
                    isLoading={generating}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Generate Preview Draft
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle>Draft Preview &amp; Approval</CardTitle>
                    <CardDescription>
                      Review or edit the generated Markdown before approving.
                    </CardDescription>
                  </div>
                  {draft ? (
                    <Badge variant="info" className="font-mono">
                      {draft.modelUsed}
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {!draft ? (
                  <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--surface-1)] bg-[var(--bg-base)] p-6 text-center text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                    Generated Markdown draft will appear here for human review
                    and approval.
                  </p>
                ) : (
                  <>
                    <Input
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Specification Title"
                    />
                    <textarea
                      rows={14}
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-3 font-mono text-[length:var(--text-xs)] text-[var(--text-primary)]"
                    />

                    {selectedProject?.hasWorkspacePath ? (
                      <label className="flex items-center gap-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                        <input
                          type="checkbox"
                          checked={exportToWorkspace}
                          onChange={(e) =>
                            setExportToWorkspace(e.target.checked)
                          }
                        />
                        Also export approved Markdown to project&apos;s
                        `docs/mintaai/` folder
                      </label>
                    ) : null}

                    {approvedNotice ? (
                      <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--status-success)] bg-[var(--bg-base)] px-3 py-2 text-[length:var(--text-xs)] text-[var(--status-success)]">
                        <CheckCircle2
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{approvedNotice}</span>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCopyDraft}
                      >
                        {copiedDraft ? (
                          <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedDraft ? "Copied" : "Copy MD"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDownloadDraft}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download .md
                      </Button>
                      <Button
                        variant="primary"
                        size="md"
                        isLoading={approving}
                        onClick={handleApproveDraft}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Approve &amp; Save Specification
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )
      ) : (
        /* AI Chat Workspace Tab */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Chat Threads</CardTitle>
              <CardDescription>
                Project-aware persistent sessions
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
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
                  Start a new thread to discuss ideas or architecture with your
                  configured AI provider.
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
                      <Badge variant="outline" className="mt-1">
                        {t.mode}
                      </Badge>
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
                          <pre className="whitespace-pre-wrap font-sans text-[length:var(--text-sm)] text-[var(--text-primary)]">
                            {m.content}
                          </pre>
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
      )}
    </div>
  );
}

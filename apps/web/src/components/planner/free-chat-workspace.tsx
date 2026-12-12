"use client";

import * as React from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  AiProviderPublic,
  ChatMessage,
  ChatMode,
  ChatThread,
} from "@mintaai/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SafeMarkdownPreview } from "@/components/ui/markdown-preview";
import { ErrorState } from "@/components/ui/state-views";

const MODE_LABELS: Record<ChatMode, string> = {
  plan: "Plan",
  brainstorm: "Brainstorm",
  requirements: "Requirements",
  architecture: "Architecture",
  research: "Research",
  review: "Review",
  general: "General",
};

const MODE_STARTERS: Record<ChatMode, string[]> = {
  brainstorm: [
    "Compare 3 core MVP feature options with their pros and risks.",
    "What are the biggest gaps or risks if real users adopt this idea?",
    "Help split must-have v1 features from what should wait for later.",
  ],
  plan: [
    "Draft a realistic milestone sequence from initial setup to first release.",
    "What minimum acceptance criteria make the core feature ready to test?",
    "Identify technical dependencies that must be resolved first.",
  ],
  requirements: [
    "Turn this feature idea into functional and non-functional requirements.",
    "Which edge cases are commonly missed for this workflow?",
    "Outline the main happy-path and error-path test scenarios for this module.",
  ],
  architecture: [
    "Compare the most maintainable architecture and folder structure options.",
    "How should we design the data schema and state flow to keep things simple?",
    "What performance bottlenecks or security risks should we mitigate early?",
  ],
  research: [
    "Compare popular libraries and approaches for this requirement.",
    "What are the trade-offs between the lightest solution and the most flexible one?",
    "Summarize current best practices for this use case.",
  ],
  review: [
    "Critically review this plan — which parts are still ambiguous?",
    "Look for potential bugs, race conditions, or security gaps in this design.",
    "Which parts look over-engineered and could be simplified?",
  ],
  general: [
    "Help me think through the best approach for this problem.",
    "Explain this concept with a concrete, practical example.",
    "Help me review this technical decision before I start coding.",
  ],
};

interface FreeChatWorkspaceProps {
  threads: ChatThread[];
  onThreadsChange: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  projectId: string;
  selectedProjectName: string | null;
  projectNameById: Map<string, string>;
  providers: AiProviderPublic[];
  providerId: string;
  onBackToPlanner: () => void;
}

export function FreeChatWorkspace({
  threads,
  onThreadsChange,
  projectId,
  selectedProjectName,
  projectNameById,
  providers,
  providerId,
  onBackToPlanner,
}: FreeChatWorkspaceProps) {
  const [statusFilter, setStatusFilter] = React.useState<"active" | "archived">(
    "active",
  );
  const [threadScope, setThreadScope] = React.useState<"project" | "all">(
    "all",
  );
  const [threadSearch, setThreadSearch] = React.useState("");
  const [chatMode, setChatMode] = React.useState<ChatMode>("brainstorm");

  const [activeThreadId, setActiveThreadId] = React.useState<string | null>(
    () => threads.find((t) => !t.archivedAt)?.id ?? threads[0]?.id ?? null,
  );
  const activeThreadIdRef = React.useRef<string | null>(activeThreadId);
  React.useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);
  const [messagesByThread, setMessagesByThread] = React.useState<{
    threadId: string | null;
    items: ChatMessage[];
  }>({ threadId: null, items: [] });

  const messages = React.useMemo(
    () =>
      activeThreadId && messagesByThread.threadId === activeThreadId
        ? messagesByThread.items
        : [],
    [activeThreadId, messagesByThread],
  );
  const loadingMessages =
    Boolean(activeThreadId) && messagesByThread.threadId !== activeThreadId;

  const [chatInput, setChatInput] = React.useState("");
  const [sendingChat, setSendingChat] = React.useState(false);
  const [creatingThread, setCreatingThread] = React.useState(false);
  const [mutatingThreadId, setMutatingThreadId] = React.useState<string | null>(
    null,
  );
  const [confirmDeleteThreadId, setConfirmDeleteThreadId] = React.useState<
    string | null
  >(null);

  // Thread inline rename state
  const [renamingThreadId, setRenamingThreadId] = React.useState<string | null>(
    null,
  );
  const [renameSurface, setRenameSurface] = React.useState<
    "sidebar" | "header" | null
  >(null);
  const [renameDraft, setRenameDraft] = React.useState("");

  // Thread three-dots popover menu state (fixed coords so overflow-y-auto never clips it)
  const [threadMenu, setThreadMenu] = React.useState<{
    threadId: string;
    surface: "sidebar" | "header";
    top: number;
    left: number;
  } | null>(null);
  const threadMenuRef = React.useRef<HTMLDivElement | null>(null);

  // Edit & regenerate user prompt state
  const [editingMessageId, setEditingMessageId] = React.useState<string | null>(
    null,
  );
  const [editDraft, setEditDraft] = React.useState("");
  const [regeneratingMessageId, setRegeneratingMessageId] = React.useState<
    string | null
  >(null);

  // Copy feedback
  const [copiedTranscript, setCopiedTranscript] = React.useState(false);
  const [copiedMessageId, setCopiedMessageId] = React.useState<string | null>(
    null,
  );
  const [chatError, setChatError] = React.useState<string | null>(null);

  const composerRef = React.useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  const activeThread = React.useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? null,
    [threads, activeThreadId],
  );

  const activeProvider = React.useMemo(
    () => providers.find((p) => p.id === providerId) ?? providers[0] ?? null,
    [providers, providerId],
  );

  const scopedThreads = React.useMemo(() => {
    if (threadScope === "project" && projectId) {
      return threads.filter((t) => t.projectId === projectId);
    }
    return threads;
  }, [threads, threadScope, projectId]);

  const activeCount = React.useMemo(
    () => scopedThreads.filter((t) => !t.archivedAt).length,
    [scopedThreads],
  );
  const archivedCount = React.useMemo(
    () => scopedThreads.filter((t) => Boolean(t.archivedAt)).length,
    [scopedThreads],
  );

  const projectThreadCount = React.useMemo(
    () =>
      projectId
        ? threads.filter((t) => t.projectId === projectId && !t.archivedAt)
            .length
        : 0,
    [threads, projectId],
  );

  const filteredThreads = React.useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    return scopedThreads.filter((t) => {
      const isArchived = Boolean(t.archivedAt);
      if (statusFilter === "active" && isArchived) return false;
      if (statusFilter === "archived" && !isArchived) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) || t.mode.toLowerCase().includes(q)
      );
    });
  }, [scopedThreads, statusFilter, threadSearch]);

  // Fetch messages when active thread changes
  React.useEffect(() => {
    if (!activeThreadId) {
      return;
    }
    let cancelled = false;
    fetch(`/api/chat/threads/${activeThreadId}/messages`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: ChatMessage[] } | null) => {
        if (!cancelled) {
          setMessagesByThread({
            threadId: activeThreadId,
            items: Array.isArray(data?.messages) ? data.messages : [],
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessagesByThread({ threadId: activeThreadId, items: [] });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeThreadId]);

  // Auto-resize multiline composer textarea
  React.useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 56), 192)}px`;
  }, [chatInput]);

  // Scroll to bottom when messages update or while generating
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages.length, sendingChat, regeneratingMessageId]);

  // Close three-dots menu on outside click, Escape, scroll, or resize
  React.useEffect(() => {
    if (!threadMenu) return;
    function handlePointerDown(e: MouseEvent) {
      if (
        threadMenuRef.current &&
        !threadMenuRef.current.contains(e.target as Node)
      ) {
        setThreadMenu(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setThreadMenu(null);
      }
    }
    function handleClose() {
      setThreadMenu(null);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleClose);
    window.addEventListener("scroll", handleClose, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleClose);
      window.removeEventListener("scroll", handleClose, true);
    };
  }, [threadMenu]);

  function openThreadMenu(
    e: React.MouseEvent<HTMLButtonElement>,
    threadId: string,
    surface: "sidebar" | "header",
  ) {
    e.stopPropagation();
    if (threadMenu?.threadId === threadId && threadMenu.surface === surface) {
      setThreadMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 176;
    const menuHeight = 132;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow < menuHeight + 12
        ? Math.max(8, rect.top - menuHeight - 6)
        : rect.bottom + 6;
    const left = Math.min(
      Math.max(8, rect.right - menuWidth),
      window.innerWidth - menuWidth - 8,
    );
    setThreadMenu({ threadId, surface, top, left });
  }

  function startRenamingThread(
    thread: ChatThread,
    surface: "sidebar" | "header",
  ) {
    setThreadMenu(null);
    setConfirmDeleteThreadId(null);
    setRenamingThreadId(thread.id);
    setRenameSurface(surface);
    setRenameDraft(thread.title);
  }

  function selectFallbackThread(
    remaining: ChatThread[],
    preferArchived: boolean,
  ) {
    const match = remaining.find((t) =>
      preferArchived ? Boolean(t.archivedAt) : !t.archivedAt,
    );
    setActiveThreadId(match?.id ?? remaining[0]?.id ?? null);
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
          title: `${MODE_LABELS[chatMode]} Discussion`,
          mode: chatMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.message ?? "Failed to create new thread");
        return;
      }
      if (!data?.thread) {
        setChatError("Invalid response while creating thread");
        return;
      }
      onThreadsChange((prev) => [data.thread, ...prev]);
      setStatusFilter("active");
      setActiveThreadId(data.thread.id);
      setMessagesByThread({ threadId: data.thread.id, items: [] });
      setEditingMessageId(null);
      setEditDraft("");
      setConfirmDeleteThreadId(null);
      setTimeout(() => composerRef.current?.focus(), 50);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Failed to create new thread",
      );
    } finally {
      setCreatingThread(false);
    }
  }

  async function handleToggleArchive(thread: ChatThread) {
    const nextArchived = !thread.archivedAt;
    setMutatingThreadId(thread.id);
    setChatError(null);
    try {
      const res = await fetch(`/api/chat/threads/${thread.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: nextArchived }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.message ?? "Failed to update thread archive status");
        return;
      }
      const updatedThread: ChatThread = data.thread ?? {
        ...thread,
        archivedAt: nextArchived ? new Date().toISOString() : null,
      };
      const nextThreads = threads.map((t) =>
        t.id === thread.id ? updatedThread : t,
      );
      onThreadsChange((prev) =>
        prev.map((t) => (t.id === thread.id ? updatedThread : t)),
      );
      setConfirmDeleteThreadId(null);

      // If archiving active thread while viewing Active tab, jump to next active thread
      if (
        activeThreadIdRef.current === thread.id &&
        nextArchived &&
        statusFilter === "active"
      ) {
        const nextActive = nextThreads.find(
          (t) =>
            !t.archivedAt &&
            (threadScope === "all" || !projectId || t.projectId === projectId),
        );
        setActiveThreadId(nextActive?.id ?? null);
      } else if (!nextArchived && statusFilter === "archived") {
        setStatusFilter("active");
        setActiveThreadId(updatedThread.id);
      }
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : "Failed to update thread archive status",
      );
    } finally {
      setMutatingThreadId(null);
    }
  }

  async function handleDeleteThread(threadId: string) {
    setMutatingThreadId(threadId);
    setChatError(null);
    try {
      const res = await fetch(`/api/chat/threads/${threadId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.message ?? "Failed to delete thread");
        return;
      }
      const remaining = threads.filter((t) => t.id !== threadId);
      onThreadsChange((prev) => prev.filter((t) => t.id !== threadId));
      setConfirmDeleteThreadId(null);
      if (activeThreadIdRef.current === threadId) {
        setMessagesByThread({ threadId: null, items: [] });
        selectFallbackThread(remaining, statusFilter === "archived");
      }
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Failed to delete thread",
      );
    } finally {
      setMutatingThreadId(null);
    }
  }

  async function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!renamingThreadId || !renameDraft.trim()) return;
    setMutatingThreadId(renamingThreadId);
    setChatError(null);
    try {
      const res = await fetch(`/api/chat/threads/${renamingThreadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: renameDraft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.message ?? "Failed to rename thread");
        return;
      }
      if (data?.thread) {
        onThreadsChange((prev) =>
          prev.map((t) => (t.id === renamingThreadId ? data.thread : t)),
        );
      }
      setRenamingThreadId(null);
      setRenameSurface(null);
      setRenameDraft("");
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Failed to rename thread",
      );
    } finally {
      setMutatingThreadId(null);
    }
  }

  async function submitNewMessage() {
    if (
      !activeThreadId ||
      !chatInput.trim() ||
      sendingChat ||
      regeneratingMessageId
    ) {
      return;
    }
    if (activeThread?.archivedAt) return;

    const targetThreadId = activeThreadId;
    const text = chatInput.trim();
    setSendingChat(true);
    setChatError(null);
    try {
      const res = await fetch(`/api/chat/threads/${targetThreadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: text,
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (activeThreadIdRef.current === targetThreadId) {
          setChatError(data.message ?? "Failed to send message");
        }
        return;
      }
      const payload = (
        data && typeof data === "object" && "result" in data && data.result
          ? data.result
          : data
      ) as {
        userMessage?: ChatMessage;
        assistantMessage?: ChatMessage;
        thread?: ChatThread;
      } | null;

      const appended = [payload?.userMessage, payload?.assistantMessage].filter(
        (msg): msg is ChatMessage =>
          Boolean(
            msg && typeof msg.id === "string" && typeof msg.role === "string",
          ),
      );

      if (payload?.thread) {
        const updatedThread = payload.thread;
        onThreadsChange((prev) =>
          prev.map((t) => (t.id === updatedThread.id ? updatedThread : t)),
        );
      }

      if (activeThreadIdRef.current !== targetThreadId) {
        return;
      }

      setChatInput("");
      if (appended.length > 0) {
        setMessagesByThread((current) => {
          if (current.threadId !== targetThreadId) return current;
          const seen = new Set(current.items.map((m) => m.id));
          const fresh = appended.filter((m) => !seen.has(m.id));
          return fresh.length > 0
            ? { threadId: targetThreadId, items: [...current.items, ...fresh] }
            : current;
        });
      } else {
        const refreshRes = await fetch(
          `/api/chat/threads/${targetThreadId}/messages`,
          { cache: "no-store" },
        );
        if (refreshRes.ok && activeThreadIdRef.current === targetThreadId) {
          const refreshed = (await refreshRes.json()) as {
            messages?: ChatMessage[];
          };
          if (Array.isArray(refreshed.messages)) {
            setMessagesByThread({
              threadId: targetThreadId,
              items: refreshed.messages,
            });
          }
        }
      }
    } catch (err) {
      if (activeThreadIdRef.current === targetThreadId) {
        setChatError(
          err instanceof Error ? err.message : "Failed to send message",
        );
      }
    } finally {
      setSendingChat(false);
    }
  }

  async function handleEditAndRegenerate(
    messageId: string,
    nextContent: string,
  ) {
    if (
      !activeThreadId ||
      !nextContent.trim() ||
      sendingChat ||
      regeneratingMessageId
    ) {
      return;
    }
    const targetThreadId = activeThreadId;
    setRegeneratingMessageId(messageId);
    setChatError(null);
    try {
      const res = await fetch(
        `/api/chat/threads/${targetThreadId}/messages/${messageId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: nextContent.trim(),
            providerId: providerId || undefined,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        if (activeThreadIdRef.current === targetThreadId) {
          setChatError(data.message ?? "Failed to edit and regenerate reply");
        }
        return;
      }
      if (data?.thread) {
        onThreadsChange((prev) =>
          prev.map((t) => (t.id === data.thread.id ? data.thread : t)),
        );
      }
      if (activeThreadIdRef.current !== targetThreadId) {
        return;
      }
      if (Array.isArray(data?.messages)) {
        setMessagesByThread({
          threadId: targetThreadId,
          items: data.messages,
        });
      } else if (data?.userMessage && data?.assistantMessage) {
        setMessagesByThread((current) => {
          if (current.threadId !== targetThreadId) return current;
          const idx = current.items.findIndex((m) => m.id === messageId);
          const prefix = idx >= 0 ? current.items.slice(0, idx) : current.items;
          return {
            threadId: targetThreadId,
            items: [...prefix, data.userMessage, data.assistantMessage],
          };
        });
      }
      setEditingMessageId(null);
      setEditDraft("");
    } catch (err) {
      if (activeThreadIdRef.current === targetThreadId) {
        setChatError(
          err instanceof Error
            ? err.message
            : "Failed to edit and regenerate reply",
        );
      }
    } finally {
      setRegeneratingMessageId(null);
    }
  }

  function startEditingMessage(msg: ChatMessage) {
    if (sendingChat || regeneratingMessageId || activeThread?.archivedAt)
      return;
    setEditingMessageId(msg.id);
    setEditDraft(msg.content);
    setChatError(null);
  }

  function buildTranscriptMarkdown(): string {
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

  async function handleCopyMessage(msg: ChatMessage) {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedMessageId(msg.id);
      setTimeout(() => setCopiedMessageId(null), 1500);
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

  const isBusy = sendingChat || Boolean(regeneratingMessageId);
  const currentStarters =
    MODE_STARTERS[activeThread?.mode ?? chatMode] ?? MODE_STARTERS.general;

  return (
    <div className="flex flex-col gap-3">
      {/* Compact top info banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-4 py-2">
        <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
          <span className="font-medium text-[var(--text-primary)]">
            Free Chat:
          </span>{" "}
          Brainstorm, research, or review ideas without changing your
          specification documents. You can edit any sent prompt at any time to
          regenerate the reply.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onBackToPlanner}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to AI Planner
        </Button>
      </div>

      {chatError ? <ErrorState title="Chat error" message={chatError} /> : null}

      {/* Full-height split-pane chat workspace */}
      <div className="flex min-h-[580px] flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] lg:h-[calc(100vh-14.5rem)] lg:flex-row">
        {/* Left Sidebar: Threads */}
        <aside className="flex w-full shrink-0 flex-col border-b border-[var(--surface-1)] bg-[var(--bg-mantle)] lg:w-[310px] lg:border-b-0 lg:border-r">
          <div className="flex flex-col gap-2.5 border-b border-[var(--surface-1)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]">
                  Chat Threads
                </h2>
                <p className="truncate text-[11px] text-[var(--text-subtext)]">
                  {selectedProjectName
                    ? `Active project: ${selectedProjectName}`
                    : "Stored locally (SQLite)"}
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-0.5">
                <button
                  type="button"
                  onClick={() => setStatusFilter("active")}
                  className={`rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    statusFilter === "active"
                      ? "bg-[var(--surface-1)] text-[var(--text-primary)]"
                      : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Active ({activeCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("archived")}
                  className={`rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    statusFilter === "archived"
                      ? "bg-[var(--surface-1)] text-[var(--text-primary)]"
                      : "text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Archived ({archivedCount})
                </button>
              </div>
            </div>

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
                  This project ({projectThreadCount})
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
                  All ({threads.length})
                </button>
              </div>
            ) : null}

            {/* New thread bar */}
            <div className="flex gap-1.5">
              <select
                aria-label="Discussion mode"
                value={chatMode}
                onChange={(e) => setChatMode(e.target.value as ChatMode)}
                className="h-8 flex-1 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2 text-[length:var(--text-xs)] text-[var(--text-primary)]"
              >
                <option value="brainstorm">Brainstorm</option>
                <option value="plan">Plan</option>
                <option value="requirements">Requirements</option>
                <option value="architecture">Architecture</option>
                <option value="research">Research</option>
                <option value="review">Review</option>
                <option value="general">General</option>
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
                  placeholder="Search threads..."
                  className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] py-1.5 pl-8 pr-2.5 text-[length:var(--text-xs)] text-[var(--text-primary)] placeholder:text-[var(--text-overlay)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            ) : null}
          </div>

          {/* Thread list */}
          <div className="flex-1 overflow-y-auto p-2.5">
            {filteredThreads.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 px-3 py-8 text-center">
                <MessageSquare
                  className="h-5 w-5 text-[var(--text-overlay)]"
                  aria-hidden="true"
                />
                <p className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
                  {threadSearch.trim()
                    ? `No threads match "${threadSearch.trim()}"`
                    : statusFilter === "archived"
                      ? "No archived threads yet"
                      : "No active threads yet"}
                </p>
                {statusFilter === "active" && !threadSearch.trim() ? (
                  <p className="text-[11px] text-[var(--text-overlay)]">
                    Pick a mode and click <strong>+ New</strong> to start a
                    discussion.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {filteredThreads.map((t) => {
                  const isSelected = activeThreadId === t.id;
                  const isConfirmingDelete = confirmDeleteThreadId === t.id;
                  const isMutating = mutatingThreadId === t.id;
                  const isArchived = Boolean(t.archivedAt);
                  const isMenuOpen =
                    threadMenu?.threadId === t.id &&
                    threadMenu.surface === "sidebar";
                  const isRenamingInSidebar =
                    renamingThreadId === t.id && renameSurface === "sidebar";

                  return (
                    <div
                      key={t.id}
                      className={`group rounded-[var(--radius-md)] border transition-colors ${
                        isSelected
                          ? "border-[var(--accent-primary)] bg-[var(--surface-0)]"
                          : "border-[var(--surface-0)] bg-[var(--bg-base)] hover:border-[var(--surface-1)] hover:bg-[var(--surface-0)]/70"
                      }`}
                    >
                      {isRenamingInSidebar ? (
                        <form
                          onSubmit={handleRenameSubmit}
                          className="flex flex-col gap-1.5 px-2.5 py-2"
                        >
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                setRenamingThreadId(null);
                                setRenameSurface(null);
                                setRenameDraft("");
                              }
                            }}
                            placeholder="Thread title..."
                            className="h-7 w-full rounded-[var(--radius-md)] border border-[var(--accent-primary)] bg-[var(--bg-base)] px-2 text-[length:var(--text-xs)] text-[var(--text-primary)] focus:outline-none"
                          />
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingThreadId(null);
                                setRenameSurface(null);
                                setRenameDraft("");
                              }}
                              className="rounded px-2 py-0.5 text-[11px] text-[var(--text-subtext)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)]"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={!renameDraft.trim() || isMutating}
                              className="rounded bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-medium text-[var(--bg-crust)] hover:opacity-90 disabled:opacity-50"
                            >
                              {isMutating ? "..." : "Save"}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex items-start gap-1.5 px-2.5 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveThreadId(t.id);
                              setEditingMessageId(null);
                              setEditDraft("");
                              setConfirmDeleteThreadId(null);
                              setThreadMenu(null);
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="truncate text-[length:var(--text-xs)] font-medium text-[var(--text-primary)]">
                              {t.title}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              <Badge variant="outline">
                                {MODE_LABELS[t.mode] ?? t.mode}
                              </Badge>
                              {isArchived ? (
                                <Badge variant="warning">Archived</Badge>
                              ) : null}
                              {threadScope === "all" &&
                              t.projectId &&
                              projectNameById.get(t.projectId) ? (
                                <span className="truncate text-[10px] text-[var(--text-muted)]">
                                  {projectNameById.get(t.projectId)}
                                </span>
                              ) : null}
                            </div>
                          </button>

                          {/* Single three-dots menu button */}
                          <button
                            type="button"
                            disabled={isMutating}
                            aria-haspopup="menu"
                            aria-expanded={isMenuOpen}
                            aria-label={`Options for ${t.title}`}
                            title="Thread options"
                            onClick={(e) => openThreadMenu(e, t.id, "sidebar")}
                            className={`shrink-0 rounded p-1 text-[var(--text-subtext)] transition-opacity hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)] disabled:opacity-50 ${
                              isSelected || isMenuOpen || isConfirmingDelete
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100 focus:opacity-100"
                            }`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      {isConfirmingDelete ? (
                        <div className="flex items-center justify-between gap-2 border-t border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-2.5 py-1.5">
                          <span className="text-[11px] font-medium text-[var(--status-error)]">
                            Delete permanently?
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() => setConfirmDeleteThreadId(null)}
                              className="rounded px-2 py-0.5 text-[11px] text-[var(--text-subtext)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() => void handleDeleteThread(t.id)}
                              className="rounded bg-[var(--status-error)] px-2 py-0.5 text-[11px] font-medium text-[var(--bg-crust)] hover:opacity-90 disabled:opacity-50"
                            >
                              {isMutating ? "..." : "Delete"}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right Pane: Conversation + Composer */}
        <section className="flex min-h-0 flex-1 flex-col bg-[var(--bg-base)]">
          {!activeThread ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] text-[var(--accent-primary)]">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="max-w-sm">
                <p className="text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]">
                  Select or create a chat thread
                </p>
                <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  Start a new conversation to explore ideas, compare technical
                  trade-offs, or review plans without affecting your project
                  specs.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                isLoading={creatingThread}
                onClick={handleCreateThread}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New Thread
              </Button>
            </div>
          ) : (
            <>
              {/* Active Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--surface-1)] bg-[var(--bg-mantle)]/60 px-4 py-2.5 sm:px-5">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {renamingThreadId === activeThread.id &&
                  renameSurface === "header" ? (
                    <form
                      onSubmit={handleRenameSubmit}
                      className="flex flex-1 items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            setRenamingThreadId(null);
                            setRenameSurface(null);
                            setRenameDraft("");
                          }
                        }}
                        className="h-7 flex-1 rounded-[var(--radius-md)] border border-[var(--accent-primary)] bg-[var(--bg-base)] px-2.5 text-[length:var(--text-xs)] text-[var(--text-primary)] focus:outline-none"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        variant="primary"
                        disabled={!renameDraft.trim()}
                        isLoading={mutatingThreadId === activeThread.id}
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setRenamingThreadId(null);
                          setRenameSurface(null);
                          setRenameDraft("");
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </form>
                  ) : (
                    <>
                      <h3 className="truncate text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]">
                        {activeThread.title}
                      </h3>
                      <Badge variant="outline">
                        {MODE_LABELS[activeThread.mode] ?? activeThread.mode}
                      </Badge>
                      {activeThread.archivedAt ? (
                        <Badge variant="warning">Archived</Badge>
                      ) : null}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {messages.length > 0 ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCopyTranscript}
                        title="Copy full conversation as Markdown"
                      >
                        {copiedTranscript ? (
                          <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden sm:inline">
                          {copiedTranscript ? "Copied" : "Copy MD"}
                        </span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDownloadTranscript}
                        title="Download .md transcript"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Export</span>
                      </Button>
                    </>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={mutatingThreadId === activeThread.id}
                    aria-haspopup="menu"
                    aria-expanded={
                      threadMenu?.threadId === activeThread.id &&
                      threadMenu.surface === "header"
                    }
                    aria-label="Thread options"
                    title="Thread options (Rename, Archive, Delete)"
                    onClick={(e) =>
                      openThreadMenu(e, activeThread.id, "header")
                    }
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Inline delete confirmation bar when triggered from header */}
              {confirmDeleteThreadId === activeThread.id ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 py-2 sm:px-5">
                  <span className="text-[length:var(--text-xs)] font-medium text-[var(--status-error)]">
                    Permanently delete thread &ldquo;{activeThread.title}&rdquo;
                    and all of its messages?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={mutatingThreadId === activeThread.id}
                      onClick={() => setConfirmDeleteThreadId(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      isLoading={mutatingThreadId === activeThread.id}
                      onClick={() => void handleDeleteThread(activeThread.id)}
                    >
                      Delete Permanently
                    </Button>
                  </div>
                </div>
              ) : null}

              {/* Scrollable Messages Area */}
              <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
                {loadingMessages ? (
                  <div className="flex h-full items-center justify-center gap-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading conversation...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center gap-4 py-6 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] text-[var(--accent-primary)]">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]">
                        Start a discussion ({MODE_LABELS[activeThread.mode]})
                      </p>
                      <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                        Ask a quick question or write a detailed prompt below.
                        You can always edit a sent prompt to regenerate the
                        response.
                      </p>
                    </div>
                    {!activeThread.archivedAt ? (
                      <div className="flex w-full flex-col gap-2">
                        {currentStarters.map((starter) => (
                          <button
                            key={starter}
                            type="button"
                            onClick={() => {
                              setChatInput(starter);
                              composerRef.current?.focus();
                            }}
                            className="rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-3.5 py-2.5 text-left text-[length:var(--text-xs)] text-[var(--text-subtext)] transition-colors hover:border-[var(--accent-primary)]/60 hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]"
                          >
                            {starter}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="mx-auto flex max-w-3xl flex-col gap-4">
                    {messages.map((m, idx) => {
                      const isUser = m.role === "user";
                      const isEditing = editingMessageId === m.id;
                      const isRegeneratingThis = regeneratingMessageId === m.id;
                      const hasSubsequentMessages = idx < messages.length - 1;
                      const isLatestAssistant =
                        !isUser && idx === messages.length - 1;
                      const prevUserMessage =
                        isLatestAssistant &&
                        idx > 0 &&
                        messages[idx - 1]?.role === "user"
                          ? messages[idx - 1]
                          : null;

                      if (isUser) {
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${
                              isEditing ? "items-stretch" : "items-end"
                            }`}
                          >
                            {isEditing ? (
                              <div className="w-full rounded-2xl border border-[var(--accent-primary)] bg-[var(--bg-mantle)] p-3.5 shadow-sm">
                                <div className="mb-2 flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-primary)]">
                                    Edit Prompt & Regenerate
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setEditingMessageId(null);
                                      setEditDraft("");
                                    }}
                                    className="rounded p-1 text-[var(--text-subtext)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)]"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <textarea
                                  value={editDraft}
                                  onChange={(e) => setEditDraft(e.target.value)}
                                  rows={4}
                                  autoFocus
                                  disabled={isBusy}
                                  onKeyDown={(e) => {
                                    if (e.key === "Escape" && !isBusy) {
                                      setEditingMessageId(null);
                                      setEditDraft("");
                                    } else if (
                                      (e.metaKey || e.ctrlKey) &&
                                      e.key === "Enter" &&
                                      editDraft.trim()
                                    ) {
                                      e.preventDefault();
                                      void handleEditAndRegenerate(
                                        m.id,
                                        editDraft,
                                      );
                                    }
                                  }}
                                  className="w-full resize-y rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] p-3 font-sans text-[length:var(--text-sm)] leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                                />
                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] text-[var(--text-subtext)]">
                                    {hasSubsequentMessages
                                      ? "Replies after this message will be replaced with a new response."
                                      : "Press Ctrl+Enter to save & regenerate."}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      disabled={isBusy}
                                      onClick={() => {
                                        setEditingMessageId(null);
                                        setEditDraft("");
                                      }}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="primary"
                                      size="sm"
                                      disabled={!editDraft.trim() || isBusy}
                                      isLoading={isRegeneratingThis}
                                      onClick={() =>
                                        void handleEditAndRegenerate(
                                          m.id,
                                          editDraft,
                                        )
                                      }
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" />
                                      Save & Regenerate
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="group flex max-w-[85%] flex-col items-end gap-1">
                                <div className="rounded-2xl rounded-tr-sm border border-[var(--accent-primary)]/30 bg-[var(--surface-0)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--text-primary)]">
                                  <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                                    {m.content}
                                  </pre>
                                </div>
                                <div className="flex items-center gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                                  {!activeThread.archivedAt ? (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => startEditingMessage(m)}
                                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)] disabled:opacity-40"
                                      title="Edit this prompt and regenerate the AI response"
                                    >
                                      <Pencil className="h-3 w-3" />
                                      Edit
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyMessage(m)}
                                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]"
                                    title="Copy message"
                                  >
                                    {copiedMessageId === m.id ? (
                                      <Check className="h-3 w-3 text-[var(--status-success)]" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }

                      // Assistant message
                      return (
                        <div
                          key={m.id}
                          className="group rounded-2xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-4 py-3.5"
                        >
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="primary">AI</Badge>
                              {m.modelUsed ? (
                                <span className="font-mono text-[11px] text-[var(--text-subtext)]">
                                  {m.modelUsed}
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-1">
                              {prevUserMessage && !activeThread.archivedAt ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleEditAndRegenerate(
                                      prevUserMessage.id,
                                      prevUserMessage.content,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)] disabled:opacity-40"
                                  title="Regenerate reply from the last prompt"
                                >
                                  <RotateCcw
                                    className={`h-3 w-3 ${
                                      regeneratingMessageId ===
                                      prevUserMessage.id
                                        ? "animate-spin"
                                        : ""
                                    }`}
                                  />
                                  Regenerate
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => void handleCopyMessage(m)}
                                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]"
                                title="Copy reply"
                              >
                                {copiedMessageId === m.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-[var(--status-success)]" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                          <SafeMarkdownPreview content={m.content} />
                        </div>
                      );
                    })}

                    {isBusy ? (
                      <div className="flex items-center gap-2 rounded-2xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-4 py-3 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
                        <span>
                          {regeneratingMessageId
                            ? "Regenerating AI response..."
                            : "AI is generating a response..."}
                        </span>
                      </div>
                    ) : null}

                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Anchored Bottom Multiline Composer */}
              <div className="border-t border-[var(--surface-1)] bg-[var(--bg-mantle)]/40 px-4 py-3 sm:px-6">
                {activeThread.archivedAt ? (
                  <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-4 py-2.5">
                    <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                      This thread is archived. Restore it first to send new
                      messages or edit prompts.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      isLoading={mutatingThreadId === activeThread.id}
                      onClick={() => void handleToggleArchive(activeThread)}
                    >
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      Restore Thread
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitNewMessage();
                    }}
                    className="mx-auto max-w-3xl rounded-2xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] shadow-xs transition-colors focus-within:border-[var(--accent-primary)] focus-within:ring-1 focus-within:ring-[var(--accent-primary)]/30"
                  >
                    <textarea
                      ref={composerRef}
                      rows={2}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void submitNewMessage();
                        }
                      }}
                      placeholder={
                        providers.length === 0
                          ? "Add an AI provider in Settings first..."
                          : "Write a question or idea here... (Enter to send, Shift+Enter for new line)"
                      }
                      disabled={providers.length === 0 || isBusy}
                      className="block max-h-[192px] min-h-[56px] w-full resize-none bg-transparent px-4 pt-3 pb-1.5 font-sans text-[length:var(--text-sm)] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-overlay)] focus:outline-none disabled:opacity-60"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-overlay)]">
                        <span>Enter to send · Shift+Enter for new line</span>
                        {activeProvider ? (
                          <span className="hidden rounded bg-[var(--surface-0)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-subtext)] sm:inline">
                            {activeProvider.defaultModel}
                          </span>
                        ) : null}
                      </div>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={
                          providers.length === 0 || !chatInput.trim() || isBusy
                        }
                        isLoading={sendingChat}
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Send
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Floating three-dots context menu for threads */}
      {threadMenu
        ? (() => {
            const menuThread = threads.find(
              (t) => t.id === threadMenu.threadId,
            );
            if (!menuThread) return null;
            const isArchived = Boolean(menuThread.archivedAt);
            const isMutating = mutatingThreadId === menuThread.id;
            return (
              <div
                ref={threadMenuRef}
                role="menu"
                aria-label={`Options for ${menuThread.title}`}
                style={{ top: threadMenu.top, left: threadMenu.left }}
                className="fixed z-50 w-44 rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={isMutating}
                  onClick={() =>
                    startRenamingThread(menuThread, threadMenu.surface)
                  }
                  className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-0)] disabled:opacity-50"
                >
                  <Pencil className="h-3.5 w-3.5 text-[var(--text-subtext)]" />
                  Rename
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isMutating}
                  onClick={() => {
                    setThreadMenu(null);
                    void handleToggleArchive(menuThread);
                  }}
                  className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-0)] disabled:opacity-50"
                >
                  {isArchived ? (
                    <ArchiveRestore className="h-3.5 w-3.5 text-[var(--text-subtext)]" />
                  ) : (
                    <Archive className="h-3.5 w-3.5 text-[var(--text-subtext)]" />
                  )}
                  {isArchived ? "Restore" : "Archive"}
                </button>
                <div className="my-1 border-t border-[var(--surface-1)]" />
                <button
                  type="button"
                  role="menuitem"
                  disabled={isMutating}
                  onClick={() => {
                    setThreadMenu(null);
                    setConfirmDeleteThreadId(menuThread.id);
                  }}
                  className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-1.5 text-left text-[length:var(--text-xs)] text-[var(--status-error)] transition-colors hover:bg-[var(--status-error)]/15 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            );
          })()
        : null}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  FileText,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Undo2,
} from "lucide-react";
import type {
  AiProviderPublic,
  GrillMeRoundHistory,
  GrillMeRoundResult,
  PlanDraftResult,
  PlannerArtifactType,
  RevisePlanBundleResult,
} from "@mintaai/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state-views";
import {
  BundleReviewStudio,
  type ApproveBundleClientResult,
  type StagedDraftItem,
} from "./bundle-review-studio";
import {
  DocumentChecklist,
  PLANNER_DOC_STEPS,
  type SpecChecklistSummary,
} from "./document-checklist";
import {
  GrillMeQuestionCard,
  type CompletedRoundAnswer,
} from "./grill-me-question-card";
import {
  consumePendingPlannerIdea,
  getPlannerSession,
  resetPlannerSession,
  setLastPlannerProjectId,
  updatePlannerSession,
  usePlannerSession,
} from "./planner-session-store";

export interface PlannerProjectOption {
  id: string;
  name: string;
  slug: string;
  hasWorkspacePath: boolean;
  localWorkspacePath: string | null;
  vaultName: string | null;
  vaultRootPath: string | null;
}

const INDONESIAN_HINT_RE =
  /\b(saya|aku|mau|buat|bikin|aplikasi|untuk|yang|dengan|tidak|jangan|ganti|ubah|pakai|fitur|user|alarm|berbasis|bisa|nanti|jadi|seperti|ya|oke|lanjut|gas|buatkan|tolong)\b/i;

const AFFIRMATIVE_GENERATE_RE =
  /^(ya|iya|yes|yep|oke|ok|okey|lanjut|gas|siap|setuju|boleh|buat|buatkan|generate|tuliskan|tulis|mulai|go|proceed|create)(\b|!|\.|,|\s)/i;

const STARTER_PROMPTS = [
  "Saya mau buat aplikasi alarm Android — untuk mematikan alarm, user harus menjawab soal matematika dasar (penjumlahan, perkalian) yang bisa diatur tingkat kesulitannya.",
  "Saya mau buat aplikasi web manajemen keuangan pribadi dengan pencatatan transaksi harian, kategori budget, dan laporan bulanan.",
  "Build a lightweight team task & sprint tracker web app with Kanban board, GitHub issue sync, and weekly progress digest.",
];

const UI_UX_STARTER_PROMPTS = [
  "Rancang spesifikasi UI/UX & user flow lengkap berdasarkan PRD dan Requirements proyek ini dengan tampilan minimalis dan tema Light/Dark.",
  "Buatkan panduan layar utama, struktur navigasi, tata letak komponen interaktif, dan state empty/loading/error yang mudah dipakai.",
  "Design a clean, high-contrast UI/UX specification with key screen wireframes, step-by-step user flows, and WCAG accessibility guidelines.",
];

function detectIndonesian(text: string): boolean {
  return INDONESIAN_HINT_RE.test(text);
}

function isAbortLikeError(err: unknown, controller: AbortController): boolean {
  if (controller.signal.aborted) return true;
  if (err instanceof DOMException && err.name === "AbortError") return true;
  if (err instanceof Error && err.name === "AbortError") return true;
  return false;
}

export function PlannerChatWorkspace({
  projects,
  providers,
  projectId,
  providerId,
  currentProjectSpecs,
  isWelcomeFlow,
  mode = "full",
  onSelectProject,
  onSelectProvider,
  onSpecsUpdated,
  onVaultUpdated,
}: {
  projects: PlannerProjectOption[];
  providers: AiProviderPublic[];
  projectId: string;
  providerId: string;
  currentProjectSpecs: SpecChecklistSummary[];
  isWelcomeFlow: boolean;
  mode?: "full" | "ui_ux";
  onSelectProject: (id: string) => void;
  onSelectProvider: (id: string) => void;
  onSpecsUpdated: (projectId: string, specs: SpecChecklistSummary[]) => void;
  onVaultUpdated: (
    projectId: string,
    vault: { vaultName: string; vaultRootPath: string },
  ) => void;
}) {
  const isUiUxMode = mode === "ui_ux";
  const sessionKey = isUiUxMode ? `${projectId}::ui_ux` : projectId;
  const session = usePlannerSession(sessionKey);
  const {
    selectedDocs: rawSelectedDocs,
    indonesian,
    timeline,
    latestGrill,
    stagedBundle,
    undoSnapshot,
    inputText,
    busyLabel,
    error,
  } = session;
  const selectedDocs: PlannerArtifactType[] = isUiUxMode
    ? ["ui_ux"]
    : rawSelectedDocs;

  const [showDocMenu, setShowDocMenu] = React.useState(false);
  const [showChecklist, setShowChecklist] = React.useState(false);
  const [showWelcomeBanner, setShowWelcomeBanner] =
    React.useState(isWelcomeFlow);
  const [regeneratingType, setRegeneratingType] =
    React.useState<PlannerArtifactType | null>(null);
  const [cancelNotice, setCancelNotice] = React.useState<string | null>(null);

  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const activeRequestRef = React.useRef<{
    controller: AbortController;
    rollback?: () => void;
  } | null>(null);
  const regenerateAbortRef = React.useRef<AbortController | null>(null);
  const submitChatRef = React.useRef<(overrideText?: string) => Promise<void>>(
    async () => {},
  );

  const selectedProject = projects.find((p) => p.id === projectId);
  const isBusy = busyLabel !== null;
  const hasConversation = timeline.length > 0 || stagedBundle.length > 0;

  React.useEffect(() => {
    if (projectId && !isUiUxMode) {
      setLastPlannerProjectId(projectId);
    }
  }, [projectId, isUiUxMode]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [timeline.length, busyLabel, stagedBundle.length]);

  React.useEffect(() => {
    if (!projectId || isUiUxMode) return;
    const timer = window.setTimeout(() => {
      const pendingIdea = consumePendingPlannerIdea(projectId);
      if (!pendingIdea) return;
      const snap = getPlannerSession(sessionKey);
      if (snap.timeline.length > 0 || snap.stagedBundle.length > 0) return;
      if (providers.length > 0) {
        void submitChatRef.current(pendingIdea);
      } else {
        updatePlannerSession(sessionKey, (prev) => ({
          ...prev,
          inputText: pendingIdea,
        }));
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [projectId, sessionKey, isUiUxMode, providers.length]);

  const handleSetStagedBundle: React.Dispatch<
    React.SetStateAction<StagedDraftItem[]>
  > = React.useCallback(
    (action) => {
      updatePlannerSession(sessionKey, (prev) => ({
        ...prev,
        stagedBundle:
          typeof action === "function" ? action(prev.stagedBundle) : action,
      }));
    },
    [sessionKey],
  );

  function toggleDoc(type: PlannerArtifactType) {
    if (isUiUxMode) return;
    updatePlannerSession(sessionKey, (prev) => ({
      ...prev,
      selectedDocs: prev.selectedDocs.includes(type)
        ? prev.selectedDocs.length > 1
          ? prev.selectedDocs.filter((item) => item !== type)
          : prev.selectedDocs
        : [...prev.selectedDocs, type],
    }));
  }

  function handleCancelActiveRequest() {
    const active = activeRequestRef.current;
    if (!active) return;
    active.controller.abort();
  }

  function handleCancelRegenerate() {
    regenerateAbortRef.current?.abort();
  }

  function handleResetSession() {
    activeRequestRef.current?.controller.abort();
    activeRequestRef.current = null;
    regenerateAbortRef.current?.abort();
    regenerateAbortRef.current = null;
    setCancelNotice(null);
    resetPlannerSession(sessionKey);
  }

  async function callGrillMe(
    targetProjectId: string,
    targetSessionKey: string,
    rootIdea: string,
    rounds: GrillMeRoundHistory[],
    useIndonesian: boolean,
    targetDocs: PlannerArtifactType[],
    rollbackOnCancel?: () => void,
  ) {
    if (!targetProjectId) {
      return;
    }

    activeRequestRef.current?.controller.abort();
    const controller = new AbortController();
    activeRequestRef.current = { controller, rollback: rollbackOnCancel };
    setCancelNotice(null);

    updatePlannerSession(targetSessionKey, (prev) => ({
      ...prev,
      busyLabel: useIndonesian ? "Sedang berpikir..." : "Thinking...",
      error: null,
    }));

    try {
      const res = await fetch("/api/planner/grill-me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          projectId: targetProjectId,
          targetArtifact: targetDocs[0] ?? "prd",
          targetArtifacts: targetDocs,
          ideaPrompt: rootIdea,
          history: rounds,
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (
        controller.signal.aborted ||
        res.status === 499 ||
        data.code === "REQUEST_ABORTED"
      ) {
        if (rollbackOnCancel) {
          rollbackOnCancel();
        } else {
          updatePlannerSession(targetSessionKey, (prev) => ({
            ...prev,
            busyLabel: null,
            error: null,
          }));
        }
        return;
      }
      if (!res.ok) {
        updatePlannerSession(targetSessionKey, (prev) => ({
          ...prev,
          busyLabel: null,
          error: data.message ?? "Failed to run planning interview",
        }));
        return;
      }

      const result = data.result as GrillMeRoundResult;
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        latestGrill: result,
        busyLabel: null,
        error: null,
        timeline: [
          ...prev.timeline,
          {
            id: `grill-${result.round}-${Date.now()}`,
            kind: "assistant_grill",
            round: result.round,
            result,
            completedAnswers: null,
          },
        ],
      }));
    } catch (err) {
      if (isAbortLikeError(err, controller)) {
        if (rollbackOnCancel) {
          rollbackOnCancel();
        } else {
          updatePlannerSession(targetSessionKey, (prev) => ({
            ...prev,
            busyLabel: null,
            error: null,
          }));
        }
        return;
      }
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        busyLabel: null,
        error:
          err instanceof Error
            ? err.message
            : "Failed to run planning interview",
      }));
    } finally {
      if (activeRequestRef.current?.controller === controller) {
        activeRequestRef.current = null;
      }
    }
  }

  async function handleGenerateBundle(rollbackOnCancel?: () => void) {
    const targetProjectId = projectId;
    const targetSessionKey = sessionKey;
    const snap = getPlannerSession(targetSessionKey);
    const docsToGenerate: PlannerArtifactType[] = isUiUxMode
      ? ["ui_ux"]
      : snap.selectedDocs;
    if (!targetProjectId || docsToGenerate.length === 0) return;

    activeRequestRef.current?.controller.abort();
    const controller = new AbortController();
    activeRequestRef.current = { controller, rollback: rollbackOnCancel };
    setCancelNotice(null);

    const docCount = docsToGenerate.length;
    updatePlannerSession(targetSessionKey, (prev) => ({
      ...prev,
      busyLabel: prev.indonesian
        ? `Sedang menyusun ${docCount} dokumen (${docsToGenerate.map((d) => d.toUpperCase()).join(", ")})...`
        : `Generating ${docCount} documents (${docsToGenerate.map((d) => d.toUpperCase()).join(", ")})...`,
      error: null,
    }));

    const briefParts: string[] = [];
    if (snap.latestGrill?.synthesizedBrief) {
      briefParts.push(snap.latestGrill.synthesizedBrief);
    }
    if (snap.latestGrill?.settledDecisions?.length) {
      briefParts.push(
        "Settled Decisions:\n" +
          snap.latestGrill.settledDecisions.map((d) => `- ${d}`).join("\n"),
      );
    }
    if (snap.grillHistory.length > 0) {
      briefParts.push(
        snap.grillHistory
          .map(
            (r) =>
              `Round ${r.round}:\n` +
              r.answers
                .map((a) => `Q: ${a.question}\nA: ${a.answer}`)
                .join("\n"),
          )
          .join("\n\n"),
      );
    }

    try {
      const res = await fetch("/api/planner/generate-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          projectId: targetProjectId,
          artifactTypes: docsToGenerate,
          ideaPrompt:
            snap.ideaPrompt ||
            (isUiUxMode
              ? "UI/UX design specification and user flows"
              : "Project planning specification"),
          discoveryContext:
            briefParts.filter(Boolean).join("\n\n") || undefined,
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (
        controller.signal.aborted ||
        res.status === 499 ||
        data.code === "REQUEST_ABORTED"
      ) {
        if (rollbackOnCancel) {
          rollbackOnCancel();
        } else {
          updatePlannerSession(targetSessionKey, (prev) => ({
            ...prev,
            busyLabel: null,
            error: null,
          }));
          setCancelNotice(
            snap.indonesian
              ? "Penyusunan dokumen dibatalkan."
              : "Document generation cancelled.",
          );
        }
        return;
      }
      if (!res.ok) {
        updatePlannerSession(targetSessionKey, (prev) => ({
          ...prev,
          busyLabel: null,
          error: data.message ?? "Failed to generate documents",
        }));
        return;
      }

      const drafts = (data.drafts ?? []) as PlanDraftResult[];
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        busyLabel: null,
        error: null,
        stagedBundle: drafts.map((d) => ({
          artifactType: d.artifactType,
          title: d.suggestedTitle,
          contentMd: d.contentMd,
          modelUsed: d.modelUsed,
          providerName: d.providerName,
          included: true,
          status: "review",
        })),
        timeline: [
          ...prev.timeline,
          {
            id: `generated-${Date.now()}`,
            kind: "assistant_text",
            badge: `${drafts.length} files staged`,
            text: prev.indonesian
              ? `Selesai! ${drafts.length} dokumen sudah disusun di Review Studio di bawah. Kamu bisa periksa tiap tab, edit manual, atau langsung ketik instruksi revisi di kolom chat bawah sebelum klik Approve & Save.`
              : `Done! ${drafts.length} documents are ready in the Review Studio below. Inspect each tab, edit manually, or type any revision request in the chat box below before clicking Approve & Save.`,
          },
        ],
      }));
    } catch (err) {
      if (isAbortLikeError(err, controller)) {
        if (rollbackOnCancel) {
          rollbackOnCancel();
        } else {
          updatePlannerSession(targetSessionKey, (prev) => ({
            ...prev,
            busyLabel: null,
            error: null,
          }));
          setCancelNotice(
            snap.indonesian
              ? "Penyusunan dokumen dibatalkan."
              : "Document generation cancelled.",
          );
        }
        return;
      }
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        busyLabel: null,
        error:
          err instanceof Error ? err.message : "Failed to generate documents",
      }));
    } finally {
      if (activeRequestRef.current?.controller === controller) {
        activeRequestRef.current = null;
      }
    }
  }

  async function handleReviseViaChat(
    targetProjectId: string,
    targetSessionKey: string,
    instruction: string,
    rollbackOnCancel?: () => void,
  ) {
    const snap = getPlannerSession(targetSessionKey);
    if (!targetProjectId || snap.stagedBundle.length === 0) return;

    activeRequestRef.current?.controller.abort();
    const controller = new AbortController();
    activeRequestRef.current = { controller, rollback: rollbackOnCancel };
    setCancelNotice(null);

    updatePlannerSession(targetSessionKey, (prev) => ({
      ...prev,
      busyLabel: prev.indonesian
        ? "Sedang merevisi dokumen sesuai instruksimu..."
        : "Revising staged documents...",
      error: null,
    }));

    try {
      const res = await fetch("/api/planner/revise-bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          projectId: targetProjectId,
          instruction,
          drafts: snap.stagedBundle.map((d) => ({
            artifactType: d.artifactType,
            title: d.title,
            contentMd: d.contentMd,
          })),
          conversationHistory: snap.revisionHistory.slice(-10),
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (
        controller.signal.aborted ||
        res.status === 499 ||
        data.code === "REQUEST_ABORTED"
      ) {
        if (rollbackOnCancel) {
          rollbackOnCancel();
        } else {
          updatePlannerSession(targetSessionKey, (prev) => ({
            ...prev,
            busyLabel: null,
            error: null,
          }));
        }
        return;
      }
      if (!res.ok) {
        updatePlannerSession(targetSessionKey, (prev) => ({
          ...prev,
          busyLabel: null,
          error: data.message ?? "Failed to revise documents",
        }));
        return;
      }

      const result = data.result as RevisePlanBundleResult;
      const changedLabels = result.updates
        .map((u) => `${u.artifactType}: ${u.changeSummary}`)
        .join("\n• ");

      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        busyLabel: null,
        error: null,
        undoSnapshot:
          result.updates.length > 0
            ? prev.stagedBundle.map((item) => ({ ...item }))
            : prev.undoSnapshot,
        stagedBundle:
          result.updates.length > 0
            ? prev.stagedBundle.map((item) => {
                const hit = result.updates.find(
                  (u) => u.artifactType === item.artifactType,
                );
                if (!hit) return item;
                return {
                  ...item,
                  title: hit.title,
                  contentMd: hit.contentMd,
                  status: "ai_revised",
                  lastChangeSummary: hit.changeSummary,
                };
              })
            : prev.stagedBundle,
        revisionHistory: [
          ...prev.revisionHistory,
          { role: "user", content: instruction },
          { role: "assistant", content: result.assistantReply },
        ],
        timeline: [
          ...prev.timeline,
          {
            id: `rev-${Date.now()}`,
            kind: "assistant_text",
            badge:
              result.updates.length > 0
                ? `${result.updates.length} file updated`
                : undefined,
            canUndoRevision: result.updates.length > 0,
            text: changedLabels
              ? `${result.assistantReply}\n\n• ${changedLabels}`
              : result.assistantReply,
          },
        ],
      }));
    } catch (err) {
      if (isAbortLikeError(err, controller)) {
        if (rollbackOnCancel) {
          rollbackOnCancel();
        } else {
          updatePlannerSession(targetSessionKey, (prev) => ({
            ...prev,
            busyLabel: null,
            error: null,
          }));
        }
        return;
      }
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        busyLabel: null,
        error:
          err instanceof Error ? err.message : "Failed to revise documents",
      }));
    } finally {
      if (activeRequestRef.current?.controller === controller) {
        activeRequestRef.current = null;
      }
    }
  }

  async function handleCompleteQuestionCard(
    itemId: string,
    round: number,
    answers: CompletedRoundAnswer[],
  ) {
    const targetProjectId = projectId;
    const targetSessionKey = sessionKey;
    const snap = getPlannerSession(targetSessionKey);
    const prevTimeline = snap.timeline;
    const prevGrillHistory = snap.grillHistory;
    const docsForRound: PlannerArtifactType[] = isUiUxMode
      ? ["ui_ux"]
      : snap.selectedDocs;
    const nextHistory: GrillMeRoundHistory[] = [
      ...snap.grillHistory,
      {
        round,
        answers: answers.map((a) => ({
          questionId: a.questionId,
          question: a.question,
          answer: a.answer,
        })),
      },
    ];

    updatePlannerSession(targetSessionKey, (prev) => ({
      ...prev,
      grillHistory: nextHistory,
      timeline: [
        ...prev.timeline.map((entry) =>
          entry.id === itemId && entry.kind === "assistant_grill"
            ? { ...entry, completedAnswers: answers }
            : entry,
        ),
        {
          id: `answers-${round}-${Date.now()}`,
          kind: "user_answers",
          answers,
        },
      ],
    }));

    const rollback = () => {
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        timeline: prevTimeline,
        grillHistory: prevGrillHistory,
        busyLabel: null,
        error: null,
      }));
      setCancelNotice(
        snap.indonesian
          ? "Dibatalkan — kamu bisa ubah pilihan jawaban di kartu pertanyaan lalu kirim ulang."
          : "Cancelled — adjust your answers on the question card and submit again.",
      );
    };

    await callGrillMe(
      targetProjectId,
      targetSessionKey,
      snap.ideaPrompt,
      nextHistory,
      snap.indonesian,
      docsForRound,
      rollback,
    );
  }

  async function handleSubmitChat(overrideText?: string) {
    const targetProjectId = projectId;
    const targetSessionKey = sessionKey;
    const snap = getPlannerSession(targetSessionKey);
    const docsForRound: PlannerArtifactType[] = isUiUxMode
      ? ["ui_ux"]
      : snap.selectedDocs;
    const raw = (overrideText ?? snap.inputText).trim();
    if (!raw || snap.busyLabel !== null) return;
    if (providers.length === 0) {
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        error: prev.indonesian
          ? "Tambahkan AI Provider terlebih dahulu di halaman Settings."
          : "Configure an AI Provider in Settings first.",
      }));
      return;
    }

    const prevTimeline = snap.timeline;
    const prevIdeaPrompt = snap.ideaPrompt;
    const prevIndonesian = snap.indonesian;
    const prevGrillHistory = snap.grillHistory;
    const useIndoNotice = prevIdeaPrompt
      ? prevIndonesian
      : detectIndonesian(raw);

    const rollbackPromptToComposer = () => {
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        timeline: prevTimeline,
        ideaPrompt: prevIdeaPrompt,
        indonesian: prevIndonesian,
        grillHistory: prevGrillHistory,
        inputText: raw,
        busyLabel: null,
        error: null,
      }));
      setCancelNotice(
        useIndoNotice
          ? "Dibatalkan — prompt dikembalikan ke kotak input, silakan edit lalu kirim ulang."
          : "Cancelled — your prompt was restored below so you can edit and resend.",
      );
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (el) {
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }
      });
    };

    setCancelNotice(null);
    setShowWelcomeBanner(false);
    updatePlannerSession(targetSessionKey, (prev) => ({
      ...prev,
      inputText: "",
      error: null,
      timeline: [
        ...prev.timeline,
        { id: `user-${Date.now()}`, kind: "user_text", text: raw },
      ],
    }));

    // Case 1: Drafts already staged -> conversational AI revision of staged files
    if (snap.stagedBundle.length > 0) {
      await handleReviseViaChat(
        targetProjectId,
        targetSessionKey,
        raw,
        rollbackPromptToComposer,
      );
      return;
    }

    // Case 2: First message -> start Grill-Me Round 1
    if (!snap.ideaPrompt) {
      const isIndo = detectIndonesian(raw);
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        indonesian: isIndo,
        ideaPrompt: raw,
      }));
      await callGrillMe(
        targetProjectId,
        targetSessionKey,
        raw,
        [],
        isIndo,
        docsForRound,
        rollbackPromptToComposer,
      );
      return;
    }

    // Case 3: Ready for spec & user confirmed ("ya", "lanjut", "buatkan", "yes", "generate")
    if (snap.latestGrill?.isReadyForSpec && AFFIRMATIVE_GENERATE_RE.test(raw)) {
      await handleGenerateBundle(rollbackPromptToComposer);
      return;
    }

    // Case 4: Follow-up freeform note during interview -> feed into next Grill-Me round
    const nextRoundNum =
      (snap.grillHistory[snap.grillHistory.length - 1]?.round ?? 0) + 1;
    const nextHistory: GrillMeRoundHistory[] = [
      ...snap.grillHistory,
      {
        round: nextRoundNum,
        answers: [
          {
            questionId: `note-${nextRoundNum}`,
            question: "Additional user requirement or preference",
            answer: raw,
          },
        ],
      },
    ];
    updatePlannerSession(targetSessionKey, (prev) => ({
      ...prev,
      grillHistory: nextHistory,
    }));
    await callGrillMe(
      targetProjectId,
      targetSessionKey,
      snap.ideaPrompt,
      nextHistory,
      snap.indonesian,
      docsForRound,
      rollbackPromptToComposer,
    );
  }

  React.useEffect(() => {
    submitChatRef.current = handleSubmitChat;
  });

  async function handleRegenerateSingleFile(targetType: PlannerArtifactType) {
    const targetProjectId = projectId;
    const targetSessionKey = sessionKey;
    const snap = getPlannerSession(targetSessionKey);
    if (!targetProjectId) return;

    regenerateAbortRef.current?.abort();
    const controller = new AbortController();
    regenerateAbortRef.current = controller;
    setCancelNotice(null);

    setRegeneratingType(targetType);
    updatePlannerSession(targetSessionKey, (prev) => ({
      ...prev,
      error: null,
    }));
    try {
      const res = await fetch("/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          projectId: targetProjectId,
          artifactType: targetType,
          ideaPrompt:
            snap.ideaPrompt ||
            (isUiUxMode
              ? "UI/UX design specification and user flows"
              : "Project planning specification"),
          discoveryContext: snap.latestGrill?.synthesizedBrief || undefined,
          providerId: providerId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (
        controller.signal.aborted ||
        res.status === 499 ||
        data.code === "REQUEST_ABORTED"
      ) {
        setCancelNotice(
          snap.indonesian
            ? "Regenerate dokumen dibatalkan — draft lama tetap aman."
            : "Document regeneration cancelled — existing draft kept intact.",
        );
        return;
      }
      if (!res.ok) {
        updatePlannerSession(targetSessionKey, (prev) => ({
          ...prev,
          error: data.message ?? `Failed to regenerate ${targetType}`,
        }));
        return;
      }
      const nextDraft = data.draft as PlanDraftResult;
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        stagedBundle: prev.stagedBundle.map((item) =>
          item.artifactType === targetType
            ? {
                ...item,
                title: nextDraft.suggestedTitle,
                contentMd: nextDraft.contentMd,
                modelUsed: nextDraft.modelUsed,
                providerName: nextDraft.providerName,
                status: "review",
                lastChangeSummary: "Regenerated fresh draft",
              }
            : item,
        ),
      }));
    } catch (err) {
      if (isAbortLikeError(err, controller)) {
        setCancelNotice(
          snap.indonesian
            ? "Regenerate dokumen dibatalkan — draft lama tetap aman."
            : "Document regeneration cancelled — existing draft kept intact.",
        );
        return;
      }
      updatePlannerSession(targetSessionKey, (prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : "Failed to regenerate file",
      }));
    } finally {
      if (regenerateAbortRef.current === controller) {
        regenerateAbortRef.current = null;
      }
      setRegeneratingType(null);
    }
  }

  function handleUndoChatRevision() {
    if (!undoSnapshot) return;
    updatePlannerSession(sessionKey, (prev) => ({
      ...prev,
      stagedBundle: prev.undoSnapshot ?? prev.stagedBundle,
      undoSnapshot: null,
      timeline: [
        ...prev.timeline,
        {
          id: `undo-${Date.now()}`,
          kind: "assistant_text",
          text: prev.indonesian
            ? "Revisi AI terakhir sudah dibatalkan — dokumen kembali ke versi sebelumnya."
            : "Reverted the last AI revision to the previous draft state.",
        },
      ],
    }));
  }

  function handleApprovedAll(result: ApproveBundleClientResult) {
    onSpecsUpdated(projectId, result.specifications);
    if (result.vaultMapping) {
      onVaultUpdated(projectId, result.vaultMapping);
    }
    const bootstrapSummaryId = result.bootstrap
      ? ` Auto-fill workspace: ${result.bootstrap.milestonesCreated} milestone, ${result.bootstrap.tasksCreated} task, ${result.bootstrap.adrsCreated} ADR, ${result.bootstrap.memoriesCreated} memory, ${result.bootstrap.workflowsCreated} workflow, dan ${result.bootstrap.checklistItemsCreated} checklist verifikasi.`
      : "";
    const bootstrapSummaryEn = result.bootstrap
      ? ` Auto-populated: ${result.bootstrap.milestonesCreated} milestone(s), ${result.bootstrap.tasksCreated} task(s), ${result.bootstrap.adrsCreated} ADR(s), ${result.bootstrap.memoriesCreated} memory item(s), ${result.bootstrap.workflowsCreated} workflow, and ${result.bootstrap.checklistItemsCreated} checklist item(s).`
      : "";
    const agentsSummaryId = result.agentsMdExportedPath
      ? ` AGENTS.md sudah otomatis di-export (${result.agentsMdExportedPath}) — proyek siap dibuka di Zed.`
      : "";
    const agentsSummaryEn = result.agentsMdExportedPath
      ? ` AGENTS.md auto-exported (${result.agentsMdExportedPath}) — ready for Zed.`
      : "";
    updatePlannerSession(sessionKey, (prev) => ({
      ...prev,
      timeline: [
        ...prev.timeline,
        {
          id: `saved-${Date.now()}`,
          kind: "assistant_text",
          badge: result.agentsMdExportedPath
            ? "Workspace & Zed Ready"
            : "Workspace Ready",
          vaultLink: "/knowledge",
          text: prev.indonesian
            ? `Berhasil menyimpan ${result.specifications.length} dokumen${result.vaultMapping ? ` ke Obsidian Vault "${result.vaultMapping.vaultName}" (${result.vaultMapping.vaultRootPath}) dengan ${result.vaultNotesCount} catatan terindeks FTS5` : ""}${result.memorySaved ? " serta menyimpan keputusan Grill-Me ke Project Memory." : "."}${bootstrapSummaryId}${agentsSummaryId}`
            : `Saved ${result.specifications.length} specification(s)${result.vaultMapping ? ` into Obsidian Vault "${result.vaultMapping.vaultName}" (${result.vaultMapping.vaultRootPath}) with ${result.vaultNotesCount} FTS5-indexed note(s)` : ""}${result.memorySaved ? " and recorded Grill-Me decisions in Project Memory." : "."}${bootstrapSummaryEn}${agentsSummaryEn}`,
        },
      ],
    }));
  }

  const approvedCount = currentProjectSpecs.filter(
    (s) => s.status === "approved",
  ).length;
  const grillStatus: "idle" | "in_progress" | "ready" =
    latestGrill?.isReadyForSpec
      ? "ready"
      : latestGrill
        ? "in_progress"
        : "idle";

  return (
    <div className="flex min-h-[calc(100vh-11rem)] flex-col">
      {/* Compact top context bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {!isUiUxMode ? (
            <select
              aria-label="Target project"
              value={projectId}
              onChange={(e) => onSelectProject(e.target.value)}
              className="h-8 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2.5 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-[var(--accent-primary)]/40 bg-[var(--bg-base)] px-2.5 text-[length:var(--text-xs)] font-semibold text-[var(--accent-primary)]">
              UI/UX Spec Chatbot
            </span>
          )}

          {providers.length > 0 ? (
            <select
              aria-label="AI Provider"
              value={providerId}
              onChange={(e) => onSelectProvider(e.target.value)}
              className="h-8 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2.5 text-[length:var(--text-xs)] text-[var(--text-subtext)]"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.defaultModel})
                </option>
              ))}
            </select>
          ) : null}

          {!isUiUxMode ? (
            <>
              <button
                type="button"
                onClick={() => setShowDocMenu((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2.5 text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)] transition-colors hover:text-[var(--text-primary)]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{selectedDocs.length} docs</span>
              </button>

              <button
                type="button"
                onClick={() => setShowChecklist((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2.5 text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)] transition-colors hover:text-[var(--text-primary)]"
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    approvedCount > 0
                      ? "text-[var(--status-success)]"
                      : "text-[var(--text-muted)]"
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {approvedCount}/{PLANNER_DOC_STEPS.length} saved
                </span>
              </button>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {showWelcomeBanner && selectedProject ? (
            <Link
              href={`/projects/${selectedProject.id}`}
              className="inline-flex items-center gap-1 text-[length:var(--text-xs)] text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
            >
              Skip to Dashboard
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
          {hasConversation ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetSession}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {indonesian ? "Ide Baru" : "New Idea"}
            </Button>
          ) : null}
        </div>
      </div>

      {/* Optional collapsible target document selector */}
      {showDocMenu ? (
        <div className="mb-4 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-3">
          <p className="mb-2 text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
            {indonesian
              ? "Dokumen yang akan dibuat setelah sesi tanya-jawab:"
              : "Documents to generate after the discovery chat:"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PLANNER_DOC_STEPS.map((step) => {
              const active = selectedDocs.includes(step.type);
              return (
                <button
                  key={step.type}
                  type="button"
                  onClick={() => toggleDoc(step.type)}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-2.5 py-1 text-[length:var(--text-xs)] font-medium transition-colors ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--bg-base)] text-[var(--text-primary)]"
                      : "border-[var(--surface-1)] bg-transparent text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {active ? (
                    <Check
                      className="h-3 w-3 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>
                    {step.stepNumber}. {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Optional collapsible Document Progress Checklist */}
      {showChecklist ? (
        <div className="mb-4">
          <DocumentChecklist
            projectId={projectId}
            specs={currentProjectSpecs}
            grillMeStatus={grillStatus}
          />
        </div>
      ) : null}

      {error ? (
        <div className="mx-auto mb-4 w-full max-w-3xl">
          <ErrorState title="Planner error" message={error} />
        </div>
      ) : null}

      {/* Main Centered Chat Stream */}
      <div className="flex-1 pb-6">
        {!hasConversation ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-10 text-center">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] text-[var(--accent-primary)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-[length:var(--text-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
              {isUiUxMode
                ? `Rancang UI/UX untuk ${selectedProject?.name ?? "proyek ini"}`
                : "Mau bangun aplikasi apa hari ini?"}
            </h2>
            <p className="mt-2 max-w-lg text-[length:var(--text-sm)] text-[var(--text-subtext)]">
              {isUiUxMode ? (
                <>
                  Ceritakan gaya visual, tema, atau alur layar yang kamu mau. AI
                  akan membaca PRD &amp; Requirements proyek ini, melakukan
                  tanya-jawab singkat, lalu menyusun{" "}
                  <span className="font-medium text-[var(--text-primary)]">
                    UI/UX Specification &amp; User Flows
                  </span>{" "}
                  langsung ke Obsidian Vault kamu.
                </>
              ) : (
                <>
                  Ceritakan idemu di bawah seperti chat biasa. AI akan melakukan
                  tanya-jawab singkat lalu menyusun{" "}
                  <span className="font-medium text-[var(--text-primary)]">
                    PRD, Requirements, Architecture, UI/UX, Tech Spec, dan
                    Roadmap
                  </span>{" "}
                  langsung ke Obsidian Vault kamu.
                </>
              )}
            </p>

            {!isUiUxMode ? (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
                {PLANNER_DOC_STEPS.map((step) => {
                  const active = selectedDocs.includes(step.type);
                  return (
                    <button
                      key={step.type}
                      type="button"
                      onClick={() => toggleDoc(step.type)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? "border-[var(--accent-primary)]/60 bg-[var(--surface-0)] text-[var(--text-primary)]"
                          : "border-[var(--surface-1)] bg-[var(--bg-base)] text-[var(--text-muted)] line-through"
                      }`}
                    >
                      <FileText className="h-3 w-3" aria-hidden="true" />
                      {step.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="mt-6 grid w-full grid-cols-1 gap-2 text-left sm:grid-cols-3">
              {(isUiUxMode ? UI_UX_STARTER_PROMPTS : STARTER_PROMPTS).map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={providers.length === 0 || isBusy}
                    onClick={() => void handleSubmitChat(sample)}
                    className="rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-3 text-left text-[length:var(--text-xs)] leading-relaxed text-[var(--text-subtext)] transition-colors hover:border-[var(--accent-primary)]/60 hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    {sample}
                  </button>
                ),
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
            {timeline.map((item) => {
              if (item.kind === "user_text") {
                return (
                  <div key={item.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl border border-[var(--surface-1)] bg-[var(--surface-0)] px-4 py-3 text-[length:var(--text-sm)] leading-relaxed text-[var(--text-primary)]">
                      <p className="whitespace-pre-wrap">{item.text}</p>
                    </div>
                  </div>
                );
              }

              if (item.kind === "user_answers") {
                return (
                  <div key={item.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl border border-[var(--surface-1)] bg-[var(--surface-0)] px-4 py-3 text-[length:var(--text-xs)]">
                      <p className="mb-2 font-semibold text-[var(--accent-primary)]">
                        {indonesian ? "Jawaban kamu" : "Your answers"}
                      </p>
                      <ol className="space-y-1.5">
                        {item.answers.map((ans, idx) => (
                          <li key={ans.questionId}>
                            <p className="text-[var(--text-subtext)]">
                              {idx + 1}. {ans.question}
                            </p>
                            <p className="font-semibold text-[var(--text-primary)]">
                              {ans.skipped
                                ? indonesian
                                  ? "(Dilewati — pakai rekomendasi)"
                                  : "(Skipped — using recommendation)"
                                : ans.answer}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                );
              }

              if (item.kind === "assistant_grill") {
                const isReady = item.result.isReadyForSpec;
                const hasQuestions = item.result.questions.length > 0;
                return (
                  <div key={item.id} className="flex flex-col gap-2">
                    <p className="whitespace-pre-wrap text-[length:var(--text-sm)] leading-relaxed text-[var(--text-primary)]">
                      {item.result.summary}
                    </p>

                    {hasQuestions ? (
                      <>
                        <GrillMeQuestionCard
                          questions={item.result.questions}
                          indonesian={indonesian}
                          completedAnswers={item.completedAnswers}
                          disabled={isBusy}
                          initialStepIndex={item.draftStepIndex}
                          initialDraftAnswers={item.draftAnswers}
                          onDraftChange={(stepIdx, draftMap) => {
                            updatePlannerSession(sessionKey, (prev) => ({
                              ...prev,
                              timeline: prev.timeline.map((t) =>
                                t.id === item.id && t.kind === "assistant_grill"
                                  ? {
                                      ...t,
                                      draftStepIndex: stepIdx,
                                      draftAnswers: draftMap,
                                    }
                                  : t,
                              ),
                            }));
                          }}
                          onCompleteRound={(answers) =>
                            void handleCompleteQuestionCard(
                              item.id,
                              item.round,
                              answers,
                            )
                          }
                        />
                        {!item.completedAnswers ? (
                          <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                            {indonesian
                              ? "Silakan pilih jawabannya — atau ketik langsung di kolom chat di bawah."
                              : "Pick your answers above — or type freely in the chat box below."}
                          </p>
                        ) : null}
                      </>
                    ) : null}

                    {isReady && stagedBundle.length === 0 ? (
                      <div className="mt-2 rounded-[var(--radius-lg)] border border-[var(--accent-primary)]/40 bg-[var(--bg-mantle)] p-4">
                        {item.result.settledDecisions.length > 0 ? (
                          <div className="mb-3">
                            <p className="mb-1.5 text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                              {indonesian
                                ? "Keputusan yang sudah dikunci:"
                                : "Locked-in decisions:"}
                            </p>
                            <ul className="list-disc space-y-1 pl-4 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                              {item.result.settledDecisions.map((dec) => (
                                <li key={dec}>{dec}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="md"
                            disabled={isBusy}
                            onClick={() => void handleGenerateBundle()}
                          >
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                            {indonesian
                              ? `Buatkan ${selectedDocs.length} Dokumen Sekarang`
                              : `Generate ${selectedDocs.length} Documents Now`}
                          </Button>
                          <span className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                            {indonesian
                              ? 'Atau ketik "ya, buatkan sekarang" di bawah.'
                              : 'Or reply "yes, generate now" below.'}
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              }

              return (
                <div key={item.id} className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.badge ? (
                      <Badge variant="success">{item.badge}</Badge>
                    ) : null}
                  </div>
                  <p className="whitespace-pre-wrap text-[length:var(--text-sm)] leading-relaxed text-[var(--text-primary)]">
                    {item.text}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.canUndoRevision && undoSnapshot ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleUndoChatRevision}
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {indonesian ? "Batalkan Revisi AI" : "Undo AI Edit"}
                      </Button>
                    ) : null}
                    {item.vaultLink ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href={item.vaultLink}
                          className="inline-flex items-center gap-1 text-[length:var(--text-xs)] font-medium text-[var(--accent-primary)] hover:underline"
                        >
                          {indonesian
                            ? "Buka Knowledge Vault"
                            : "Open Knowledge Vault"}
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                        {!isUiUxMode && selectedProject ? (
                          <Link
                            href={`/projects/${selectedProject.id}/ui-ux`}
                            className="inline-flex items-center gap-1 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                          >
                            {indonesian
                              ? "Lihat Specs UI/UX"
                              : "View UI/UX Specs"}
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        ) : null}
                        {selectedProject ? (
                          <Link
                            href={`/projects/${selectedProject.id}/tasks`}
                            className="inline-flex items-center gap-1 text-[length:var(--text-xs)] font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                          >
                            {indonesian
                              ? "Lanjut Buat Tasks & Coding"
                              : "Go to Tasks & Build"}
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {busyLabel ? (
              <div className="flex flex-wrap items-center gap-3 py-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent-primary)]" />
                  <span>{busyLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCancelActiveRequest}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger)]/45 bg-[var(--bg-mantle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger)]/10"
                >
                  <Square
                    className="h-2.5 w-2.5 fill-current"
                    aria-hidden="true"
                  />
                  {indonesian ? "Batal" : "Cancel"}
                </button>
              </div>
            ) : null}
          </div>
        )}

        {stagedBundle.length > 0 && selectedProject ? (
          <div className="mx-auto mt-6 w-full max-w-5xl">
            <BundleReviewStudio
              projectId={selectedProject.id}
              projectName={selectedProject.name}
              projectSlug={selectedProject.slug}
              localWorkspacePath={selectedProject.localWorkspacePath}
              vaultName={selectedProject.vaultName}
              vaultRootPath={selectedProject.vaultRootPath}
              providerId={providerId}
              drafts={stagedBundle}
              settledDecisions={latestGrill?.settledDecisions ?? []}
              onUpdateDrafts={handleSetStagedBundle}
              onRegenerateOne={handleRegenerateSingleFile}
              onCancelRegenerate={handleCancelRegenerate}
              regeneratingType={regeneratingType}
              onApprovedAll={handleApprovedAll}
            />
          </div>
        ) : null}

        <div ref={bottomRef} />
      </div>

      {/* Sticky Gemini-Style Bottom Chat Composer */}
      <div className="sticky bottom-0 z-10 border-t border-[var(--surface-1)]/60 bg-[var(--bg-base)] pt-3">
        <div className="mx-auto w-full max-w-3xl">
          {cancelNotice ? (
            <div
              role="status"
              className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-3 py-1.5 text-[11px] text-[var(--text-subtext)]"
            >
              <span>{cancelNotice}</span>
              <button
                type="button"
                onClick={() => setCancelNotice(null)}
                className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {indonesian ? "Tutup" : "Dismiss"}
              </button>
            </div>
          ) : null}
          <div className="rounded-2xl border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-3 shadow-sm transition-colors focus-within:border-[var(--accent-primary)]">
            <textarea
              ref={textareaRef}
              rows={2}
              value={inputText}
              disabled={providers.length === 0 || isBusy}
              onChange={(e) => {
                if (cancelNotice) setCancelNotice(null);
                updatePlannerSession(sessionKey, (prev) => ({
                  ...prev,
                  inputText: e.target.value,
                }));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmitChat();
                }
              }}
              placeholder={
                stagedBundle.length > 0
                  ? indonesian
                    ? 'Minta revisi file apa saja (mis. "Ubah requirements: tidak jadi pakai Python, ganti Rust saja")...'
                    : 'Ask AI to revise any staged file (e.g. "Update requirements: switch from Python to Rust")...'
                  : hasConversation
                    ? indonesian
                      ? "Ceritakan idemu lebih jauh, jawab, atau tanya sesuatu..."
                      : "Share more details, answer, or ask anything..."
                    : "Ceritakan idemu... mis. 'Saya mau buat Aplikasi alarm berbasis Android'"
              }
              className="max-h-40 w-full resize-none bg-transparent text-[length:var(--text-sm)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowDocMenu((v) => !v)}
                  title={
                    indonesian
                      ? "Pilih dokumen target (PRD, Requirements, Architecture, Tech Spec, Roadmap)"
                      : "Select target documents"
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--surface-1)] bg-[var(--bg-base)] text-[var(--text-subtext)] transition-colors hover:border-[var(--surface-2)] hover:text-[var(--text-primary)]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
                {latestGrill && stagedBundle.length === 0 && !isBusy ? (
                  <button
                    type="button"
                    onClick={() => void handleGenerateBundle()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--bg-base)] px-3 text-[length:var(--text-xs)] font-medium text-[var(--accent-primary)] transition-colors hover:bg-[var(--surface-0)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {indonesian
                      ? `Generate ${selectedDocs.length} Dokumen`
                      : `Generate ${selectedDocs.length} Docs`}
                  </button>
                ) : null}
              </div>

              {isBusy ? (
                <button
                  type="button"
                  aria-label={
                    indonesian
                      ? "Batalkan & edit prompt"
                      : "Cancel request & edit prompt"
                  }
                  title={
                    indonesian
                      ? "Batalkan generasi saat ini (prompt akan dikembalikan untuk diedit)"
                      : "Cancel current generation (restores your prompt to edit)"
                  }
                  onClick={handleCancelActiveRequest}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--status-danger)]/50 bg-[var(--status-danger)]/15 px-3 text-[length:var(--text-xs)] font-semibold text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger)]/25"
                >
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  {indonesian ? "Batal" : "Cancel"}
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="Send message"
                  disabled={providers.length === 0 || !inputText.trim()}
                  onClick={() => void handleSubmitChat()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--primary-foreground)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-1.5 pb-1 text-center text-[11px] text-[var(--text-muted)]">
            {indonesian
              ? "Riwayat chat & draft tersimpan otomatis per proyek (tidak hilang saat pindah halaman). Hanya reset jika kamu klik Ide Baru."
              : "Chat history & staged drafts persist per project across page switches. Click New Idea to start fresh."}
          </p>
        </div>
      </div>
    </div>
  );
}

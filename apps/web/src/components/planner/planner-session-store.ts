"use client";

import * as React from "react";
import type {
  GrillMeRoundHistory,
  GrillMeRoundResult,
  PlannerArtifactType,
} from "@mintaai/shared";
import type { StagedDraftItem } from "./bundle-review-studio";
import type { CompletedRoundAnswer } from "./grill-me-question-card";

export type TimelineItem =
  | { id: string; kind: "user_text"; text: string }
  | {
      id: string;
      kind: "assistant_grill";
      round: number;
      result: GrillMeRoundResult;
      completedAnswers: CompletedRoundAnswer[] | null;
      draftStepIndex?: number;
      draftAnswers?: Record<
        string,
        { selectedOption: string; customText: string }
      >;
    }
  | {
      id: string;
      kind: "user_answers";
      answers: CompletedRoundAnswer[];
    }
  | {
      id: string;
      kind: "assistant_text";
      text: string;
      badge?: string;
      canUndoRevision?: boolean;
      vaultLink?: string;
    };

export interface PlannerSessionSnapshot {
  selectedDocs: PlannerArtifactType[];
  ideaPrompt: string;
  indonesian: boolean;
  timeline: TimelineItem[];
  grillHistory: GrillMeRoundHistory[];
  latestGrill: GrillMeRoundResult | null;
  stagedBundle: StagedDraftItem[];
  revisionHistory: Array<{ role: "user" | "assistant"; content: string }>;
  undoSnapshot: StagedDraftItem[] | null;
  inputText: string;
  busyLabel: string | null;
  error: string | null;
  updatedAt: number;
}

const SESSION_PREFIX = "mintaai.planner.session.v1.";
const LAST_PROJECT_KEY = "mintaai.planner.lastProjectId";
const PENDING_IDEA_PREFIX = "mintaai.planner.pendingIdea.";

const DEFAULT_SELECTED_DOCS: PlannerArtifactType[] = [
  "prd",
  "requirements",
  "architecture",
  "ui_ux",
  "tech_spec",
  "roadmap",
];

const UI_UX_SELECTED_DOCS: PlannerArtifactType[] = ["ui_ux"];

function getDefaultDocsForKey(sessionKey: string): PlannerArtifactType[] {
  return sessionKey.endsWith("::ui_ux")
    ? UI_UX_SELECTED_DOCS
    : DEFAULT_SELECTED_DOCS;
}

export const EMPTY_PLANNER_SESSION: PlannerSessionSnapshot = {
  selectedDocs: DEFAULT_SELECTED_DOCS,
  ideaPrompt: "",
  indonesian: true,
  timeline: [],
  grillHistory: [],
  latestGrill: null,
  stagedBundle: [],
  revisionHistory: [],
  undoSnapshot: null,
  inputText: "",
  busyLabel: null,
  error: null,
  updatedAt: 0,
};

const memoryCache = new Map<string, PlannerSessionSnapshot>();
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of listeners) {
    fn();
  }
}

function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function loadFromStorage(sessionKey: string): PlannerSessionSnapshot {
  const defaultDocs = getDefaultDocsForKey(sessionKey);
  if (typeof window === "undefined" || !sessionKey) {
    return { ...EMPTY_PLANNER_SESSION, selectedDocs: defaultDocs };
  }
  try {
    const raw = window.localStorage.getItem(`${SESSION_PREFIX}${sessionKey}`);
    if (!raw) {
      return { ...EMPTY_PLANNER_SESSION, selectedDocs: defaultDocs };
    }
    const parsed = JSON.parse(raw) as Partial<PlannerSessionSnapshot>;
    return {
      selectedDocs:
        Array.isArray(parsed.selectedDocs) && parsed.selectedDocs.length > 0
          ? parsed.selectedDocs
          : defaultDocs,
      ideaPrompt:
        typeof parsed.ideaPrompt === "string" ? parsed.ideaPrompt : "",
      indonesian:
        typeof parsed.indonesian === "boolean" ? parsed.indonesian : true,
      timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
      grillHistory: Array.isArray(parsed.grillHistory)
        ? parsed.grillHistory
        : [],
      latestGrill: parsed.latestGrill ?? null,
      stagedBundle: Array.isArray(parsed.stagedBundle)
        ? parsed.stagedBundle
        : [],
      revisionHistory: Array.isArray(parsed.revisionHistory)
        ? parsed.revisionHistory
        : [],
      undoSnapshot: Array.isArray(parsed.undoSnapshot)
        ? parsed.undoSnapshot
        : null,
      inputText: typeof parsed.inputText === "string" ? parsed.inputText : "",
      busyLabel: null,
      error: null,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0,
    };
  } catch {
    return { ...EMPTY_PLANNER_SESSION, selectedDocs: defaultDocs };
  }
}

function persistToStorage(projectId: string, snapshot: PlannerSessionSnapshot) {
  if (typeof window === "undefined" || !projectId) return;
  try {
    const serializable: PlannerSessionSnapshot = {
      ...snapshot,
      busyLabel: null,
      error: null,
    };
    window.localStorage.setItem(
      `${SESSION_PREFIX}${projectId}`,
      JSON.stringify(serializable),
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getPlannerSession(projectId: string): PlannerSessionSnapshot {
  if (!projectId || typeof window === "undefined") return EMPTY_PLANNER_SESSION;
  const cached = memoryCache.get(projectId);
  if (cached) return cached;
  const loaded = loadFromStorage(projectId);
  memoryCache.set(projectId, loaded);
  return loaded;
}

export function updatePlannerSession(
  projectId: string,
  updater: (prev: PlannerSessionSnapshot) => PlannerSessionSnapshot,
): PlannerSessionSnapshot {
  if (!projectId) return EMPTY_PLANNER_SESSION;
  const prev = getPlannerSession(projectId);
  const next: PlannerSessionSnapshot = {
    ...updater(prev),
    updatedAt: Date.now(),
  };
  memoryCache.set(projectId, next);
  persistToStorage(projectId, next);
  notifyListeners();
  return next;
}

export function resetPlannerSession(sessionKey: string): void {
  if (!sessionKey) return;
  const fresh: PlannerSessionSnapshot = {
    ...EMPTY_PLANNER_SESSION,
    selectedDocs: [...getDefaultDocsForKey(sessionKey)],
    updatedAt: Date.now(),
  };
  memoryCache.set(sessionKey, fresh);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(`${SESSION_PREFIX}${sessionKey}`);
    } catch {
      // ignore
    }
  }
  notifyListeners();
}

export function getLastPlannerProjectId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(LAST_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function setLastPlannerProjectId(projectId: string): void {
  if (typeof window === "undefined" || !projectId) return;
  try {
    window.localStorage.setItem(LAST_PROJECT_KEY, projectId);
  } catch {
    // ignore
  }
  notifyListeners();
}

export function queuePendingPlannerIdea(projectId: string, idea: string): void {
  const trimmed = idea.trim();
  if (typeof window === "undefined" || !projectId || !trimmed) return;
  try {
    window.sessionStorage.setItem(
      `${PENDING_IDEA_PREFIX}${projectId}`,
      trimmed,
    );
  } catch {
    // ignore storage errors
  }
}

export function consumePendingPlannerIdea(projectId: string): string | null {
  if (typeof window === "undefined" || !projectId) return null;
  const key = `${PENDING_IDEA_PREFIX}${projectId}`;
  try {
    const value = window.sessionStorage.getItem(key);
    if (!value) return null;
    window.sessionStorage.removeItem(key);
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

export function useLastPlannerProjectId(): string | null {
  return React.useSyncExternalStore(
    subscribeStore,
    getLastPlannerProjectId,
    () => null,
  );
}

export function usePlannerSession(projectId: string): PlannerSessionSnapshot {
  const getClientSnapshot = React.useCallback(
    () => getPlannerSession(projectId),
    [projectId],
  );
  const getServerSnapshot = React.useCallback(() => EMPTY_PLANNER_SESSION, []);

  return React.useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot,
  );
}

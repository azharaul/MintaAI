"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Clock,
  MessageCircleQuestion,
  Sparkles,
} from "lucide-react";
import type { PlannerArtifactType, SpecDocStatus } from "@mintaai/shared";
import { Badge } from "@/components/ui/badge";

export interface SpecChecklistSummary {
  id: string;
  docType: string;
  title: string;
  version: number;
  status: SpecDocStatus;
  updatedAt: string;
}

export const PLANNER_DOC_STEPS: ReadonlyArray<{
  type: PlannerArtifactType;
  stepNumber: number;
  label: string;
  shortDesc: string;
}> = [
  {
    type: "prd",
    stepNumber: 1,
    label: "PRD",
    shortDesc: "Problem, target user, MVP scope & non-goals",
  },
  {
    type: "requirements",
    stepNumber: 2,
    label: "Requirements",
    shortDesc: "Testable functional & non-functional criteria",
  },
  {
    type: "architecture",
    stepNumber: 3,
    label: "Architecture",
    shortDesc: "System components, data ownership & guardrails",
  },
  {
    type: "ui_ux",
    stepNumber: 4,
    label: "UI/UX",
    shortDesc: "Visual language, screens, user flows & states",
  },
  {
    type: "tech_spec",
    stepNumber: 5,
    label: "Tech Spec",
    shortDesc: "Schemas, interfaces, edge cases & test plan",
  },
  {
    type: "roadmap",
    stepNumber: 6,
    label: "Roadmap",
    shortDesc: "Phased milestones & Definition of Done",
  },
];

export function resolveSpecStepState(
  specs: SpecChecklistSummary[],
  docType: PlannerArtifactType,
): {
  status: "approved" | "draft" | "missing";
  latestVersion: number | null;
  latestTitle: string | null;
} {
  const matching = specs.filter((s) => s.docType === docType);
  if (matching.length === 0) {
    return { status: "missing", latestVersion: null, latestTitle: null };
  }

  const approved = matching
    .filter((s) => s.status === "approved")
    .sort((a, b) => b.version - a.version);
  if (approved.length > 0) {
    return {
      status: "approved",
      latestVersion: approved[0]!.version,
      latestTitle: approved[0]!.title,
    };
  }

  const latest = [...matching].sort((a, b) => b.version - a.version)[0]!;
  return {
    status: "draft",
    latestVersion: latest.version,
    latestTitle: latest.title,
  };
}

const ARTIFACT_SPEC_SEGMENT: Record<PlannerArtifactType, string> = {
  prd: "prd",
  requirements: "requirements",
  architecture: "architecture",
  ui_ux: "ui-ux",
  tech_spec: "tech-spec",
  roadmap: "roadmap",
};

export interface DocumentChecklistProps {
  projectId: string;
  projectName?: string;
  specs: SpecChecklistSummary[];
  /** When provided, steps act as interactive selector buttons (used in AI Planner). */
  activeArtifact?: PlannerArtifactType;
  onSelectArtifact?: (artifact: PlannerArtifactType) => void;
  /** Optional discovery interview indicator (used in AI Planner). */
  grillMeStatus?: "idle" | "in_progress" | "ready";
  onStartGrillMe?: () => void;
  compact?: boolean;
}

export function DocumentChecklist({
  projectId,
  projectName,
  specs,
  activeArtifact,
  onSelectArtifact,
  grillMeStatus,
  onStartGrillMe,
  compact = false,
}: DocumentChecklistProps) {
  const stepStates = React.useMemo(
    () =>
      PLANNER_DOC_STEPS.map((step) => ({
        ...step,
        ...resolveSpecStepState(specs, step.type),
      })),
    [specs],
  );

  const approvedCount = stepStates.filter(
    (s) => s.status === "approved",
  ).length;
  const totalCount = stepStates.length;
  const progressPct = Math.round((approvedCount / totalCount) * 100);
  const nextRecommended =
    stepStates.find((s) => s.status !== "approved")?.type ?? null;

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]">
              Document Progress Checklist
              {projectName ? ` — ${projectName}` : ""}
            </h2>
            <Badge
              variant={approvedCount === totalCount ? "success" : "info"}
              className="font-mono"
            >
              {approvedCount}/{totalCount} approved
            </Badge>
          </div>
          <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
            {approvedCount === totalCount
              ? `All ${totalCount} core planning documents are approved and ready for implementation.`
              : "Follow these steps in order — each approved document automatically grounds the next one."}
          </p>
        </div>

        {!onSelectArtifact ? (
          <Link
            href={`/planner?projectId=${projectId}${nextRecommended ? `&artifact=${nextRecommended}` : ""}`}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-3 py-1.5 text-[length:var(--text-xs)] font-medium text-[var(--bg-crust)] hover:opacity-90"
            title="Open AI Planner at the next recommended document"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {nextRecommended
              ? `Next: ${PLANNER_DOC_STEPS.find((s) => s.type === nextRecommended)?.label}`
              : "Open AI Planner"}
          </Link>
        ) : null}
      </div>

      {/* Progress Bar */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-0)]">
        <div
          className="h-full rounded-full bg-[var(--status-success)] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Step Cards */}
      <div
        className={`mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 ${
          grillMeStatus !== undefined ? "lg:grid-cols-7" : "lg:grid-cols-6"
        }`}
      >
        {grillMeStatus !== undefined ? (
          <button
            type="button"
            onClick={onStartGrillMe}
            title="Let AI interview you round-by-round before generating your PRD"
            className={`flex flex-col items-start gap-1 rounded-[var(--radius-md)] border p-2.5 text-left transition-colors ${
              grillMeStatus === "ready"
                ? "border-[var(--status-success)]/50 bg-[var(--bg-base)]"
                : grillMeStatus === "in_progress"
                  ? "border-[var(--accent-primary)] bg-[var(--surface-0)]"
                  : "border-[var(--surface-1)] bg-[var(--bg-base)] hover:border-[var(--accent-primary)]/60"
            }`}
          >
            <div className="flex w-full items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                {grillMeStatus === "ready" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
                ) : (
                  <MessageCircleQuestion className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                )}
                0. Grill-Me
              </span>
              <span className="rounded bg-[var(--surface-0)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-subtext)]">
                {grillMeStatus === "ready"
                  ? "Settled"
                  : grillMeStatus === "in_progress"
                    ? "Active"
                    : "Optional"}
              </span>
            </div>
            {!compact ? (
              <span className="text-[11px] leading-tight text-[var(--text-subtext)]">
                Q&amp;A interview to sharpen your idea
              </span>
            ) : null}
          </button>
        ) : null}

        {stepStates.map((step) => {
          const isSelected = activeArtifact === step.type;
          const isNext = nextRecommended === step.type;

          const cardClass = `flex flex-col items-start gap-1 rounded-[var(--radius-md)] border p-2.5 text-left transition-colors ${
            isSelected
              ? "border-[var(--accent-primary)] bg-[var(--surface-0)]"
              : step.status === "approved"
                ? "border-[var(--status-success)]/45 bg-[var(--bg-base)] hover:border-[var(--status-success)]"
                : isNext
                  ? "border-[var(--accent-primary)]/50 bg-[var(--bg-base)] hover:border-[var(--accent-primary)]"
                  : "border-[var(--surface-1)] bg-[var(--bg-base)] hover:border-[var(--surface-2)]"
          }`;

          const inner = (
            <>
              <div className="flex w-full items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                  {step.status === "approved" ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  ) : step.status === "draft" ? (
                    <Clock
                      className="h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-overlay)]"
                      aria-hidden="true"
                    />
                  )}
                  {step.stepNumber}. {step.label}
                </span>

                {step.status === "approved" ? (
                  <span className="rounded bg-[var(--status-success)]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-success)]">
                    v{step.latestVersion}
                  </span>
                ) : step.status === "draft" ? (
                  <span className="rounded bg-[var(--status-warning)]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-warning)]">
                    Draft
                  </span>
                ) : isNext ? (
                  <span className="rounded bg-[var(--accent-primary)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                    Next
                  </span>
                ) : null}
              </div>

              {!compact ? (
                <span className="text-[11px] leading-tight text-[var(--text-subtext)]">
                  {step.shortDesc}
                </span>
              ) : null}
            </>
          );

          if (onSelectArtifact) {
            return (
              <button
                key={step.type}
                type="button"
                onClick={() => onSelectArtifact(step.type)}
                title={
                  step.latestTitle
                    ? `${step.label}: ${step.latestTitle} (${step.status} v${step.latestVersion})`
                    : `Select ${step.label} — ${step.shortDesc}`
                }
                className={cardClass}
              >
                {inner}
              </button>
            );
          }

          const hasExistingSpec =
            step.status === "approved" || step.status === "draft";
          const targetHref = hasExistingSpec
            ? `/projects/${projectId}/${ARTIFACT_SPEC_SEGMENT[step.type]}`
            : `/planner?projectId=${projectId}&artifact=${step.type}`;

          return (
            <Link
              key={step.type}
              href={targetHref}
              title={
                step.latestTitle
                  ? `${step.label}: ${step.latestTitle} (${step.status} v${step.latestVersion}) — click to view in Specs`
                  : `Create ${step.label} in AI Planner`
              }
              className={cardClass}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

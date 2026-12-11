"use client";

import * as React from "react";
import { Check, ChevronDown, ChevronLeft, ChevronUp } from "lucide-react";
import type { GrillMeQuestion } from "@mintaai/shared";
import { Button } from "@/components/ui/button";

export interface CompletedRoundAnswer {
  questionId: string;
  question: string;
  answer: string;
  skipped?: boolean;
}

function buildDistinctOptions(q: GrillMeQuestion): Array<{
  value: string;
  isRecommended: boolean;
}> {
  const seen = new Set<string>();
  const out: Array<{ value: string; isRecommended: boolean }> = [];

  const rec = q.recommendedAnswer.trim();
  if (rec) {
    seen.add(rec.toLowerCase());
    out.push({ value: rec, isRecommended: true });
  }

  for (const opt of q.quickOptions) {
    const clean = opt.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ value: clean, isRecommended: false });
  }

  return out;
}

export type GrillDraftAnswers = Record<
  string,
  { selectedOption: string; customText: string }
>;

export function GrillMeQuestionCard({
  questions,
  indonesian,
  completedAnswers,
  disabled,
  initialStepIndex,
  initialDraftAnswers,
  onDraftChange,
  onCompleteRound,
}: {
  questions: GrillMeQuestion[];
  indonesian: boolean;
  completedAnswers: CompletedRoundAnswer[] | null;
  disabled?: boolean;
  initialStepIndex?: number;
  initialDraftAnswers?: GrillDraftAnswers;
  onDraftChange?: (stepIndex: number, draftAnswers: GrillDraftAnswers) => void;
  onCompleteRound: (answers: CompletedRoundAnswer[]) => void;
}) {
  const [stepIndex, setStepIndex] = React.useState(initialStepIndex ?? 0);
  const [draftAnswers, setDraftAnswers] = React.useState<GrillDraftAnswers>(
    initialDraftAnswers ?? {},
  );
  const [expandedSummary, setExpandedSummary] = React.useState(false);

  if (questions.length === 0) return null;

  if (completedAnswers) {
    const answeredCount = completedAnswers.filter((a) => !a.skipped).length;
    const label = indonesian
      ? `${answeredCount} pertanyaan dijawab`
      : `${answeredCount} question${answeredCount === 1 ? "" : "s"} answered`;

    return (
      <div className="my-2">
        <button
          type="button"
          onClick={() => setExpandedSummary((v) => !v)}
          className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] px-3 py-1.5 text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)] transition-colors hover:border-[var(--surface-2)] hover:text-[var(--text-primary)]"
        >
          <Check
            className="h-3.5 w-3.5 text-[var(--status-success)]"
            aria-hidden="true"
          />
          <span>{label}</span>
          {expandedSummary ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        {expandedSummary ? (
          <div className="mt-2 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-3 text-[length:var(--text-xs)]">
            <ol className="space-y-2">
              {completedAnswers.map((item, idx) => (
                <li key={item.questionId}>
                  <p className="text-[var(--text-subtext)]">
                    {idx + 1}. {item.question}
                  </p>
                  <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {item.skipped
                      ? indonesian
                        ? "(Dilewati)"
                        : "(Skipped)"
                      : item.answer}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
    );
  }

  const safeIndex = Math.min(stepIndex, questions.length - 1);
  const currentQ = questions[safeIndex]!;
  const options = buildDistinctOptions(currentQ);
  const currentState = draftAnswers[currentQ.id] ?? {
    selectedOption: options[0]?.value ?? "",
    customText: "",
  };

  const resolvedCurrentAnswer = (
    currentState.customText.trim() || currentState.selectedOption.trim()
  ).trim();

  function selectOption(value: string) {
    const nextMap: GrillDraftAnswers = {
      ...draftAnswers,
      [currentQ.id]: { selectedOption: value, customText: "" },
    };
    setDraftAnswers(nextMap);
    onDraftChange?.(safeIndex, nextMap);
  }

  function updateCustomText(text: string) {
    const nextMap: GrillDraftAnswers = {
      ...draftAnswers,
      [currentQ.id]: {
        selectedOption: text.trim()
          ? ""
          : (draftAnswers[currentQ.id]?.selectedOption ?? ""),
        customText: text,
      },
    };
    setDraftAnswers(nextMap);
    onDraftChange?.(safeIndex, nextMap);
  }

  function commitStep(skipped: boolean) {
    const nextMap: GrillDraftAnswers = {
      ...draftAnswers,
      [currentQ.id]: skipped
        ? { selectedOption: "", customText: "" }
        : {
            selectedOption: currentState.selectedOption,
            customText: currentState.customText,
          },
    };
    setDraftAnswers(nextMap);

    if (safeIndex + 1 < questions.length) {
      const nextIdx = safeIndex + 1;
      setStepIndex(nextIdx);
      onDraftChange?.(nextIdx, nextMap);
      return;
    }

    const finalAnswers: CompletedRoundAnswer[] = questions.map((q) => {
      const entry = nextMap[q.id];
      const text = (
        entry?.customText.trim() ||
        entry?.selectedOption.trim() ||
        ""
      ).trim();
      if (!text) {
        return {
          questionId: q.id,
          question: q.question,
          answer:
            q.recommendedAnswer ||
            (indonesian ? "Sesuai rekomendasi" : "Use recommendation"),
          skipped: true,
        };
      }
      return {
        questionId: q.id,
        question: q.question,
        answer: text,
        skipped: false,
      };
    });
    onCompleteRound(finalAnswers);
  }

  const isLastStep = safeIndex === questions.length - 1;

  return (
    <div className="my-3 rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)]">
          {indonesian
            ? `Pertanyaan ${safeIndex + 1} dari ${questions.length}`
            : `Question ${safeIndex + 1} of ${questions.length}`}
        </span>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {questions.map((q, idx) => (
            <span
              key={q.id}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex
                  ? "w-5 bg-[var(--accent-primary)]"
                  : idx < safeIndex
                    ? "w-1.5 bg-[var(--accent-primary)]/50"
                    : "w-1.5 bg-[var(--surface-2)]"
              }`}
            />
          ))}
        </div>
      </div>

      <h4 className="text-[length:var(--text-base)] font-semibold text-[var(--text-primary)]">
        {currentQ.question}
      </h4>
      {currentQ.whyItMatters ? (
        <p className="mt-1 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
          {currentQ.whyItMatters}
        </p>
      ) : null}

      <div className="mt-3 flex flex-col gap-2" role="radiogroup">
        {options.map((opt) => {
          const isSelected =
            !currentState.customText.trim() &&
            currentState.selectedOption === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => selectOption(opt.value)}
              className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3 py-2.5 text-left text-[length:var(--text-sm)] transition-colors ${
                isSelected
                  ? "border-[var(--accent-primary)] bg-[var(--bg-base)] text-[var(--text-primary)]"
                  : "border-[var(--surface-1)] bg-[var(--bg-base)]/60 text-[var(--text-primary)] hover:border-[var(--surface-2)] hover:bg-[var(--bg-base)]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? "border-[var(--accent-primary)]"
                      : "border-[var(--surface-2)]"
                  }`}
                >
                  {isSelected ? (
                    <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                  ) : null}
                </span>
                <span className="leading-snug">{opt.value}</span>
              </span>
              {opt.isRecommended ? (
                <span className="shrink-0 rounded-[var(--radius-sm)] bg-[var(--surface-0)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]">
                  {indonesian ? "Rekomendasi" : "Recommended"}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        <input
          type="text"
          value={currentState.customText}
          disabled={disabled}
          onChange={(e) => updateCustomText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (resolvedCurrentAnswer) {
                commitStep(false);
              }
            }
          }}
          placeholder={
            indonesian
              ? "Atau tulis jawabanmu sendiri..."
              : "Or type your own answer..."
          }
          className="w-full rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-3 py-2 text-[length:var(--text-sm)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div>
          {safeIndex > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                const prevIdx = Math.max(0, safeIndex - 1);
                setStepIndex(prevIdx);
                onDraftChange?.(prevIdx, draftAnswers);
              }}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {indonesian ? "Kembali" : "Back"}
            </Button>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => commitStep(true)}
          >
            {indonesian ? "Lewati" : "Skip"}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={disabled || !resolvedCurrentAnswer}
            onClick={() => commitStep(false)}
          >
            {isLastStep
              ? indonesian
                ? "Kirim Jawaban"
                : "Submit Answers"
              : indonesian
                ? "Lanjut"
                : "Next"}
          </Button>
        </div>
      </div>
    </div>
  );
}

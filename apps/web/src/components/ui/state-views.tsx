import * as React from "react";
import { AlertCircle, Inbox, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface LoadingSkeletonProps {
  rows?: number;
  className?: string;
}

export function LoadingSkeleton({
  rows = 5,
  className,
}: LoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className={cn(
        "rounded-[var(--radius-lg)] border border-[var(--surface-0)] bg-[var(--bg-mantle)] overflow-hidden",
        className,
      )}
    >
      <div className="border-b border-[var(--surface-0)] px-4 py-3 flex items-center gap-4">
        <div className="h-3.5 w-32 rounded-[var(--radius-sm)] bg-[var(--surface-0)] animate-pulse" />
        <div className="h-3.5 w-20 rounded-[var(--radius-sm)] bg-[var(--surface-0)] animate-pulse" />
        <div className="h-3.5 w-24 rounded-[var(--radius-sm)] bg-[var(--surface-0)] animate-pulse ml-auto" />
      </div>
      <div className="divide-y divide-[var(--surface-0)]">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="px-4 py-3 flex items-center gap-4">
            <div className="h-4 w-48 rounded-[var(--radius-sm)] bg-[var(--surface-0)] animate-pulse" />
            <div className="h-4 w-24 rounded-[var(--radius-sm)] bg-[var(--surface-0)] animate-pulse" />
            <div className="h-4 w-16 rounded-[var(--radius-sm)] bg-[var(--surface-0)] animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center rounded-[var(--radius-lg)]",
        "border border-[var(--surface-0)] bg-[var(--bg-mantle)] px-6 py-10",
        className,
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] text-[var(--text-subtext)]">
        {icon ?? <Inbox className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
      </div>
      <h3 className="text-[length:var(--text-md)] leading-[var(--leading-md)] font-semibold text-[var(--text-primary)]">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
        {description}
      </p>
      {actionLabel && onAction ? (
        <Button
          variant="primary"
          size="md"
          onClick={onAction}
          className="mt-4"
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
  retryLabel = "Retry",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-[var(--radius-lg)]",
        "border border-[var(--status-danger)] bg-[var(--bg-mantle)] p-4",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-danger)]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h3 className="text-[length:var(--text-md)] leading-[var(--leading-md)] font-semibold text-[var(--text-primary)]">
            {title}
          </h3>
          <p className="mt-0.5 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
            {message}
          </p>
        </div>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RotateCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

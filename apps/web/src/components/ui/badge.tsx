import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "outline";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeVariants: Record<BadgeVariant, string> = {
  default:
    "bg-[var(--surface-0)] text-[var(--text-primary)] border-[var(--surface-1)]",
  primary:
    "bg-[var(--surface-0)] text-[var(--accent-primary)] border-[var(--surface-1)]",
  secondary:
    "bg-[var(--bg-mantle)] text-[var(--text-subtext)] border-[var(--surface-0)]",
  info: "bg-[var(--surface-0)] text-[var(--accent-info)] border-[var(--surface-1)]",
  success:
    "bg-[var(--surface-0)] text-[var(--status-success)] border-[var(--surface-1)]",
  warning:
    "bg-[var(--surface-0)] text-[var(--status-warning)] border-[var(--surface-1)]",
  danger:
    "bg-[var(--surface-0)] text-[var(--status-danger)] border-[var(--surface-1)]",
  outline:
    "bg-transparent text-[var(--text-subtext)] border-[var(--surface-1)]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-0.5",
        "text-[length:var(--text-xs)] leading-[var(--leading-xs)] font-medium tracking-normal",
        "whitespace-nowrap",
        badgeVariants[variant],
        className,
      )}
      {...props}
    />
  );
}

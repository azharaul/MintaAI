import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "destructive"
  | "outline";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent-primary)] text-[var(--bg-crust)] font-medium hover:opacity-90 border border-transparent",
  secondary:
    "bg-[var(--surface-0)] text-[var(--text-primary)] border border-[var(--surface-1)] hover:bg-[var(--surface-1)]",
  ghost:
    "bg-transparent text-[var(--text-subtext)] border border-transparent hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]",
  destructive:
    "bg-[var(--status-danger)] text-[var(--bg-crust)] font-medium border border-transparent hover:opacity-90",
  outline:
    "bg-transparent text-[var(--text-primary)] border border-[var(--surface-1)] hover:bg-[var(--surface-0)]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-[length:var(--text-sm)] gap-1.5",
  md: "h-9 px-3.5 text-[length:var(--text-sm)] gap-2",
  lg: "h-10 px-4 text-[length:var(--text-base)] gap-2",
  icon: "h-8 w-8 p-0 justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "secondary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={cn(
          "inline-flex items-center justify-center rounded-[var(--radius-md)] whitespace-nowrap select-none",
          "transition-[background-color,border-color,color,opacity,transform] duration-[var(--dur-micro)] ease-[var(--ease-standard)]",
          "active:translate-y-px disabled:opacity-45 disabled:cursor-not-allowed disabled:active:translate-y-0",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : null}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

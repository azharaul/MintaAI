import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", error, ...props }, ref) => {
    const hasError = Boolean(error) || props["aria-invalid"] === true;

    return (
      <div className="flex flex-col gap-1 w-full min-w-0">
        <input
          ref={ref}
          type={type}
          aria-invalid={hasError || undefined}
          className={cn(
            "h-9 w-full min-w-0 rounded-[var(--radius-md)] border bg-[var(--surface-0)] px-3",
            "text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-primary)]",
            "placeholder:text-[var(--text-subtext)]",
            "transition-[background-color,border-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]",
            "hover:border-[var(--surface-2)]",
            "disabled:opacity-45 disabled:cursor-not-allowed",
            hasError
              ? "border-[var(--status-danger)]"
              : "border-[var(--surface-1)]",
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-[length:var(--text-xs)] leading-[var(--leading-xs)] text-[var(--status-danger)]">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";

"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
      <div className="w-full rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-8 shadow-lg">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-0)] text-[var(--color-yellow)]">
          <AlertTriangle
            className="h-6 w-6"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>
        <p className="mt-4 font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
          Runtime Recovery
        </p>
        <h1 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
          Something went wrong in this view
        </h1>
        <p className="mt-2 text-sm text-[var(--text-subtext)]">
          {error.message || "An unexpected local runtime error occurred."}
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
            Digest: {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--bg-crust)] hover:opacity-90 transition-opacity"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-1)] transition-colors"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            Return to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}

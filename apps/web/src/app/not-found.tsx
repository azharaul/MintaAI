import Link from "next/link";
import { ArrowLeft, Compass, FolderKanban } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
      <div className="rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] p-8 shadow-lg">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-0)] text-[var(--accent-primary)]">
          <Compass className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
          404 · Route Not Found
        </p>
        <h1 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
          This workspace route doesn&apos;t exist
        </h1>
        <p className="mt-2 text-sm text-[var(--text-subtext)]">
          The project, specification, or page you requested could not be found
          in your local MintaAI control plane.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--bg-crust)] hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Overview
          </Link>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-1)] transition-colors"
          >
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            Browse Projects
          </Link>
        </div>
      </div>
    </div>
  );
}

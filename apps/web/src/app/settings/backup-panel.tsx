"use client";

import { useState } from "react";
import {
  CheckCircle2,
  DatabaseBackup,
  Download,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import type { BackupEntry, BackupVerificationResult } from "@mintaai/core";

interface BackupPanelProps {
  initialBackups: BackupEntry[];
}

export function BackupPanel({ initialBackups }: BackupPanelProps) {
  const [backups, setBackups] = useState<BackupEntry[]>(initialBackups);
  const [busy, setBusy] = useState(false);
  const [verifyingAll, setVerifyingAll] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [verifyingFile, setVerifyingFile] = useState<string | null>(null);
  const [verifiedMap, setVerifiedMap] = useState<
    Record<string, BackupVerificationResult>
  >({});
  const [message, setMessage] = useState<string | null>(null);

  const totalSizeKb = Math.round(
    backups.reduce((sum, b) => sum + b.sizeBytes, 0) / 1024,
  );
  const visibleBackups = showAll ? backups : backups.slice(0, 6);

  async function handleCreateBackup() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/backups", { method: "POST" });
      const json = await res.json();
      if (res.ok && json.backup) {
        setBackups((prev) => [json.backup, ...prev]);
        setMessage(
          `Created WAL-consistent SQLite backup "${json.backup.filename}" (${Math.round(json.backup.sizeBytes / 1024)} KB).`,
        );
      } else {
        setMessage(json.message ?? "Failed to create backup.");
      }
    } catch {
      setMessage("Network error while creating backup.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyBackup(filename: string) {
    setVerifyingFile(filename);
    setMessage(null);
    try {
      const res = await fetch("/api/backups/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
      });
      const json = await res.json();
      if (res.ok && json.verification) {
        const v = json.verification as BackupVerificationResult;
        setVerifiedMap((prev) => ({ ...prev, [filename]: v }));
        setMessage(
          `Integrity check for "${filename}": ${v.integrityResult.toUpperCase()} (${v.tableCounts.projects} projects, ${v.tableCounts.tasks} tasks, ${v.tableCounts.memories} memories).`,
        );
      } else {
        setMessage(json?.error?.message ?? "Backup verification failed.");
      }
    } catch {
      setMessage("Network error while verifying backup.");
    } finally {
      setVerifyingFile(null);
    }
  }

  async function handleVerifyAll() {
    if (visibleBackups.length === 0) return;
    setVerifyingAll(true);
    setMessage(null);
    let passed = 0;
    let failed = 0;
    for (const entry of visibleBackups) {
      setVerifyingFile(entry.filename);
      try {
        const res = await fetch("/api/backups/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: entry.filename }),
        });
        const json = await res.json();
        if (res.ok && json.verification) {
          const v = json.verification as BackupVerificationResult;
          setVerifiedMap((prev) => ({ ...prev, [entry.filename]: v }));
          if (v.ok) passed += 1;
          else failed += 1;
        } else {
          failed += 1;
        }
      } catch {
        failed += 1;
      }
    }
    setVerifyingFile(null);
    setVerifyingAll(false);
    setMessage(
      `Batch integrity check complete: ${passed}/${visibleBackups.length} passed${failed > 0 ? `, ${failed} failed` : ""}.`,
    );
  }

  return (
    <section className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <DatabaseBackup className="h-4 w-4 text-[var(--color-sapphire)]" />
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Local Backup &amp; Redacted Snapshot
            </h2>
            {backups.length > 0 && (
              <span className="rounded-full border border-[var(--color-surface1)] bg-[var(--color-base)] px-2 py-0.5 font-mono text-[11px] text-[var(--color-subtext0)]">
                {backups.length} file{backups.length === 1 ? "" : "s"} ·{" "}
                {Math.max(1, totalSizeKb)} KB
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[var(--color-subtext0)]">
            Create an online WAL-safe SQLite backup via <code>VACUUM INTO</code>
            , verify integrity with <code>PRAGMA integrity_check</code>, or
            export a secret-redacted JSON snapshot.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateBackup}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-sapphire)] px-3.5 py-2 text-xs font-semibold text-[var(--color-crust)] hover:opacity-90 disabled:opacity-50"
          >
            <HardDrive className="h-3.5 w-3.5" />
            {busy ? "Creating..." : "Create SQLite Backup"}
          </button>
          {backups.length > 0 && (
            <button
              type="button"
              disabled={verifyingAll || busy}
              onClick={handleVerifyAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3.5 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)] disabled:opacity-50"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-teal)]" />
              {verifyingAll ? "Verifying..." : "Verify All"}
            </button>
          )}
          <a
            href="/api/backups/export"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-3.5 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON Snapshot
          </a>
        </div>
      </div>

      {message && (
        <p className="rounded-lg border border-[var(--color-green)]/40 bg-[var(--color-green)]/10 px-3 py-2 text-xs text-[var(--color-green)]">
          {message}
        </p>
      )}

      {backups.length === 0 ? (
        <p className="text-xs text-[var(--color-overlay1)]">
          No local backups created yet. Backups are saved under{" "}
          <code>./data/backups/</code>.
        </p>
      ) : (
        <div className="space-y-1.5">
          {visibleBackups.map((b) => {
            const verified = verifiedMap[b.filename];
            return (
              <div
                key={b.filename}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate font-mono text-[var(--color-text)]">
                    {b.filename}
                  </span>
                  {verified?.ok && (
                    <span className="inline-flex items-center gap-1 rounded bg-[var(--color-green)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-green)]">
                      <CheckCircle2 className="h-3 w-3" />
                      OK
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[var(--color-subtext0)]">
                    {Math.max(1, Math.round(b.sizeBytes / 1024))} KB ·{" "}
                    {new Date(b.createdAt).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    disabled={verifyingFile === b.filename}
                    onClick={() => handleVerifyBackup(b.filename)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--color-surface1)] bg-[var(--color-surface0)] px-2 py-1 text-[11px] font-medium text-[var(--color-text)] hover:bg-[var(--color-surface1)] disabled:opacity-50"
                  >
                    <ShieldCheck className="h-3 w-3 text-[var(--color-teal)]" />
                    {verifyingFile === b.filename ? "Checking..." : "Verify"}
                  </button>
                </div>
              </div>
            );
          })}
          {backups.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="pt-1 text-xs font-medium text-[var(--color-sapphire)] hover:underline"
            >
              {showAll
                ? "Show fewer backups"
                : `Show all ${backups.length} backups`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

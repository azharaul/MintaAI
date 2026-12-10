"use client";

import { useState } from "react";
import { DatabaseBackup, Download, HardDrive } from "lucide-react";
import type { BackupEntry } from "@mintaai/core";

interface BackupPanelProps {
  initialBackups: BackupEntry[];
}

export function BackupPanel({ initialBackups }: BackupPanelProps) {
  const [backups, setBackups] = useState<BackupEntry[]>(initialBackups);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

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

  return (
    <section className="rounded-xl border border-[var(--color-surface1)] bg-[var(--color-mantle)] p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <DatabaseBackup className="h-4 w-4 text-[var(--color-sapphire)]" />
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Local Backup &amp; Redacted Snapshot
            </h2>
          </div>
          <p className="mt-1 text-xs text-[var(--color-subtext0)]">
            Create an online WAL-safe SQLite backup via <code>VACUUM INTO</code>{" "}
            or export a secret-redacted JSON workspace snapshot.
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
          {backups.slice(0, 6).map((b) => (
            <div
              key={b.filename}
              className="flex items-center justify-between rounded-lg border border-[var(--color-surface1)] bg-[var(--color-base)] px-3 py-2 text-xs"
            >
              <span className="font-mono text-[var(--color-text)]">
                {b.filename}
              </span>
              <span className="text-[var(--color-subtext0)]">
                {Math.max(1, Math.round(b.sizeBytes / 1024))} KB ·{" "}
                {new Date(b.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

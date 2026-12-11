"use client";

import * as React from "react";
import {
  ArrowUp,
  Check,
  Folder,
  FolderSearch,
  HardDrive,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface BrowseResponse {
  currentPath: string;
  parentPath: string | null;
  roots: Array<{ label: string; path: string }>;
  directories: Array<{ name: string; path: string }>;
}

export interface FolderPickerInputProps {
  value: string;
  onChange: (nextPath: string) => void;
  placeholder?: string;
  title?: string;
  id?: string;
  required?: boolean;
  className?: string;
}

export function FolderPickerInput({
  value,
  onChange,
  placeholder = "e.g. D:\\Projects\\my-app",
  title = "Select Project Folder",
  id,
  required,
  className,
}: FolderPickerInputProps) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [loadingDirs, setLoadingDirs] = React.useState(false);
  const [browseError, setBrowseError] = React.useState<string | null>(null);
  const [browseData, setBrowseData] = React.useState<BrowseResponse | null>(
    null,
  );
  const [filterText, setFilterText] = React.useState("");

  async function loadDirectory(targetPath?: string) {
    setLoadingDirs(true);
    setBrowseError(null);
    try {
      const qs = targetPath ? `?path=${encodeURIComponent(targetPath)}` : "";
      const res = await fetch(`/api/system/browse-dirs${qs}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setBrowseError(data.message ?? "Could not open folder");
        return;
      }
      setBrowseData(data as BrowseResponse);
      setFilterText("");
    } catch (err) {
      setBrowseError(
        err instanceof Error ? err.message : "Failed to browse folders",
      );
    } finally {
      setLoadingDirs(false);
    }
  }

  async function handleOpenInAppBrowser() {
    setModalOpen(true);
    await loadDirectory(value.trim() || undefined);
  }

  const visibleDirs = React.useMemo(() => {
    if (!browseData) return [];
    const needle = filterText.trim().toLowerCase();
    if (!needle) return browseData.directories;
    return browseData.directories.filter((d) =>
      d.name.toLowerCase().includes(needle),
    );
  }, [browseData, filterText]);

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <Input
          id={id}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="font-mono flex-1"
        />
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={handleOpenInAppBrowser}
          title="Pilih folder dari perangkat ini"
          aria-label="Browse folders"
          className="shrink-0 px-2.5"
        >
          <FolderSearch className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="flex max-h-[80vh] w-full max-w-xl flex-col rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--surface-0)] px-4 py-3">
              <div>
                <h2 className="text-[length:var(--text-base)] font-semibold text-[var(--text-primary)]">
                  {title}
                </h2>
                <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  Navigate to a folder and click &ldquo;Select This
                  Folder&rdquo;.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setModalOpen(false)}
                aria-label="Close folder browser"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="flex flex-col gap-2.5 border-b border-[var(--surface-0)] px-4 py-3">
              {browseData?.roots && browseData.roots.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {browseData.roots.map((root) => (
                    <button
                      key={root.path}
                      type="button"
                      onClick={() => loadDirectory(root.path)}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-2 py-1 text-[length:var(--text-xs)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                    >
                      <HardDrive className="h-3 w-3 text-[var(--accent-primary)]" />
                      {root.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!browseData?.parentPath || loadingDirs}
                  onClick={() => {
                    if (browseData?.parentPath) {
                      void loadDirectory(browseData.parentPath);
                    }
                  }}
                  title="Go up one folder"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Up
                </Button>
                <div className="min-w-0 flex-1 truncate rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2.5 py-1.5 font-mono text-[length:var(--text-xs)] text-[var(--text-primary)]">
                  {browseData?.currentPath ?? "Loading..."}
                </div>
              </div>

              <Input
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter folders in this directory..."
                aria-label="Filter folders"
              />
            </div>

            <div className="flex-1 overflow-y-auto px-2 py-2">
              {browseError ? (
                <div
                  role="alert"
                  className="mx-2 my-2 rounded-[var(--radius-sm)] border border-[var(--status-danger)] bg-[var(--bg-base)] px-3 py-2 text-[length:var(--text-xs)] text-[var(--status-danger)]"
                >
                  {browseError}
                </div>
              ) : null}

              {loadingDirs ? (
                <div className="flex items-center justify-center gap-2 py-10 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Loading folders...
                </div>
              ) : visibleDirs.length === 0 ? (
                <p className="py-8 text-center text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  No subfolders found here. You can still select the current
                  folder below.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {visibleDirs.map((dir) => (
                    <li key={dir.path}>
                      <button
                        type="button"
                        onClick={() => loadDirectory(dir.path)}
                        className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-left text-[length:var(--text-sm)] text-[var(--text-primary)] hover:bg-[var(--surface-0)]"
                      >
                        <Folder
                          className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                          aria-hidden="true"
                        />
                        <span className="truncate">{dir.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[var(--surface-0)] px-4 py-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!browseData?.currentPath}
                onClick={() => {
                  if (browseData?.currentPath) {
                    onChange(browseData.currentPath);
                    setModalOpen(false);
                  }
                }}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Select This Folder
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

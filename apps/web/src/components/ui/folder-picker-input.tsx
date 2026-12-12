"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowUp,
  Check,
  Folder,
  FolderPlus,
  FolderSearch,
  HardDrive,
  Loader2,
  Pencil,
  Trash2,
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

interface PendingDeleteState {
  name: string;
  path: string;
  nonEmptyItemCount: number | null;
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

  // Create new folder state
  const [showNewFolder, setShowNewFolder] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState("");
  const [creatingFolder, setCreatingFolder] = React.useState(false);
  const newFolderInputRef = React.useRef<HTMLInputElement | null>(null);

  // Rename folder state
  const [renamingPath, setRenamingPath] = React.useState<string | null>(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [renamingBusy, setRenamingBusy] = React.useState(false);

  // Delete folder state
  const [pendingDelete, setPendingDelete] =
    React.useState<PendingDeleteState | null>(null);
  const [deletingBusy, setDeletingBusy] = React.useState(false);

  async function loadDirectory(targetPath?: string) {
    setLoadingDirs(true);
    setBrowseError(null);
    setRenamingPath(null);
    setPendingDelete(null);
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
    setShowNewFolder(false);
    setNewFolderName("");
    setRenamingPath(null);
    setPendingDelete(null);
    await loadDirectory(value.trim() || undefined);
  }

  function handleOpenNewFolder() {
    setBrowseError(null);
    setRenamingPath(null);
    setPendingDelete(null);
    setShowNewFolder(true);
    setNewFolderName("");
    requestAnimationFrame(() => {
      newFolderInputRef.current?.focus();
    });
  }

  async function handleCreateFolder() {
    if (!browseData?.currentPath) return;
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setBrowseError("Folder name cannot be empty.");
      return;
    }
    setCreatingFolder(true);
    setBrowseError(null);
    try {
      const res = await fetch("/api/system/browse-dirs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentPath: browseData.currentPath,
          folderName: trimmed,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        createdPath?: string;
        message?: string;
      };
      if (!res.ok) {
        setBrowseError(data.message ?? "Failed to create new folder.");
        return;
      }
      setShowNewFolder(false);
      setNewFolderName("");
      await loadDirectory(data.createdPath ?? browseData.currentPath);
    } catch (err) {
      setBrowseError(
        err instanceof Error ? err.message : "Failed to create new folder.",
      );
    } finally {
      setCreatingFolder(false);
    }
  }

  function startRename(dir: { name: string; path: string }) {
    setBrowseError(null);
    setShowNewFolder(false);
    setPendingDelete(null);
    setRenamingPath(dir.path);
    setRenameValue(dir.name);
  }

  async function handleConfirmRename(targetPath: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setBrowseError("New folder name cannot be empty.");
      return;
    }
    setRenamingBusy(true);
    setBrowseError(null);
    try {
      const res = await fetch("/api/system/browse-dirs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPath,
          newName: trimmed,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        renamedPath?: string;
        message?: string;
      };
      if (!res.ok) {
        setBrowseError(data.message ?? "Failed to rename folder.");
        return;
      }
      if (
        data.renamedPath &&
        value.trim().toLowerCase() === targetPath.toLowerCase()
      ) {
        onChange(data.renamedPath);
      }
      setRenamingPath(null);
      setRenameValue("");
      if (browseData?.currentPath) {
        await loadDirectory(browseData.currentPath);
      }
    } catch (err) {
      setBrowseError(
        err instanceof Error ? err.message : "Failed to rename folder.",
      );
    } finally {
      setRenamingBusy(false);
    }
  }

  function requestDelete(dir: { name: string; path: string }) {
    setBrowseError(null);
    setShowNewFolder(false);
    setRenamingPath(null);
    setPendingDelete({
      name: dir.name,
      path: dir.path,
      nonEmptyItemCount: null,
    });
  }

  async function handleConfirmDelete(allowNonEmpty: boolean) {
    if (!pendingDelete) return;
    setDeletingBusy(true);
    setBrowseError(null);
    try {
      const res = await fetch("/api/system/browse-dirs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPath: pendingDelete.path,
          confirm: true,
          allowNonEmpty,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        code?: string;
        itemCount?: number;
        message?: string;
      };
      if (res.status === 409 && data.code === "DIRECTORY_NOT_EMPTY") {
        setPendingDelete({
          ...pendingDelete,
          nonEmptyItemCount: data.itemCount ?? 1,
        });
        return;
      }
      if (!res.ok) {
        setBrowseError(data.message ?? "Failed to delete folder.");
        return;
      }
      if (value.trim().toLowerCase() === pendingDelete.path.toLowerCase()) {
        onChange("");
      }
      setPendingDelete(null);
      if (browseData?.currentPath) {
        await loadDirectory(browseData.currentPath);
      }
    } catch (err) {
      setBrowseError(
        err instanceof Error ? err.message : "Failed to delete folder.",
      );
    } finally {
      setDeletingBusy(false);
    }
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
          title="Browse or manage folders on this device"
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
          <div className="flex max-h-[82vh] w-full max-w-xl flex-col rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--surface-0)] px-4 py-3">
              <div>
                <h2 className="text-[length:var(--text-base)] font-semibold text-[var(--text-primary)]">
                  {title}
                </h2>
                <p className="text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                  Browse folders, create a new folder, or rename and delete
                  folders directly here.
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
                  title="Go up one folder level"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Up
                </Button>
                <div className="min-w-0 flex-1 truncate rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--bg-base)] px-2.5 py-1.5 font-mono text-[length:var(--text-xs)] text-[var(--text-primary)]">
                  {browseData?.currentPath ?? "Loading..."}
                </div>
                <Button
                  type="button"
                  variant={showNewFolder ? "primary" : "secondary"}
                  size="sm"
                  disabled={!browseData?.currentPath || loadingDirs}
                  onClick={() => {
                    if (showNewFolder) {
                      setShowNewFolder(false);
                      setNewFolderName("");
                    } else {
                      handleOpenNewFolder();
                    }
                  }}
                  title="Create a new folder inside the current directory"
                >
                  <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  New Folder
                </Button>
              </div>

              {showNewFolder ? (
                <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--accent-primary)]/40 bg-[var(--bg-base)] p-2">
                  <FolderPlus
                    className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <Input
                    ref={newFolderInputRef}
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleCreateFolder();
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        setShowNewFolder(false);
                        setNewFolderName("");
                      }
                    }}
                    placeholder="New folder name (e.g. my-project)..."
                    aria-label="New folder name"
                    className="h-8 flex-1 text-[length:var(--text-xs)]"
                    disabled={creatingFolder}
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    isLoading={creatingFolder}
                    onClick={() => void handleCreateFolder()}
                  >
                    Create
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={creatingFolder}
                    onClick={() => {
                      setShowNewFolder(false);
                      setNewFolderName("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              ) : null}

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

              {pendingDelete ? (
                <div
                  role="alertdialog"
                  aria-label={`Confirm delete folder ${pendingDelete.name}`}
                  className="mx-2 my-2 rounded-[var(--radius-md)] border border-[var(--status-danger)]/60 bg-[var(--bg-base)] p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-danger)]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]">
                        {pendingDelete.nonEmptyItemCount !== null
                          ? `Folder "${pendingDelete.name}" is not empty (${pendingDelete.nonEmptyItemCount} ${pendingDelete.nonEmptyItemCount === 1 ? "item" : "items"} inside)!`
                          : `Delete folder "${pendingDelete.name}" from disk?`}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-subtext)]">
                        {pendingDelete.path}
                      </p>
                      {pendingDelete.nonEmptyItemCount !== null ? (
                        <p className="mt-1 text-[11px] text-[var(--status-danger)]">
                          All files and subfolders inside this folder will be
                          permanently deleted and cannot be recovered.
                        </p>
                      ) : null}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          isLoading={deletingBusy}
                          onClick={() =>
                            void handleConfirmDelete(
                              pendingDelete.nonEmptyItemCount !== null,
                            )
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {pendingDelete.nonEmptyItemCount !== null
                            ? "Delete Permanently with Contents"
                            : "Delete Folder"}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={deletingBusy}
                          onClick={() => setPendingDelete(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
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
                  No subfolders found here. Click &ldquo;New Folder&rdquo; to
                  create one or select the current folder below.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {visibleDirs.map((dir) => {
                    const isRenaming = renamingPath === dir.path;
                    return (
                      <li
                        key={dir.path}
                        className="group flex items-center gap-1 rounded-[var(--radius-sm)] pr-1.5 hover:bg-[var(--surface-0)]"
                      >
                        {isRenaming ? (
                          <div className="flex flex-1 items-center gap-1.5 px-2 py-1.5">
                            <Folder
                              className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                              aria-hidden="true"
                            />
                            <Input
                              autoFocus
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleConfirmRename(dir.path);
                                } else if (e.key === "Escape") {
                                  e.preventDefault();
                                  setRenamingPath(null);
                                  setRenameValue("");
                                }
                              }}
                              aria-label={`Rename ${dir.name}`}
                              className="h-7 flex-1 text-[length:var(--text-xs)]"
                              disabled={renamingBusy}
                            />
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              isLoading={renamingBusy}
                              onClick={() => void handleConfirmRename(dir.path)}
                              title="Save new name"
                            >
                              <Check
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={renamingBusy}
                              onClick={() => {
                                setRenamingPath(null);
                                setRenameValue("");
                              }}
                              title="Cancel rename"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => loadDirectory(dir.path)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-[length:var(--text-sm)] text-[var(--text-primary)]"
                            >
                              <Folder
                                className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                                aria-hidden="true"
                              />
                              <span className="truncate">{dir.name}</span>
                            </button>
                            <div className="flex shrink-0 items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startRename(dir);
                                }}
                                aria-label={`Rename folder ${dir.name}`}
                                title="Rename folder"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-subtext)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)]"
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  requestDelete(dir);
                                }}
                                aria-label={`Delete folder ${dir.name}`}
                                title="Delete folder"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-subtext)] hover:bg-[var(--status-danger)]/15 hover:text-[var(--status-danger)]"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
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

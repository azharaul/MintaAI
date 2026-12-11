"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Brain,
  CheckSquare,
  CornerDownLeft,
  Database,
  Download,
  FileText,
  FolderKanban,
  Loader2,
  Plus,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { WORKSPACE_NAV_ITEMS } from "./nav-config";

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SearchHit {
  id: string;
  kind: "project" | "task" | "spec" | "note" | "memory";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
}

interface PaletteEntry {
  id: string;
  group:
    | "Quick Actions"
    | "Navigation"
    | "Projects"
    | "Tasks"
    | "Specifications"
    | "Knowledge & Memory";
  title: string;
  subtitle?: string;
  href?: string;
  action?: () => void;
  badge?: string;
  disabled?: boolean;
  icon: LucideIcon;
}

const KIND_META: Record<
  SearchHit["kind"],
  {
    group: PaletteEntry["group"];
    icon: PaletteEntry["icon"];
  }
> = {
  project: { group: "Projects", icon: FolderKanban },
  task: { group: "Tasks", icon: CheckSquare },
  spec: { group: "Specifications", icon: BookOpen },
  note: { group: "Knowledge & Memory", icon: FileText },
  memory: { group: "Knowledge & Memory", icon: Brain },
};

function triggerDownload(url: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [remoteHits, setRemoteHits] = React.useState<SearchHit[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      const id = window.requestAnimationFrame(() => {
        setQuery("");
        setSelectedIndex(0);
        setRemoteHits([]);
        setIsSearching(false);
        inputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(id);
    }
    return undefined;
  }, [open]);

  React.useEffect(() => {
    if (!open) return undefined;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return undefined;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          {
            signal: controller.signal,
          },
        );
        if (!res.ok) {
          setRemoteHits([]);
          return;
        }
        const data = (await res.json()) as { results?: SearchHit[] };
        setRemoteHits(Array.isArray(data.results) ? data.results : []);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setRemoteHits([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const trimmedQuery = query.trim();
  const activeSearching = trimmedQuery.length >= 2 && isSearching;

  const entries = React.useMemo<PaletteEntry[]>(() => {
    const q = trimmedQuery.toLowerCase();
    const allQuickActions: PaletteEntry[] = [
      {
        id: "action:new-project",
        group: "Quick Actions",
        title: "Create New Project",
        subtitle: "Register a local project and workspace path",
        href: "/projects?new=1",
        badge: "Action",
        icon: Plus,
      },
      {
        id: "action:wal-backup",
        group: "Quick Actions",
        title: "Create SQLite WAL Backup",
        subtitle: "Trigger online VACUUM INTO snapshot and open Settings",
        badge: "Backup",
        icon: Database,
        action: () => {
          void fetch("/api/backups", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          }).finally(() => {
            router.push("/settings");
          });
        },
      },
      {
        id: "action:export-activity-csv",
        group: "Quick Actions",
        title: "Download Activity Audit CSV",
        subtitle: "OWASP-safe RFC-4180 export of recent activity logs",
        badge: "CSV",
        icon: Download,
        action: () => {
          triggerDownload(
            "/api/activity/export?format=csv",
            "mintaai-activity.csv",
          );
        },
      },
      {
        id: "action:export-snapshot-json",
        group: "Quick Actions",
        title: "Download Redacted JSON Snapshot",
        subtitle: "Secret-redacted workspace backup from /api/backups/export",
        badge: "JSON",
        icon: Download,
        action: () => {
          triggerDownload(
            "/api/backups/export",
            "mintaai-workspace-snapshot.json",
          );
        },
      },
    ];
    const quickActions = allQuickActions.filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false) ||
        (item.badge?.toLowerCase().includes(q) ?? false)
      );
    });

    const navEntries: PaletteEntry[] = WORKSPACE_NAV_ITEMS.filter((item) => {
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        (item.plannedPhase?.toLowerCase().includes(q) ?? false)
      );
    }).map((item) => ({
      id: `nav:${item.id}`,
      group: "Navigation",
      title: item.label,
      subtitle: item.description,
      href: item.href,
      badge: item.plannedPhase,
      disabled: Boolean(item.plannedPhase),
      icon: item.icon,
    }));

    const activeRemoteHits = trimmedQuery.length >= 2 ? remoteHits : [];
    const dynamicEntries: PaletteEntry[] = activeRemoteHits.map((hit) => {
      const meta = KIND_META[hit.kind];
      return {
        id: hit.id,
        group: meta.group,
        title: hit.title,
        subtitle: hit.subtitle,
        href: hit.href,
        badge: hit.badge,
        icon: meta.icon,
      };
    });

    return [...quickActions, ...navEntries, ...dynamicEntries];
  }, [trimmedQuery, remoteHits, router]);

  const safeSelectedIndex =
    entries.length === 0 ? 0 : Math.min(selectedIndex, entries.length - 1);

  const handleSelect = React.useCallback(
    (entry: PaletteEntry) => {
      if (entry.disabled) {
        return;
      }
      onOpenChange(false);
      if (entry.action) {
        entry.action();
        return;
      }
      if (entry.href) {
        router.push(entry.href);
      }
    },
    [onOpenChange, router],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onOpenChange(false);
      return;
    }

    if (entries.length === 0) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % entries.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + entries.length) % entries.length);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const target = entries[safeSelectedIndex];
      if (target) {
        handleSelect(target);
      }
    }
  };

  if (!open) {
    return null;
  }

  // Group entries while preserving global index for keyboard navigation
  const grouped: Array<{
    group: PaletteEntry["group"];
    items: Array<{ entry: PaletteEntry; index: number }>;
  }> = [];
  entries.forEach((entry, index) => {
    const existing = grouped.find((g) => g.group === entry.group);
    if (existing) {
      existing.items.push({ entry, index });
    } else {
      grouped.push({ group: entry.group, items: [{ entry, index }] });
    }
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4"
    >
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 bg-[var(--bg-crust)]/80"
      />

      <div className="relative z-10 w-full max-w-xl rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] overflow-hidden">
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 border-b border-[var(--surface-0)] px-3.5 h-11">
          {activeSearching ? (
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-[var(--accent-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <Search
              className="h-4 w-4 shrink-0 text-[var(--text-subtext)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              const nextVal = e.target.value;
              setQuery(nextVal);
              setSelectedIndex(0);
              if (nextVal.trim().length < 2) {
                setRemoteHits([]);
                setIsSearching(false);
              }
            }}
            placeholder="Search routes, projects, tasks, Obsidian notes, or memories..."
            aria-label="Search commands, projects, tasks, and knowledge"
            className="flex-1 min-w-0 rounded-[var(--radius-sm)] bg-transparent text-[length:var(--text-base)] text-[var(--text-primary)] placeholder:text-[var(--text-subtext)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close command palette"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-2">
          {entries.length === 0 ? (
            <div className="px-3 py-6 text-center text-[length:var(--text-sm)] text-[var(--text-subtext)]">
              {activeSearching
                ? "Searching local workspace..."
                : "No matching routes, projects, tasks, or knowledge items found."}
            </div>
          ) : (
            <div
              role="listbox"
              aria-label="Search results"
              className="space-y-2.5"
            >
              {grouped.map((section) => (
                <div key={section.group}>
                  <div className="px-3 pb-1 text-[11px] font-medium text-[var(--text-subtext)]">
                    {section.group}
                  </div>
                  <ul className="space-y-0.5">
                    {section.items.map(({ entry, index }) => {
                      const Icon = entry.icon;
                      const isSelected = index === safeSelectedIndex;

                      return (
                        <li
                          key={entry.id}
                          role="option"
                          aria-selected={isSelected}
                        >
                          <button
                            type="button"
                            disabled={entry.disabled}
                            aria-disabled={entry.disabled || undefined}
                            onMouseEnter={() => setSelectedIndex(index)}
                            onClick={() => handleSelect(entry)}
                            className={cn(
                              "flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left",
                              "transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]",
                              isSelected
                                ? "bg-[var(--surface-0)] text-[var(--text-primary)]"
                                : "text-[var(--text-subtext)]",
                              entry.disabled
                                ? "opacity-60 cursor-not-allowed"
                                : "hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]",
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Icon
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  isSelected && !entry.disabled
                                    ? "text-[var(--accent-primary)]"
                                    : "text-current",
                                )}
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <div className="text-[length:var(--text-sm)] font-medium text-[var(--text-primary)] truncate">
                                  {entry.title}
                                </div>
                                {entry.subtitle ? (
                                  <div className="text-[length:var(--text-xs)] text-[var(--text-subtext)] truncate">
                                    {entry.subtitle}
                                  </div>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {entry.badge ? (
                                <Badge variant="secondary" className="shrink-0">
                                  {entry.badge}
                                </Badge>
                              ) : null}
                              {isSelected && !entry.disabled ? (
                                <CornerDownLeft
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-secondary)]"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                              ) : null}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--surface-0)] bg-[var(--bg-crust)] px-3.5 py-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
          <div className="flex items-center gap-3">
            <span>Type 2+ chars for live FTS5 & project search</span>
            <span>Enter to open</span>
          </div>
          <kbd className="rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-1.5 py-0.5 font-mono text-[var(--accent-secondary)]">
            Esc
          </kbd>
        </div>
      </div>
    </div>
  );
}

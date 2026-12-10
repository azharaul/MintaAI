"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { WORKSPACE_NAV_ITEMS, type NavItem } from "./nav-config";

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const filteredItems = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return WORKSPACE_NAV_ITEMS;
    }
    return WORKSPACE_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        (item.plannedPhase?.toLowerCase().includes(q) ?? false),
    );
  }, [query]);

  React.useEffect(() => {
    if (open) {
      const id = window.requestAnimationFrame(() => {
        setQuery("");
        setSelectedIndex(0);
        inputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(id);
    }
    return undefined;
  }, [open]);

  const handleSelect = React.useCallback(
    (item: NavItem) => {
      if (item.plannedPhase) {
        return;
      }
      onOpenChange(false);
      router.push(item.href);
    },
    [onOpenChange, router],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onOpenChange(false);
      return;
    }

    if (filteredItems.length === 0) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + filteredItems.length) % filteredItems.length,
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const target = filteredItems[selectedIndex];
      if (target) {
        handleSelect(target);
      }
    }
  };

  if (!open) {
    return null;
  }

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

      <div className="relative z-10 w-full max-w-lg rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] overflow-hidden">
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 border-b border-[var(--surface-0)] px-3.5 h-11">
          <Search
            className="h-4 w-4 shrink-0 text-[var(--text-subtext)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Jump to workspace route..."
            aria-label="Search commands and routes"
            className="flex-1 min-w-0 bg-transparent text-[length:var(--text-base)] text-[var(--text-primary)] placeholder:text-[var(--text-subtext)] focus:outline-none"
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
        <div className="max-h-80 overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="px-3 py-6 text-center text-[length:var(--text-sm)] text-[var(--text-subtext)]">
              No matching routes found.
            </div>
          ) : (
            <ul
              role="listbox"
              aria-label="Available routes"
              className="space-y-1"
            >
              {filteredItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === selectedIndex;
                const isPlanned = Boolean(item.plannedPhase);

                return (
                  <li key={item.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      disabled={isPlanned}
                      aria-disabled={isPlanned || undefined}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleSelect(item)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left",
                        "transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]",
                        isSelected
                          ? "bg-[var(--surface-0)] text-[var(--text-primary)]"
                          : "text-[var(--text-subtext)]",
                        isPlanned
                          ? "opacity-60 cursor-not-allowed"
                          : "hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isSelected && !isPlanned
                              ? "text-[var(--accent-primary)]"
                              : "text-current",
                          )}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-[length:var(--text-sm)] font-medium text-[var(--text-primary)] truncate">
                            {item.label}
                          </div>
                          {item.description ? (
                            <div className="text-[length:var(--text-xs)] text-[var(--text-subtext)] truncate">
                              {item.description}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {item.plannedPhase ? (
                        <Badge variant="secondary" className="shrink-0">
                          {item.plannedPhase}
                        </Badge>
                      ) : isSelected ? (
                        <CornerDownLeft
                          className="h-3.5 w-3.5 shrink-0 text-[var(--accent-secondary)]"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--surface-0)] bg-[var(--bg-crust)] px-3.5 py-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
          <div className="flex items-center gap-3">
            <span>Navigate with arrows</span>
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

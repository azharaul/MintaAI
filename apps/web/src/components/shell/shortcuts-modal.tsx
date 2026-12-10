"use client";

import * as React from "react";
import Link from "next/link";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const KEYBOARD_SHORTCUTS = [
  {
    keys: ["Ctrl", "K"],
    altKeys: ["Cmd", "K"],
    label: "Open Global Search & Command Palette",
    description:
      "Search projects, specs, tasks, memories, and Obsidian notes across the workspace.",
  },
  {
    keys: ["Ctrl", "B"],
    altKeys: ["Cmd", "B"],
    label: "Toggle Sidebar Collapse",
    description: "Expand or collapse the left navigation rail.",
  },
  {
    keys: ["?"],
    altKeys: null,
    label: "Toggle Keyboard Shortcuts Help",
    description: "Open or dismiss this operator shortcuts reference.",
  },
  {
    keys: ["Esc"],
    altKeys: null,
    label: "Dismiss Active Overlay",
    description:
      "Close the command palette, shortcuts modal, or mobile drawer.",
  },
];

const QUICK_ROUTES = [
  { href: "/", label: "Overview", chord: "G O" },
  { href: "/projects", label: "Projects", chord: "G P" },
  { href: "/planner", label: "Planner & Chat", chord: "G L" },
  { href: "/knowledge", label: "Knowledge Hub", chord: "G K" },
  { href: "/agents", label: "Agents & MCP", chord: "G A" },
  { href: "/activity", label: "Activity Log", chord: "G T" },
  { href: "/integrations", label: "Integrations", chord: "G I" },
  { href: "/settings", label: "Settings", chord: "G S" },
];

export function ShortcutsModal({ open, onOpenChange }: ShortcutsModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg rounded-[var(--radius-lg)] border border-[var(--surface-1)] bg-[var(--bg-mantle)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--surface-0)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Keyboard
              className="h-4 w-4 text-[var(--accent-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <h2
              id="shortcuts-modal-title"
              className="text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]"
            >
              Operator Keyboard Shortcuts
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close shortcuts dialog"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <ul className="space-y-3">
            {KEYBOARD_SHORTCUTS.map((item) => (
              <li
                key={item.label}
                className="flex items-start justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)]/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-[length:var(--text-sm)] font-medium text-[var(--text-primary)]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
                    {item.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 pt-0.5">
                  {item.keys.map((key, idx) => (
                    <React.Fragment key={`${item.label}-${key}`}>
                      {idx > 0 ? (
                        <span className="text-[length:var(--text-xs)] text-[var(--text-muted)]">
                          +
                        </span>
                      ) : null}
                      <kbd className="rounded-[var(--radius-sm)] border border-[var(--surface-2)] bg-[var(--bg-mantle)] px-1.5 py-0.5 font-mono text-[length:var(--text-xs)] text-[var(--accent-secondary)]">
                        {key}
                      </kbd>
                    </React.Fragment>
                  ))}
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-2">
            <p className="text-[length:var(--text-xs)] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Quick Jump Routes (Press G then Key)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_ROUTES.map((route) => (
                <Link
                  key={route.href}
                  href={route.href}
                  onClick={() => onOpenChange(false)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-2.5 py-1 text-[length:var(--text-xs)] font-medium text-[var(--text-subtext)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                >
                  <span>{route.label}</span>
                  <kbd className="rounded bg-[var(--bg-mantle)] px-1 py-0.5 font-mono text-[10px] text-[var(--accent-secondary)]">
                    {route.chord}
                  </kbd>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

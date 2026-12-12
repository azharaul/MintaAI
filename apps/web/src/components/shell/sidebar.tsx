"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, TerminalSquare, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  extractProjectIdFromPath,
  PROJECT_SUB_NAV_GROUPS,
  PROJECT_SUB_NAV_ITEMS,
  SPEC_ROUTE_SEGMENTS,
  WORKSPACE_NAV_ITEMS,
} from "./nav-config";

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname() ?? "/";
  const activeProjectId = extractProjectIdFromPath(pathname);

  const isRouteActive = (href: string): boolean => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-[var(--bg-mantle)] border-r border-[var(--surface-0)]">
      {/* Brand + Collapse Header */}
      <div
        className={cn(
          "flex h-12 shrink-0 items-center border-b border-[var(--surface-0)]",
          isCompact ? "justify-center px-2" : "justify-between px-3",
        )}
      >
        {!isCompact ? (
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2 rounded-[var(--radius-md)] px-1.5 py-1 text-[length:var(--text-base)] font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-0)]"
          >
            <TerminalSquare
              className="h-4 w-4 text-[var(--accent-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>MintaAI</span>
          </Link>
        ) : null}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={
            collapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"
          }
          className={cn(
            "hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)]",
            "text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]",
            "transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]",
          )}
        >
          {collapsed ? (
            <PanelLeftOpen
              className="h-4 w-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <PanelLeftClose
              className="h-4 w-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className={cn(
            "inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-[var(--radius-md)]",
            "text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]",
          )}
        >
          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 overflow-y-auto px-2 py-3 space-y-5"
      >
        <ul className="space-y-1">
          {WORKSPACE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.href);

            if (item.plannedPhase) {
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title={`${item.label} — ${item.plannedPhase}`}
                    className={cn(
                      "flex w-full items-center rounded-[var(--radius-md)] text-[length:var(--text-sm)] leading-[var(--leading-sm)]",
                      "text-[var(--text-muted)] opacity-65 cursor-not-allowed",
                      isCompact
                        ? "justify-center h-9 px-0"
                        : "justify-between h-8 px-2.5",
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      {!isCompact ? (
                        <span className="truncate">{item.label}</span>
                      ) : null}
                    </span>
                    {!isCompact ? (
                      <Badge variant="secondary" className="ml-2 shrink-0">
                        {item.plannedPhase.replace("Planned in ", "")}
                      </Badge>
                    ) : null}
                  </button>
                </li>
              );
            }

            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={onCloseMobile}
                  title={
                    item.description
                      ? `${item.label} — ${item.description}`
                      : item.label
                  }
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center rounded-[var(--radius-md)] text-[length:var(--text-sm)] leading-[var(--leading-sm)]",
                    "transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]",
                    isCompact
                      ? "justify-center h-9 px-0"
                      : "gap-2.5 h-8 px-2.5",
                    active
                      ? "bg-[var(--surface-0)] text-[var(--text-primary)] font-medium"
                      : "text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {active && !isCompact ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)]"
                    />
                  ) : null}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-[var(--accent-primary)]" : "text-current",
                    )}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {!isCompact ? (
                    <span className="truncate">{item.label}</span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Current Project Section */}
        <div className="border-t border-[var(--surface-0)] pt-3">
          {!isCompact ? (
            <div className="px-2.5 pb-1.5 text-[length:var(--text-xs)] leading-[var(--leading-xs)] font-medium text-[var(--text-subtext)]">
              Current Project
            </div>
          ) : null}
          <div className="space-y-3">
            {PROJECT_SUB_NAV_GROUPS.map((group) => {
              const groupItems = PROJECT_SUB_NAV_ITEMS.filter(
                (item) => item.group === group,
              );
              return (
                <div key={group}>
                  {!isCompact ? (
                    <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {group}
                    </div>
                  ) : null}
                  <ul className="space-y-1">
                    {groupItems.map((sub) => {
                      const Icon = sub.icon;
                      const targetHref = activeProjectId
                        ? `/projects/${activeProjectId}${sub.segment}`
                        : null;
                      const isSubDisabled =
                        Boolean(sub.plannedPhase) || !targetHref;
                      const active = targetHref
                        ? sub.id === "specs" && activeProjectId
                          ? Array.from(SPEC_ROUTE_SEGMENTS).some(
                              (seg) =>
                                pathname ===
                                `/projects/${activeProjectId}${seg}`,
                            )
                          : pathname === targetHref
                        : false;

                      if (isSubDisabled) {
                        const reason =
                          sub.plannedPhase ?? "Select a project first";
                        return (
                          <li key={sub.id}>
                            <button
                              type="button"
                              disabled
                              aria-disabled="true"
                              title={`${sub.label} — ${reason}`}
                              className={cn(
                                "flex w-full items-center rounded-[var(--radius-md)] text-[length:var(--text-sm)] leading-[var(--leading-sm)]",
                                "text-[var(--text-muted)] opacity-65 cursor-not-allowed",
                                isCompact
                                  ? "justify-center h-8 px-0"
                                  : "justify-between h-8 px-2.5",
                              )}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <Icon
                                  className="h-4 w-4 shrink-0"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                {!isCompact ? (
                                  <span className="truncate">{sub.label}</span>
                                ) : null}
                              </span>
                              {!isCompact && sub.plannedPhase ? (
                                <Badge
                                  variant="secondary"
                                  className="ml-2 shrink-0"
                                >
                                  {sub.plannedPhase.replace("Planned in ", "")}
                                </Badge>
                              ) : null}
                            </button>
                          </li>
                        );
                      }

                      return (
                        <li key={sub.id}>
                          <Link
                            href={targetHref}
                            onClick={onCloseMobile}
                            title={
                              sub.description
                                ? `${sub.label} — ${sub.description}`
                                : sub.label
                            }
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "relative flex items-center rounded-[var(--radius-md)] text-[length:var(--text-sm)] leading-[var(--leading-sm)]",
                              "transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]",
                              isCompact
                                ? "justify-center h-8 px-0"
                                : "gap-2.5 h-8 px-2.5",
                              active
                                ? "bg-[var(--surface-0)] text-[var(--text-primary)] font-medium"
                                : "text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]",
                            )}
                          >
                            {active && !isCompact ? (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)]"
                              />
                            ) : null}
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0",
                                active
                                  ? "text-[var(--accent-primary)]"
                                  : "text-current",
                              )}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            {!isCompact ? (
                              <span className="truncate">{sub.label}</span>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Footer Runtime Status & Shortcut Hint */}
      {!isCompact ? (
        <div className="shrink-0 border-t border-[var(--surface-0)] px-3 py-2.5 space-y-2 text-[length:var(--text-xs)] text-[var(--text-subtext)]">
          <Link
            href="/integrations"
            onClick={onCloseMobile}
            className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--surface-0)] bg-[var(--bg-base)]/70 px-2 py-1 hover:border-[var(--surface-1)] hover:text-[var(--text-primary)] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--color-green)]"
              />
              127.0.0.1 · WAL
            </span>
            <span className="font-mono text-[10px] tabular-nums text-[var(--accent-secondary)]">
              24 MCP
            </span>
          </Link>
          <div className="flex items-center justify-between">
            <span>Toggle sidebar</span>
            <kbd className="rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-1.5 py-0.5 font-mono text-[length:var(--text-xs)] text-[var(--accent-secondary)]">
              Ctrl+B
            </kbd>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary sidebar"
        className={cn(
          "hidden lg:block shrink-0",
          collapsed ? "w-[56px]" : "w-[240px]",
        )}
      >
        <div className="sticky top-0 h-dvh">{renderNavContent(collapsed)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[var(--bg-crust)]/80"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-50 h-dvh w-[240px] max-w-[85vw]"
          >
            {renderNavContent(false)}
          </aside>
        </div>
      ) : null}
    </>
  );
}

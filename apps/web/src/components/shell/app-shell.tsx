"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, Keyboard, Menu, Moon, Search, Sun } from "lucide-react";
import { Sidebar } from "./sidebar";
import { CommandPalette } from "./command-palette";
import { ShortcutsModal } from "./shortcuts-modal";

const SIDEBAR_STORAGE_KEY = "mintaai.sidebar.collapsed";
const THEME_STORAGE_KEY = "mintaai.theme";

const GO_TO_ROUTES: Record<string, string> = {
  o: "/",
  p: "/projects",
  l: "/planner",
  k: "/knowledge",
  a: "/agents",
  t: "/activity",
  i: "/integrations",
  s: "/settings",
};

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  if (tagName === "input" || tagName === "textarea" || tagName === "select") {
    return true;
  }
  return target.isContentEditable;
}

interface BreadcrumbSegment {
  label: string;
  href?: string;
}

function buildBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  if (pathname === "/") {
    return [{ label: "MintaAI", href: "/" }, { label: "Overview" }];
  }

  const segments = pathname.split("/").filter(Boolean);
  const crumbs: BreadcrumbSegment[] = [{ label: "MintaAI", href: "/" }];

  let currentPath = "";
  segments.forEach((segment, index) => {
    currentPath += `/${segment}`;
    const isLast = index === segments.length - 1;
    const formatted =
      segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " ");
    crumbs.push({
      label: formatted,
      href: isLast ? undefined : currentPath,
    });
  });

  return crumbs;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [theme, setTheme] = React.useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const gChordTimerRef = React.useRef<number | null>(null);
  const awaitingGoToRef = React.useRef(false);

  React.useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
        if (saved === "true") {
          setCollapsed(true);
        }
        const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === "dark") {
          setTheme("dark");
          document.documentElement.setAttribute("data-theme", "dark");
          document.documentElement.classList.add("dark");
        } else {
          setTheme("light");
          document.documentElement.removeAttribute("data-theme");
          document.documentElement.classList.remove("dark");
        }
      } catch {
        // Ignore storage access errors in restricted contexts
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const handleToggleTheme = React.useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage access errors
      }
      if (next === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.removeAttribute("data-theme");
        document.documentElement.classList.remove("dark");
      }
      return next;
    });
  }, []);

  const handleToggleCollapse = React.useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const isModifier = event.ctrlKey || event.metaKey;

      if (isModifier && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (event.key === "Escape") {
        setPaletteOpen(false);
        setShortcutsOpen(false);
        setMobileOpen(false);
        return;
      }

      if (isEditableElement(event.target)) {
        return;
      }

      if (!isModifier && !event.altKey && event.key === "?") {
        event.preventDefault();
        setPaletteOpen(false);
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (isModifier && event.key.toLowerCase() === "b") {
        event.preventDefault();
        handleToggleCollapse();
        return;
      }

      if (isModifier || event.altKey || event.shiftKey) {
        return;
      }

      const lowerKey = event.key.toLowerCase();
      if (awaitingGoToRef.current) {
        awaitingGoToRef.current = false;
        if (gChordTimerRef.current !== null) {
          window.clearTimeout(gChordTimerRef.current);
          gChordTimerRef.current = null;
        }
        const destination = GO_TO_ROUTES[lowerKey];
        if (destination) {
          event.preventDefault();
          setPaletteOpen(false);
          setShortcutsOpen(false);
          setMobileOpen(false);
          router.push(destination);
        }
        return;
      }

      if (lowerKey === "g") {
        awaitingGoToRef.current = true;
        if (gChordTimerRef.current !== null) {
          window.clearTimeout(gChordTimerRef.current);
        }
        gChordTimerRef.current = window.setTimeout(() => {
          awaitingGoToRef.current = false;
          gChordTimerRef.current = null;
        }, 900);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      if (gChordTimerRef.current !== null) {
        window.clearTimeout(gChordTimerRef.current);
      }
    };
  }, [handleToggleCollapse, router]);

  const breadcrumbs = React.useMemo(
    () => buildBreadcrumbs(pathname),
    [pathname],
  );

  return (
    <div className="flex min-h-dvh w-full bg-[var(--bg-base)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--accent-primary)] focus:px-3 focus:py-2 focus:text-[length:var(--text-xs)] focus:font-semibold focus:text-[var(--bg-crust)]"
      >
        Skip to main content
      </a>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar (48px) */}
        <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--surface-0)] bg-[var(--bg-mantle)] px-4 lg:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 min-w-0"
            >
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 ? (
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : null}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="truncate text-[length:var(--text-sm)] text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="truncate text-[length:var(--text-sm)] font-medium text-[var(--text-primary)]">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                theme === "light"
                  ? "Switch to dark theme"
                  : "Switch to light theme"
              }
              title={
                theme === "light"
                  ? "Switch to clean Slate dark theme"
                  : "Switch to Crisp Paper Slate light theme"
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] text-[var(--text-subtext)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)] transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]"
            >
              {theme === "light" ? (
                <Moon
                  className="h-3.5 w-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <Sun
                  className="h-3.5 w-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Open keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] text-[var(--text-subtext)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)] transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]"
            >
              <Keyboard
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className="inline-flex h-8 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-2.5 text-[length:var(--text-sm)] text-[var(--text-subtext)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)] transition-[background-color,color] duration-[var(--dur-micro)] ease-[var(--ease-standard)]"
            >
              <Search
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Search</span>
              <kbd className="rounded-[var(--radius-sm)] border border-[var(--surface-2)] bg-[var(--bg-mantle)] px-1.5 py-0.5 font-mono text-[length:var(--text-xs)] text-[var(--accent-secondary)]">
                Ctrl+K
              </kbd>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main id="main-content" className="flex-1 min-w-0">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <ShortcutsModal open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </div>
  );
}

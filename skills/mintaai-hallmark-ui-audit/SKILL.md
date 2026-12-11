---
name: mintaai-hallmark-ui-audit
description: Audit and enforce Hallmark v2.0.0 App Screen and Catppuccin Mocha DESIGN.md quality rules across MintaAI frontend components.
---

# MintaAI Hallmark UI Audit

Use this skill before authoring or finalizing any MintaAI frontend component, page, or stylesheet. MintaAI follows **Hallmark v2.0.0 App Screen** (`shape: app screen`, `genre: modern-minimal`) with the **Catppuccin Mocha** token system defined in `DESIGN.md` and `apps/web/src/app/tokens.css`.

## Mandatory Pre-Merge Checklist

1. **Tokens Only (Zero Undefined Vars & Zero Hardcoded Colors):**
   - Consume only declared CSS custom properties from `tokens.css` (`--bg-crust`, `--bg-mantle`, `--bg-base`, `--surface-0`, `--surface-1`, `--surface-2`, `--text-primary`, `--text-subtext`, `--text-muted`, `--accent-primary`, `--accent-secondary`, `--accent-info`, `--status-success`, `--status-warning`, `--status-danger`, and their `--color-*` aliases).
   - Never use literal hex/RGB/HSL values or `font-family` strings outside `:root` / theme blocks.
   - Never use purple-to-blue gradients or heavy glassmorphism (`backdrop-filter: blur()` on main panels).
2. **Typography Discipline:**
   - Fixed app-screen scale (`--text-xs` through `--text-xl`); no fluid marketing display headings.
   - **Zero eyebrows** (small category/kicker labels above headings).
   - **Zero tracked-caps labels** (never `uppercase` paired with `tracking-*` / `letter-spacing >= 0.05em`); use sentence case with normal tracking.
   - No italic words inside roman headings; headings carry `overflow-wrap: break-word; min-width: 0;`.
   - Use `tabular-nums` + `--font-mono` for metrics, counts, IDs, shortcuts, and paths.
3. **Visual Restraint & Iconography:**
   - Use `lucide-react` icons exclusively (`strokeWidth={1.75}`); mark decorative icons `aria-hidden="true"`.
   - **Zero emojis as icons** and **zero decorative pulsing status dots**.
   - **No card-in-card** nesting; use `1px` structural dividers (`--surface-0`) or 4px-grid whitespace.
   - Prefer compact tables/rows over marketing card grids; avoid cramped middle-dot metadata strings and glued arrows (`->` / `→`).
4. **Accessibility, States & Motion:**
   - Every interactive control (`button`, `a`, `input`, `select`, `textarea`) must preserve instant `:focus-visible` outlines (`2px solid var(--accent-primary)`), WCAG 2.1 AA contrast, and explicit accessible labels (`<label>` or `aria-label`).
   - Implement all 8 component states (default, hover, focus-visible, active, disabled, loading, error, success) and all 4 data region states (loading skeleton, empty with one CTA, error with retry, populated).
   - Never use `transition: all` or animate layout properties (`width`, `height`, `top`, `left`); preserve `@media (prefers-reduced-motion: reduce)`.
   - Keep `overflow-x: clip` on `html`/`body` (never `overflow-x: hidden` or `100vw`) and `minmax(0, 1fr)` on preview/code grid tracks.
5. **CSS Stamp & Verification:**
   - Ensure `apps/web/src/app/globals.css` begins with the Hallmark v2.0.0 App Screen CSS stamp.
   - Run static/rendered Hallmark checks when available and record honest results via `mintaai-verification-evidence`.

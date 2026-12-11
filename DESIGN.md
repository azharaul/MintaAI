# MintaAI Design System (`DESIGN.md`)

> Authoritative design system for **MintaAI** — a desktop-first, keyboard-first local developer workspace for managing, planning, coordinating, and verifying AI-assisted software development projects.
>
> **Scope:** Hallmark v2.0.0 **App Screen** (`shape: app screen`) · **Genre:** `modern-minimal` (developer tool) · **Theme:** **Crisp Paper Slate** (Light default + Clean Slate Dark toggle)
> **Stack:** Next.js (App Router) · Tailwind CSS · `shadcn/ui` · Lucide Icons

---

## 1. Design Philosophy & Hallmark App Screen Scope

MintaAI is a functional developer workspace inspired by **Zed**, **Obsidian**, **Linear**, and **Vercel**—never a marketing website or generic SaaS dashboard. Every screen is designed around its primary developer workflow with high information density, calm contrast, and immediate keyboard reachability.

### Core Principles

1. **Earned Familiarity & Restraint:** The tool disappears into the task. Accent colors mark only the primary action, active selection, and semantic state.
2. **Density Is the Design:** Compact controls (`32px–40px`), crisp `1px` structural borders, tables before cards, and zero marketing hero sections, decorative illustrations, or oversized headings.
3. **Honest & Grounded Data:** Every figure, status, and workflow state reflects real project data. Never fabricate metrics, counts, or fake working controls; hide or clearly disable unfinished capabilities.
4. **Hallmark App Screen Scope:** Marketing/landing-page rules (editorial shapes, hero folds, 80-word screen budgets, stand-in photos, scroll reveals) do not apply. **The Hallmark Floor** (tokens, contrast, focus rings, motion discipline, no eyebrows, no tracked-caps labels, no card-in-card, no emojis as icons, CSS stamp) binds every file without waiver.

---

## 2. Color Tokens (Crisp Paper Slate Light + Clean Slate Dark)

All colors MUST be consumed via CSS custom properties declared in `:root` (Crisp Paper Slate Light default) and `[data-theme="dark"]` (Clean Slate Dark toggle, persisted via `localStorage` key `mintaai.theme`). **No literal hex, RGB, or HSL color values are permitted outside the token block.**

### `:root` Token Definition (Light Default)

```css
:root {
  color-scheme: light;

  /* === Crisp Paper Slate Light Core Surfaces === */
  --bg-crust: #ffffff; /* Primary elevated chrome & popovers */
  --bg-mantle: #f8fafc; /* Sidebar, secondary panels, table headers, code/log wells */
  --bg-base: #ffffff; /* Primary workspace canvas */
  --surface-0: #f1f5f9; /* Default control fills, inputs, subtle dividers */
  --surface-1: #e2e8f0; /* Crisp 1px borders, hover states, active row highlights */
  --surface-2: #cbd5e1; /* Muted borders, scrollbar thumbs, disabled control borders */

  /* === Typography & Foreground (WCAG AA/AAA on light canvas) === */
  --text-primary: #0f172a; /* Primary body text, headings, active nav items */
  --text-subtext: #475569; /* Secondary labels, metadata, timestamps, placeholders */
  --text-muted: #64748b; /* Muted helper text & subtle line numbers */

  /* === Precision Accents === */
  --accent-primary: #4f46e5; /* Indigo-600: primary CTA, active selection, focus ring */
  --accent-secondary: #4338ca; /* Indigo-700: hover/secondary highlights */
  --accent-info: #2563eb; /* Blue-600: informational states, links, running indicators */

  /* === Semantic Status === */
  --status-success: #15803d; /* Green-700: passed checks, verified evidence, completed tasks */
  --status-warning: #b45309; /* Amber-700: pending review, warnings, partial states */
  --status-danger: #dc2626; /* Red-600: errors, failed checks, destructive actions */

  /* === Semantic Surface Mappings (shadcn/ui & Tailwind bridge) === */
  --background: var(--bg-base);
  --foreground: var(--text-primary);
  --card: var(--bg-mantle);
  --card-foreground: var(--text-primary);
  --popover: var(--bg-crust);
  --popover-foreground: var(--text-primary);
  --primary: var(--accent-primary);
  --primary-foreground: var(--bg-crust);
  --secondary: var(--surface-0);
  --secondary-foreground: var(--text-primary);
  --muted: var(--surface-0);
  --muted-foreground: var(--text-subtext);
  --accent: var(--surface-1);
  --accent-foreground: var(--text-primary);
  --destructive: var(--status-danger);
  --destructive-foreground: var(--bg-crust);
  --border: var(--surface-1);
  --input: var(--surface-0);
  --ring: var(--accent-primary);
}
```

### Usage Constraints

- **No Gradients:** Never use gradients across accent or background surfaces. Keep surfaces flat and separated by `1px solid var(--border)` or crisp tonal steps (`#ffffff -> #f8fafc -> #f1f5f9`).
- **No Excessive Glassmorphism:** Avoid `backdrop-filter: blur()` on main panels. Use solid `--bg-mantle` or `--bg-crust` with `1px` borders (`--surface-1`).
- **Theme Switching:** `[data-theme="dark"]` swaps only CSS token values (Slate/Zinc `#09090b`/`#0f172a` surfaces with `#818cf8` Indigo-400 accent) without modifying component styles.

---

## 3. Typography

MintaAI uses a two-family system tuned for dense technical reading and code/artifact inspection:

```css
:root {
  --font-sans:
    var(--font-geist-sans), "Geist", "Inter", -apple-system, BlinkMacSystemFont,
    sans-serif;
  --font-mono:
    var(--font-geist-mono), "Geist Mono", "JetBrains Mono", ui-monospace,
    SFMono-Regular, monospace;
}
```

### Fixed App-Screen Type Scale (Ratio `1.125`–`1.2`, No Fluid Marketing Heads)

| Token         | Size                 | Line Height     | Weight        | Usage                                                                  |
| ------------- | -------------------- | --------------- | ------------- | ---------------------------------------------------------------------- |
| `--text-xs`   | `12px` (`0.75rem`)   | `16px` (`1.33`) | `400` / `500` | Captions, table headers, badges, keyboard hints, timestamps            |
| `--text-sm`   | `13px` (`0.8125rem`) | `20px` (`1.54`) | `400` / `500` | Compact controls, sidebar items, dense table cells, form labels        |
| `--text-base` | `14px` (`0.875rem`)  | `20px` (`1.43`) | `400` / `500` | Default workspace body copy, descriptions, markdown prose              |
| `--text-md`   | `16px` (`1rem`)      | `24px` (`1.5`)  | `600`         | Section headers, panel titles, modal/drawer titles                     |
| `--text-lg`   | `18px` (`1.125rem`)  | `26px` (`1.44`) | `600`         | View/page title (`h1` inside app shell)                                |
| `--text-xl`   | `20px` (`1.25rem`)   | `28px` (`1.4`)  | `600`         | Numeric KPI figures (paired with `font-variant-numeric: tabular-nums`) |

### Strict Typographic Rules (Hallmark Floor)

- **No Eyebrows:** Never place a small category/kicker label above a heading.
- **No Tracked-Caps Labels:** Labels, table headers (`<th>`), navigation links, tags, and badges MUST use `--font-sans` in **sentence case** or **lowercase** with **zero letter-spacing** (`letter-spacing: 0` / `normal`). Never use `text-transform: uppercase` with `letter-spacing: 0.05em+`.
- **No Italic-in-Roman Headings:** Never style a single word in italics inside a roman heading.
- **Heading Wrapping:** Page and panel headings carry `overflow-wrap: break-word; min-width: 0;`.
- **Monospace Scope:** Use `--font-mono` strictly for code snippets, file paths, commit hashes, CLI commands, IDs, keyboard shortcuts (`⌘K`), and tabular numeric data.

---

## 4. Spacing Scale

All spacing, padding, gaps, and layout dimensions strictly follow a **4px base grid**:

```css
:root {
  --space-1: 4px; /* Tight icon-to-label gaps, badge padding */
  --space-2: 8px; /* Compact control gaps, inline button spacing */
  --space-3: 12px; /* Input horizontal padding, table cell padding, compact card padding */
  --space-4: 16px; /* Standard panel padding, section gap, form field spacing */
  --space-5: 20px; /* Toolbar/header vertical rhythm */
  --space-6: 24px; /* Major section separation within a workspace view */
  --space-8: 32px; /* Page-level outer padding on desktop */
}
```

- **No Arbitrary Pixel Offsets:** Avoid `5px`, `10px`, `14px`, or `18px` margins/paddings; snap to the 4px grid.

---

## 5. Border Radius

Use a **compact, technical radius scale** (`4px–8px`). Avoid pill-heavy or overly rounded (`16px+`) containers:

```css
:root {
  --radius-sm: 4px; /* Badges, kbd hints, checkboxes, tight code blocks */
  --radius-md: 6px; /* Buttons, inputs, select triggers, nav items, tooltips */
  --radius-lg: 8px; /* Panels, tables, command palette, dialogs, drawers */
  --radius-full: 9999px; /* Avatars or circular spinner indicators only */
}
```

---

## 6. Surface Hierarchy

MintaAI uses a four-tier tonal elevation model without drop-shadow clutter:

1. **Tier 0 — Frame (`--bg-crust`, `#11111b`):** Outer application frame, command palette overlay backdrop, and recessed terminal/log wells.
2. **Tier 1 — Chrome & Secondary Panels (`--bg-mantle`, `#181825`):** Collapsible navigation sidebar, inspector sidebars, table header rows, and sticky toolbars.
3. **Tier 2 — Primary Workspace (`--bg-base`, `#1e1e2e`):** Main content canvas, document/artifact editors, and primary data tables.
4. **Tier 3 — Interactive & Elevated (`--surface-0`, `#313244` -> `--surface-1`, `#45475a`):** Inputs, buttons, dropdowns, popovers, and hover/selected row states.

- **Container Recipe:** One consistent container recipe: `background: var(--bg-mantle); border: 1px solid var(--surface-0); border-radius: var(--radius-lg);`.
- **No Card-in-Card:** Never nest a bordered card inside another bordered card. Use flat dividers (`1px solid var(--surface-0)`) or whitespace on the 4px grid to separate subsections.

---

## 7. Iconography

- **Library:** **Lucide Icons** (`lucide-react`) exclusively.
- **No Emojis as Icons:** Never use Unicode emojis (`🚀`, `✅`, `📁`, `⚠️`) as UI icons, nav markers, status indicators, or empty-state artwork.
- **Sizing & Stroke:**
  - `14px` (`h-3.5 w-3.5`): Inline metadata, badges, compact table actions.
  - `16px` (`h-4 w-4`): Sidebar navigation items, buttons, input prefixes, toolbar actions (`strokeWidth={1.75}`).
  - `20px` (`h-5 w-5`): Empty-state icons or section headers (restrained, monochrome `--text-subtext`).
- **No Decorative Status Dots:** Never place colored pulsing dots or unrequested status dots next to labels or headings. Use explicit text labels or Lucide icons paired with semantic tokens when representing real state.

---

## 8. Component Patterns (`shadcn/ui` Integration)

Integrate Hallmark tokens directly with `shadcn/ui` primitives and Tailwind CSS utilities:

- **Control Heights:** Primary interactive controls (buttons, text inputs, selects, comboboxes) use `32px` (`h-8`, compact) or `36px` (`h-9`, default), up to `40px` (`h-10`) max.
- **Hit Targets:** Ensure every interactive control maintains at least a `44px × 44px` accessible hit target area where touch/pointer ergonomics apply (e.g., via padding or hit-area wrapper on compact icon buttons).
- **Tables Before Cards:** Lists of projects, tasks, requirements, decisions, agents, and evidence MUST default to structured **tables** or dense **list rows** with sortable/filterable columns, rather than multi-column marketing card grids.
- **Buttons:**
  - **Primary:** `bg-[var(--accent-primary)] text-[var(--bg-crust)] font-medium hover:opacity-90` (one primary CTA per view/toolbar).
  - **Secondary:** `bg-[var(--surface-0)] text-[var(--text-primary)] border border-[var(--surface-1)] hover:bg-[var(--surface-1)]`.
  - **Ghost:** `text-[var(--text-subtext)] hover:bg-[var(--surface-0)] hover:text-[var(--text-primary)]`.
  - **Destructive:** `bg-[var(--status-danger)] text-[var(--bg-crust)]` (always requires confirmation or undo).
- **Modals as Last Resort:** Prefer inline editing, expandable table rows, or right-hand inspector drawers over modal dialogs. Reserve modals strictly for destructive confirmations and the Command Palette (`Ctrl/Cmd+K`).
- **No Middle-Dot Meta Strings or Glued Arrows:** Never join metadata with `·` (`Status · Updated 2m ago · Owner`) in cramped strings; use separate table cells or cleanly spaced flex items (`gap-3`). Never glue `->` or `→` into link text.

---

## 9. Navigation Patterns

MintaAI uses a **collapsible left sidebar** (`240px` expanded, `56px` collapsed) paired with a **global Command Palette (`Ctrl/Cmd+K`)** and **contextual breadcrumbs** in the top bar (`48px` height).

### Sidebar Structure (Authoritative from `MASTER_PROMPT.md` § 6)

```text
MintaAI
├── Overview
├── Projects
├── AI Planner
├── Knowledge
├── Agents
├── Activity
├── Integrations
├── Settings
└── Current Project
    ├── Overview
    ├── Requirements
    ├── Architecture
    ├── UI/UX
    ├── Tasks
    ├── Roadmap
    ├── Decisions
    ├── Memory
    ├── Evidence
    └── Workflow
```

### Navigation Rules

- **Active State:** Highlight the active route with `background: var(--surface-0)`, `color: var(--text-primary)`, and a `2px` left indicator or icon tint in `--accent-primary`.
- **Collapsible Behavior:** Toggle via sidebar button or `Ctrl/Cmd+B`. Persist state cleanly; collapse to a drawer/menu below `60rem` (`960px`).
- **URL-Driven State:** Active filters, tabs, search queries, and pagination MUST live in URL search parameters so views are shareable and survive reloads.
- **Command Palette (`Ctrl/Cmd+K`):** Provides instant jump-to-route, project switching, task search, and quick actions without leaving the keyboard.

---

## 10. Layout Conventions

- **Overflow Discipline:** Set `overflow-x: clip` on both `html` and `body`. Never use `overflow-x: hidden` (breaks sticky positioning) or `100vw` (causes horizontal scrollbar bugs).
- **Container & Measure:**
  - App shell fills `min-height: 100dvh` with fixed sidebar + scrollable main workspace (`min-width: 0`).
  - Data tables and boards may expand to full available workspace width (capped at `1440px` max-width on ultrawide `1920px+` screens so gutters grow rather than stretching line lengths).
  - Prose/markdown readers (Requirements, Architecture, Decisions, Knowledge) cap measure at `68ch–75ch` for comfortable reading.
- **Grid Tracks:** Any grid track containing images, previews, or code blocks MUST use `minmax(0, 1fr)` to prevent grid blowout.
- **Resizable Panels:** Split views (e.g., task list + detail inspector, markdown source + preview) support drag-resizable dividers with `1px solid var(--surface-0)` handles that highlight in `--accent-secondary` on hover/focus.

---

## 11. Interaction States

### 8 Required Component States (Every Interactive Element)

1. **Default:** Crisp contrast against `--bg-base` or `--bg-mantle`.
2. **Hover:** Subtle tonal step (`--surface-0` -> `--surface-1`), no layout shift.
3. **Focus-Visible (`:focus-visible`):** Instant `2px solid var(--accent-primary)` outline with `2px` offset. Never suppress focus outlines.
4. **Active / Pressed (`:active`):** Slight tonal darken or `transform: translateY(1px)` (micro-tactile).
5. **Disabled:** Reduced opacity (`0.45`), `cursor: not-allowed`, removed from hover/active transitions.
6. **Loading:** Inline Lucide `Loader2` (`animate-spin`, suppressed under `prefers-reduced-motion`) with preserved button width.
7. **Error:** `1px solid var(--status-danger)` border + concise inline error message below the control.
8. **Success:** Brief `--status-success` confirmation state or checkmark icon.

### 4 Required Data Region States (Every Async View/Panel)

1. **Loading:** Structural **skeleton** matching the exact shape of the incoming table rows or panels (using `--surface-0` shimmer/pulse, never a generic centered spinner alone).
2. **Empty:** Clear explanation of what belongs in the region + **one** primary action button to populate it (e.g., _"No decisions recorded yet. Log your first ADR."_).
3. **Error:** Honest statement of what failed + actionable recovery control (e.g., _"Failed to load project tasks."_ + **Retry** button).
4. **Populated:** Full real data rendered cleanly with tabular numerals and working filters.

---

## 12. Motion Guidelines

Motion is strictly **functional state feedback**, never decorative choreography.

```css
:root {
  --dur-micro: 100ms; /* Hover, focus, active press, toggle switches */
  --dur-short: 180ms; /* Sidebar collapse, dropdowns, drawer slide, command palette */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
}
```

### Hard Rules

- **Never `transition: all`:** Explicitly list properties (`transition: background-color var(--dur-micro) var(--ease-standard), border-color var(--dur-micro) var(--ease-standard), color var(--dur-micro) var(--ease-standard);`).
- **Never Animate Layout Properties:** Never transition or animate `width`, `height`, `top`, or `left`. Use `transform` and `opacity` (or CSS grid/flex state).
- **Reduced Motion Fallback:** Mandatory global rule:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```
- **No-JS Visibility:** Content must remain visible and readable if client scripting is delayed or disabled.

---

## 13. Accessibility Requirements

- **Contrast:** All body text (`--text-primary` `#cdd6f4` on `#1e1e2e` = ~11.4:1; `--text-subtext` `#a6adc8` on `#1e1e2e` = ~7.6:1) and interactive controls MUST meet or exceed **WCAG 2.1 AA** (`4.5:1` normal text, `3:1` large text and UI components).
- **Focus Ring:** Every interactive element (`button`, `a`, `input`, `select`, `[role="button"]`, table row actions) MUST expose an instant `:focus-visible` ring (`outline: 2px solid var(--accent-primary); outline-offset: 2px;`).
- **Semantic HTML:** Use `<nav>`, `<main>`, `<aside>`, `<header>`, `<h1>`–`<h3>` in strict hierarchy, `<button>` for actions, `<a href>` for navigation, and `<table>` with `<th scope="col">` for tabular data.
- **ARIA & Screen Readers:** Icon-only buttons require `aria-label`. Live status updates (toast/save status) use `aria-live="polite"`. Collapsible sidebars and accordions expose `aria-expanded`.

---

## 14. Responsive Behavior

MintaAI is **desktop-first** (`1280px–1920px+`), scaling down cleanly to tablet and narrow viewports without losing functionality:

| Breakpoint                           | Behavior                                                                                                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `>= 1280px` (Desktop)                | Expanded sidebar (`240px`), full multi-column tables, optional right inspector panel (`320px–380px`).                                                            |
| `960px–1279px` (`60rem–79.9rem`)     | Sidebar defaults to collapsed (`56px` icon rail) or user-toggled; inspector overlays as a slide-over drawer.                                                     |
| `< 960px` (`< 60rem`, Tablet/Mobile) | Sidebar collapses into top-bar drawer menu; horizontal tables wrap inside `overflow-x: auto` containers with sticky first column; split panels stack vertically. |

---

## 15. Data Visualization

- **Tabular Numerals:** All counts, durations, timestamps, progress percentages, and metrics MUST use `font-variant-numeric: tabular-nums; font-family: var(--font-mono);`.
- **Restrained Stat Rows:** Present key figures as a compact horizontal stat strip (`figure` + `label` in sentence case). **No** icon tiles, **no** background gradients, and **no** fabricated trend arrows.
- **Charts (When Real Data Exists):** Use flat Catppuccin Mocha series colors (`--accent-primary`, `--accent-info`, `--status-success`, `--status-warning`, `--status-danger`) with `--surface-0` gridlines, zero 3D/glow effects, and clear axis labels.

---

## 16. Forms & Validation

- **Labels & Structure:** Place labels (`--text-sm`, sentence case, `--text-primary`) directly above inputs (`gap: var(--space-1)`). Never rely on placeholder text alone as a label.
- **Validation:** Validate on blur and submit. Display field-level errors immediately below the input in `--status-danger` (`--text-xs`) with `aria-invalid="true"` and `aria-describedby`.
- **Autosave vs. Explicit Submit:** Document/editor fields indicate real save state (`Saved`, `Saving...`, `Unsaved changes`); destructive or configuration forms require explicit submit with clear disabled/loading states.

---

## 17. Keyboard Interactions

MintaAI is built for keyboard-first navigation:

| Shortcut               | Action                                                               |
| ---------------------- | -------------------------------------------------------------------- |
| `Ctrl/Cmd + K`         | Open / close Command Palette                                         |
| `Ctrl/Cmd + B`         | Toggle collapsible sidebar                                           |
| `Esc`                  | Close active popover, drawer, command palette, or cancel inline edit |
| `J` / `K` or `↑` / `↓` | Navigate rows in task lists, tables, and command palette             |
| `Enter`                | Open selected item or confirm focused action                         |
| `/`                    | Focus view-level search/filter input (when not typing in an input)   |

All custom keyboard shortcuts must ignore events when focus is inside `<input>`, `<textarea>`, or `[contenteditable="true"]` (except `Esc` and `Ctrl/Cmd+K`).

---

## 18. Hallmark Floor Compliance Checklist & Required CSS Stamp

### Required CSS Stamp (First Non-Empty Lines of `app/globals.css`)

Per Hallmark Floor Rule 15 and `flow.md` § App screens, the **first non-empty line** of the primary CSS source (`MintaAI/src/app/globals.css` or `app/globals.css`) MUST begin with the Hallmark App Screen stamp:

```css
/* Hallmark · shape: app screen · genre: modern-minimal · theme: catppuccin-mocha (by request) · states: 8 · contrast: pass · v2.0.0 */
/* Critique: Compact Catppuccin Mocha developer workspace; Mauve accent reserved for primary actions and focus; tabular-nums tables before cards. */
/* Waivers: none */
```

### Hallmark Floor Pre-Merge Checklist

- [ ] **Tokens only:** Zero literal hex/rgb colors or `font-family` strings outside `:root` / theme blocks.
- [ ] **Motion safety:** Zero `transition: all`; zero `width`/`height`/`top`/`left` animations; `prefers-reduced-motion: reduce` present.
- [ ] **Overflow safety:** `overflow-x: clip` on `html` and `body`; no `overflow-x: hidden` or `100vw`; image/preview grid tracks use `minmax(0, 1fr)`.
- [ ] **Focus & Accessibility:** Instant `:focus-visible` ring on every interactive control; WCAG AA contrast verified; semantic HTML landmarks.
- [ ] **Typography discipline:** Fixed `1.125–1.2` app scale; no eyebrows; no tracked-caps labels; no italic word inside roman headings; `overflow-wrap: break-word; min-width: 0` on headings.
- [ ] **Visual restraint:** No purple-to-blue gradients; no card-in-card; no emojis as icons; no decorative status dots; no middle-dot meta strings; no glued arrows.
- [ ] **Data honesty & states:** No invented metrics; all async regions implement loading skeleton, empty, error, and populated states.
- [ ] **Verification:** Run `node <hallmark-skill-dir>/scripts/sloplint.mjs <target> --scope app --render` (or static mode if headless browser is unavailable, documenting any limitation honestly).

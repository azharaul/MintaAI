---
id: adr-003
title: ADR-003 SQLite Driver Strategy and Windows/Node 26 Toolchain
status: accepted
date: 2026-12-10
phase: phase-0
tags:
  - adr
  - sqlite
  - drizzle
  - toolchain
  - windows
---

# ADR-003: SQLite Driver Strategy and Windows/Node 26 Toolchain

## Status

Accepted (2026-12-10)

## Context

MintaAI's verified development environment is:
- **OS:** Windows
- **Node.js:** v26.13.0
- **npm:** 11.20.0
- **pnpm:** 12.28.0 (available via `npx pnpm`)
- **Git:** 2.51.0

SQLite with Drizzle ORM is the baseline persistence stack. However, native C++ Node.js addons (such as `better-sqlite3`) frequently lack prebuilt Windows binaries for newly released Node.js majors (v26), falling back to `node-gyp` compilation which fails if Visual Studio C++ Build Tools or Python are unavailable. Meanwhile, Node 26 ships with built-in `node:sqlite`, and `@libsql/client` provides local `file:` SQLite support with first-class Drizzle integration.

## Decision

### 1. Driver-Isolated Drizzle ORM Architecture (`packages/database`)

All Drizzle schemas (`sqliteTable`), migrations, and query repositories live in `packages/database` and depend only on Drizzle's SQLite dialect abstractions—never leaking driver-specific APIs into `packages/core` or `apps/web`.

### 2. Node 26 / Windows SQLite Driver Selection Order

During Phase 1 workspace bootstrap, verify and lock a single runtime driver in `packages/database` using the following precedence:

1. **Primary Candidate — `better-sqlite3` (`drizzle-orm/better-sqlite3`):** Preferred *only if* prebuilt Windows binaries for Node 26 install cleanly without requiring local C++ compilation, as it offers the fastest synchronous embedded SQLite + FTS5 performance and mature Drizzle support.
2. **Fallback A — `@libsql/client` (`drizzle-orm/libsql` with local `file:` URL):** If `better-sqlite3` fails prebuilt install on Node 26/Windows, use `@libsql/client` in local file mode (`file:./data/mintaai.db`). It avoids `node-gyp` source compilation, supports local SQLite + FTS5, and has first-class Drizzle ORM support (async query API).
3. **Fallback B — Node.js built-in `node:sqlite` (`DatabaseSync`):** Zero external native dependencies and bundled with Node 26; adopt only if the installed stable `drizzle-orm` version provides a verified, non-experimental adapter for `node:sqlite`.

Regardless of driver, `packages/database` must enforce on startup:
- `PRAGMA journal_mode = WAL;`
- `PRAGMA foreign_keys = ON;`
- `PRAGMA busy_timeout = 5000;`

### 3. Package Manager & Windows Toolchain Standards

- **pnpm via `npx pnpm`:** Standardize on `pnpm` (`12.28.0`) with `pnpm-workspace.yaml` and `workspace:*` internal dependencies. Scripts and developer docs invoke `npx pnpm` when global `pnpm` is not installed on `PATH`, and declare `"packageManager": "pnpm@12.28.0"` in root `package.json`.
- **Cross-Platform Path Safety:** All filesystem paths stored in SQLite or passed to Git/Obsidian adapters use Node's `path.resolve` / `path.normalize` for OS operations and normalize separators where portable relative keys are required.
- **No Shell Assumptions:** All `package.json` scripts must run cleanly on Windows PowerShell/cmd as well as POSIX shells (avoid Unix-only inline env syntax like `FOO=bar cmd`).

## Consequences

### Positive
- Prevents Phase 1 setup from being blocked by `node-gyp` / Visual Studio Build Tools failures on Node 26 Windows.
- Keeps Drizzle schema definitions and migrations portable if the underlying SQLite driver is upgraded later.
- Guarantees reproducible workspace installs using the exact verified environment (`npx pnpm` 12.28.0 on Node 26.13.0).

### Negative / Trade-offs
- Switching between a synchronous driver (`better-sqlite3` / `node:sqlite`) and an async driver (`@libsql/client`) affects whether Drizzle calls are `await`ed; therefore `packages/database` repository methods must expose **`async` (`Promise<T>`) signatures** from Day 1 so callers remain completely insulated from driver sync/async differences.

## Alternatives Considered

- **Mandating `better-sqlite3` unconditionally:** Rejected because a missing Node 26 Windows prebuild would break local installation on machines without C++ Build Tools.
- **Using pure-JS/WASM SQLite (`sql.js`):** Rejected because in-memory WASM databases require manual full-file dumps to disk, lack native WAL concurrency, and risk data corruption on abrupt shutdowns.
- **Switching from `pnpm` to `npm` workspaces:** Rejected to stay aligned with `MASTER_PROMPT.md` Section 5 and take advantage of strict dependency isolation via `npx pnpm`.

## Related Documents

- [[ARCHITECTURE]]
- [[DATA-MODEL]]
- [[ADR-001-modular-monolith]]

# Changelog

All notable changes to MintaAI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) once versioned releases begin.

## [Unreleased]

### Added

- **Phase 1 Core Application (`P1-001..P1-007`, `CP-0003`):**
  - `pnpm` monorepo workspace with `@mintaai/shared`, `@mintaai/database`, `@mintaai/core`, and `@mintaai/web`.
  - Canonical path boundary validator, sensitive path exclusions (`.env`, `.git`, `.obsidian`, private keys), and Git remote URL credential sanitizer in `@mintaai/shared`.
  - Local SQLite persistence via Drizzle ORM + `@libsql/client` (`WAL`, `foreign_keys = ON`, `busy_timeout = 5000`) with idempotent `ensureSchema` and repositories for projects, project repositories, activity logs, and application settings in `@mintaai/database`.
  - Domain services (`ProjectService`, `ActivityService`, `SettingsService`) and safe shell-free `execFile` Git repository detector in `@mintaai/core`.
  - Hallmark-compliant Catppuccin Mocha web application in `@mintaai/web` with collapsible sidebar, `Ctrl+K` command palette, Overview dashboard, Projects CRUD + local Git repository association, Activity timeline, Settings persistence, honest Phase 2–6 planned views, and full REST API endpoints.
- **Phase 0 Initialization (`INIT-001..INIT-006`, `CP-0001..CP-0002`):**
  - Repository initialization, product specs, architecture, data model, ADRs, Hallmark `DESIGN.md`, `SECURITY.md`, `README.md`, `AGENTS.md`, and development tracking docs.

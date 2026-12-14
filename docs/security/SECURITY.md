# MintaAI Security Baseline & Testing Strategy

This document defines the mandatory security controls, boundary rules, credential policies, and verification strategy for MintaAI, aligned with `MASTER_PROMPT.md` Sections 10 and 13.

## 1. Local-First Threat Model

Do not assume localhost applications are automatically secure. Local web services remain exposed to malicious browser tabs (DNS rebinding, CSRF), compromised local scripts, untrusted repository contents, and prompt injection via retrieved documents.

- **Loopback-only binding:** Bind local HTTP/API and MCP servers exclusively to `127.0.0.1` by default. Never bind to `0.0.0.0` or expose MintaAI through public tunnels or port forwarding without explicit user authorization.
- **Origin, Host & Header validation:** `apps/web/src/proxy.ts` enforces strict loopback `Host` (`127.0.0.1`, `localhost`, `[::1]`), `Origin`, and `Sec-Fetch-Site` checks on `/api/*` to block DNS rebinding and cross-site requests (`403`). `apps/web/next.config.ts` disables `X-Powered-By` and enforces strict `Content-Security-Policy` plus 6 HTTP security headers (`nosniff`, `DENY`, `no-referrer`, `Permissions-Policy`, `COOP`, `CORP`).
- **Cloud Metadata SSRF protection:** AI provider URLs are validated at both save time and outbound fetch time (`packages/core/src/ai-client.ts`) to block link-local and cloud metadata endpoints (`169.254.169.254`, IPv6 link-local/IMDS, `100.100.100.200`, `metadata.google.internal`) with `redirect: "error"`.
- **Explicit approval for destructive actions:** Operations that permanently delete projects/folders, restore SQLite backups (`confirm: true` + automatic pre-restore safety backup), or overwrite conflicted files require explicit user confirmation. Archived chat threads are also enforced read-only on the server (`HTTP 409 CONFLICT`).
- **Safe configuration & data integrity:** Validate all configuration updates against strict schemas before persistence, maintain SQLite backup/restore paths, and enforce conflict-safe document synchronization before writing to a Vault or workspace.
- **External provider disclosure:** When external AI providers are configured, clearly communicate to the user which project files, notes, or metadata will be transmitted before sending.

## 2. Project-Scoped Filesystem Boundary Validation

All file reads, writes, directory walks, watchers, and indexers must pass through a single canonical path-validation guard scoped to registered project roots or connected Obsidian Vault roots.

- **Canonical resolution:** Resolve existing paths with `fs.realpath` (and resolve the nearest existing ancestor via `fs.realpath` for not-yet-created write targets) before checking containment against the canonical root directory.
- **Path traversal blocking:** Reject null bytes (`\0`), unresolved `..` segments, and any canonical path whose `path.relative(canonicalRoot, canonicalTarget)` starts with `..` or is absolute.
- **Symlink & Windows junction validation:** Always evaluate the final resolved target of symlinks, Windows directory junctions, and NTFS reparse points. Reject any link that resolves outside the canonical project or Vault root.
- **Windows UNC, drive-letter & OS subtree checks:** Reject UNC network paths (`\\server\share`), extended-length/device paths (`\\?\`, `\\.\`), NTFS alternate data streams (`:`), Windows reserved device names, and paths targeting a different drive letter than the canonical root. The in-app folder picker (`/api/system/browse-dirs`) additionally resolves targets with `fs.realpath()` and blocks renaming/deleting OS system subtrees (`C:\Windows\*`, `/etc/*`, `/usr/*`, etc.), user home roots, and the active MintaAI app folder.
- **Sensitive file exclusion:** Exclude sensitive files and directories from indexing, context selection, search, and AI transmission by default:
  - Environment and secret files: `.env`, `.env.*`, `*.secret`, `secrets.*`, `credentials.json`, `.npmrc`, `.netrc`
  - Repository and tool internals: `.git/`, `.obsidian/` (internal plugins, workspace state, and config)
  - Private keys and certificates: `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_ed25519`, `*.keystore`
  - Unrelated personal documents outside the registered project scope

## 3. Credential Safety & Log Redaction

- **Local storage boundary (`v1.0.1`):** Configured AI provider API keys are stored locally in the gitignored SQLite database (`ai_providers.api_key` in `./data/mintaai.db`) and are never written to Obsidian Vault Markdown files, `application_settings`, project config files, Git history, or exported JSON snapshots. Moving API keys to OS-native credential stores (Windows Credential Manager, macOS Keychain, Linux Secret Service) or encrypted-at-rest storage is tracked as a future security enhancement (`v1.1+`).
- **Strict redaction & masking:** API keys are always masked (`apiKeyMasked`) in UI and REST API responses, scrubbed from outbound AI client errors (`scrubSecretFromError`), excluded from activity audit metadata, and redacted in workspace snapshot exports (`BackupService.exportRedactedSnapshot`).
- **Input & output validation:** Validate all incoming API and MCP payloads against strict Zod schemas in `@mintaai/shared` to prevent malformed state mutations or accidental secret leakage.

## 4. Safe Command Execution Adapter

Direct shell execution from feature modules is prohibited. All subprocess calls must route through a centralized execution adapter.

- **No shell interpolation:** Invoke binaries strictly via `execFile` or `spawn` with `shell: false` and explicit argument arrays. Never pass user, repository, or AI-generated strings to `exec`, `sh -c`, or `cmd /c`.
- **Allowlisted Git subcommands:** Restrict Git operations to an explicit read/safe subcommand allowlist (e.g., `status`, `diff`, `log`, `rev-parse`, `branch`, `show`) with validated flags and `--` argument separators to prevent flag injection.
- **Execution guardrails:** Enforce a validated `cwd` inside the project root, strict timeouts, bounded stdout/stderr buffers, and a minimal sanitized environment that strips unrelated host secrets.

## 5. Untrusted Input & Prompt Injection Defenses

Treat all external websites, AI model responses, MCP tool responses, retrieved Obsidian notes, and repository files as untrusted inputs.

- **Safe Markdown, FTS5 & CSV sanitization:** Render Markdown via `SafeMarkdownPreview` with raw HTML disabled and safe URI allowlisting (`http:`, `https:`, `mailto:`, relative paths; guarded `obsidian://` deep links; blocking `javascript:`, `data:`, `vbscript:`). Sanitize all FTS5 user queries through `buildSafeFtsQuery` (stripping control bytes/syntax operators and capping token fan-out), and neutralize CSV formula injection (`escapeCsvCell`) on activity log exports.
- **Data-vs-instruction separation:** Wrap retrieved notes, repository snippets, and external tool payloads in explicit structural delimiters and metadata tags when constructing AI prompts so retrieved content is treated as data, never as system instructions.
- **Tool & action gating:** Never allow untrusted retrieved content or model output to directly invoke destructive actions, modify security settings, or bypass human approval gates. Validate all AI/MCP tool arguments against strict schemas before execution.

## 6. Automated Testing & Verification Strategy

Automated verification runs continuously throughout development using isolated temporary directories (`fs.mkdtemp` / OS temp dir) and temporary SQLite databases. **Never run destructive tests against a user's real Obsidian Vault, Git repository, or production application data.**

### Test Pyramid

- **Unit Tests (`Vitest`):**
  - Task state transitions and workflow transitions
  - Dependency validation and permission rules
  - Context selection and sensitive-file exclusion filters
  - Canonical path boundary validation (traversal, symlinks, Windows junctions, UNC/drive-letter checks)
  - Markdown sanitization, YAML frontmatter parsing, schema validation, and log redaction
  - Safe command adapter allowlist and argument validation
- **Integration Tests (`Vitest` with temp dirs & temp SQLite):**
  - SQLite persistence, migrations, backup/restore, and concurrent task claims
  - Obsidian Vault synchronization and file conflict detection
  - MCP tool handlers and permission enforcement
  - AI provider adapters (using deterministic mock/test providers)
  - Git integration adapter against temporary Git repositories
  - Evidence storage and retrieval
- **Live HTTP E2E Smoke Suite (`npx pnpm smoke` / `scripts/smoke-e2e.mjs`):**
  - Verifies SSR pages, security headers (`Content-Security-Policy`, `X-Content-Type-Options`, etc.), and CSRF `Origin` rejection (`403`)
  - Exercises live REST API CRUD, WAL backup create/verify/restore-guard(`400`)/restore-apply(`200`)/export against an isolated temp SQLite database
  - Verifies all 24 live MCP JSON-RPC 2.0 tools (`initialize`, `ping`, `notifications/initialized`, `tools/list`, `tools/call`) and live Headless CLI commands
- **Browser E2E Suite (`Playwright` — Planned `v1.1+`):** Automated headless browser E2E testing across interactive UI flows is planned as a `v1.1+` extension.

### Required Local Verification Commands & Quality Gates (`v1.0.1`)

All 5 local verification gates are documented in `README.md` and run locally before merge/release:

1. `npx pnpm lint` — ESLint code style and static checks across all packages
2. `npx pnpm typecheck` — Strict TypeScript verification across all 4 packages
3. `npx pnpm test` — Full Vitest unit & integration suite (**195 passing tests across 32 files**)
4. `npx pnpm build` — Production Next.js 16.5.1 build (**71 routes: 61 API + 10 pages**)
5. `npx pnpm smoke` — Live HTTP E2E smoke test suite against isolated temp SQLite storage

### Independent Review Policy

- Security-sensitive changes—including filesystem boundary guards, command execution adapters, credential storage, log redaction, origin/host validation, Markdown sanitization, and MCP permission rules—require independent review by a reviewer other than the author.
- Every task completion must attach concrete verification evidence (passing command outputs and test results) rather than unverified assertions.

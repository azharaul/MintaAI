# MintaAI Security Baseline & Testing Strategy

This document defines the mandatory security controls, boundary rules, credential policies, and verification strategy for MintaAI, aligned with `MASTER_PROMPT.md` Sections 10 and 13.

## 1. Local-First Threat Model

Do not assume localhost applications are automatically secure. Local web services remain exposed to malicious browser tabs (DNS rebinding, CSRF), compromised local scripts, untrusted repository contents, and prompt injection via retrieved documents.

- **Loopback-only binding:** Bind local HTTP/API and MCP servers exclusively to `127.0.0.1` by default. Never bind to `0.0.0.0` or expose MintaAI through public tunnels or port forwarding without explicit user authorization.
- **Origin & Host validation:** Enforce strict `Host` header checks (`127.0.0.1`, `localhost`) and `Origin` allowlists on all mutating endpoints to block DNS rebinding and cross-site requests. Reject requests with unexpected origins or missing required local-service auth tokens where applicable.
- **Explicit approval for destructive actions:** Operations that delete data, overwrite conflicted files, reset state, or trigger external side effects must require explicit user confirmation.
- **Safe configuration & data integrity:** Validate all configuration updates against strict schemas before persistence, maintain SQLite backup/restore paths, and enforce conflict-safe document synchronization before writing to a Vault or workspace.
- **External provider disclosure:** When external AI providers are configured, clearly communicate to the user which project files, notes, or metadata will be transmitted before sending.

## 2. Project-Scoped Filesystem Boundary Validation

All file reads, writes, directory walks, watchers, and indexers must pass through a single canonical path-validation guard scoped to registered project roots or connected Obsidian Vault roots.

- **Canonical resolution:** Resolve existing paths with `fs.realpath` (and resolve the nearest existing ancestor via `fs.realpath` for not-yet-created write targets) before checking containment against the canonical root directory.
- **Path traversal blocking:** Reject null bytes (`\0`), unresolved `..` segments, and any canonical path whose `path.relative(canonicalRoot, canonicalTarget)` starts with `..` or is absolute.
- **Symlink & Windows junction validation:** Always evaluate the final resolved target of symlinks, Windows directory junctions, and NTFS reparse points. Reject any link that resolves outside the canonical project or Vault root.
- **Windows UNC & drive-letter checks:** Reject UNC network paths (`\\server\share`), extended-length/device paths (`\\?\`, `\\.\`), NTFS alternate data streams (`:`), and paths targeting a different drive letter than the canonical root.
- **Sensitive file exclusion:** Exclude sensitive files and directories from indexing, context selection, search, and AI transmission by default:
  - Environment and secret files: `.env`, `.env.*`, `*.secret`, `secrets.*`, `credentials.json`, `.npmrc`, `.netrc`
  - Repository and tool internals: `.git/`, `.obsidian/` (internal plugins, workspace state, and config)
  - Private keys and certificates: `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_ed25519`, `*.keystore`
  - Unrelated personal documents outside the registered project scope

## 3. Credential Safety & Log Redaction

- **Secure storage:** Store provider API keys and tokens in the OS credential store (Windows Credential Manager, macOS Keychain, Linux Secret Service) or resolve them at runtime from environment variable references / ephemeral session memory.
- **Zero plaintext persistence:** Never store plaintext API keys, tokens, or passwords in SQLite databases, Obsidian Vault Markdown files, project config files, Git history, or exported bundles.
- **Structured log & error redaction:** Apply a central redaction filter to all application logs, audit trails, error stack traces, and debug exports. Redact `Authorization` / `x-api-key` headers, bearer tokens, known provider key prefixes (`sk-`, `AIza`, `ghp_`, `xox`), and any registered secret values before emission.
- **Input & output validation:** Validate all incoming API/MCP payloads and outgoing structured responses against explicit schemas to prevent malformed state mutations or accidental secret leakage.

## 4. Safe Command Execution Adapter

Direct shell execution from feature modules is prohibited. All subprocess calls must route through a centralized execution adapter.

- **No shell interpolation:** Invoke binaries strictly via `execFile` or `spawn` with `shell: false` and explicit argument arrays. Never pass user, repository, or AI-generated strings to `exec`, `sh -c`, or `cmd /c`.
- **Allowlisted Git subcommands:** Restrict Git operations to an explicit read/safe subcommand allowlist (e.g., `status`, `diff`, `log`, `rev-parse`, `branch`, `show`) with validated flags and `--` argument separators to prevent flag injection.
- **Execution guardrails:** Enforce a validated `cwd` inside the project root, strict timeouts, bounded stdout/stderr buffers, and a minimal sanitized environment that strips unrelated host secrets.

## 5. Untrusted Input & Prompt Injection Defenses

Treat all external websites, AI model responses, MCP tool responses, retrieved Obsidian notes, and repository files as untrusted inputs.

- **Safe Markdown rendering:** Render Markdown with raw HTML disabled (or strictly sanitized via a hardened allowlist sanitizer). Restrict link protocols to `http:`, `https:`, `mailto:`, and relative paths; block `javascript:`, `data:`, and `vbscript:` URIs. Enforce a strict Content Security Policy (CSP) in the web UI.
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
- **End-to-End Tests (`Playwright`):**
  - Create a project and configure a test AI provider
  - Generate a specification using the test provider
  - Connect a temporary test Obsidian Vault and save project documentation
  - Generate tasks and update the Kanban board
  - Retrieve and claim a task via MCP
  - Submit evidence, request approval, and complete the task
  - Retrieve stored project memory

### Required Verification Commands & Quality Gates

Reproducible commands must be documented in `README.md` and pass before merge:

1. `lint` (code style and static security lint rules)
2. `typecheck` (strict TypeScript verification)
3. `unit tests` (`Vitest`)
4. `integration tests` (`Vitest` against isolated temp dirs and temp SQLite)
5. `end-to-end tests` (`Playwright` full-flow suite)
6. `production build`
7. **Hallmark `sloplint` audit:** Run Hallmark sloplint checks on generated code and documentation to catch placeholder artifacts, dead code, and ungrounded claims.

### Independent Review Policy

- Security-sensitive changes—including filesystem boundary guards, command execution adapters, credential storage, log redaction, origin/host validation, Markdown sanitization, and MCP permission rules—require independent review by a reviewer other than the author.
- Every task completion must attach concrete verification evidence (passing command outputs and test results) rather than unverified assertions.

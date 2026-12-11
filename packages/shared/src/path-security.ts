import fs from "node:fs";
import path from "node:path";

export type PathSecurityErrorCode =
  | "INVALID_PATH_INPUT"
  | "NULL_BYTE_DETECTED"
  | "PATH_TRAVERSAL_BLOCKED"
  | "UNC_OR_DEVICE_PATH_BLOCKED"
  | "DRIVE_RELATIVE_PATH_BLOCKED"
  | "RESERVED_DEVICE_NAME_BLOCKED"
  | "DRIVE_LETTER_MISMATCH"
  | "ALTERNATE_DATA_STREAM_BLOCKED"
  | "OUTSIDE_ROOT_BOUNDARY"
  | "SENSITIVE_PATH_BLOCKED"
  | "ROOT_NOT_FOUND";

export class PathSecurityError extends Error {
  public readonly code: PathSecurityErrorCode;

  constructor(code: PathSecurityErrorCode, message: string) {
    super(message);
    this.name = "PathSecurityError";
    this.code = code;
  }
}

export interface ValidatePathOptions {
  /** Allow paths matching sensitive exclusions (.env, .git, *.pem, etc.). Defaults to false. */
  allowSensitive?: boolean;
  /** Allow the target path to resolve to the root directory itself. Defaults to true. */
  allowRoot?: boolean;
}

const SENSITIVE_EXACT_NAMES = new Set([
  ".env",
  ".git",
  ".obsidian",
  ".npmrc",
  ".netrc",
  "credentials.json",
  "id_rsa",
  "id_ed25519",
]);

const SENSITIVE_EXTENSIONS = [
  ".pem",
  ".key",
  ".p12",
  ".pfx",
  ".keystore",
  ".secret",
];

const WINDOWS_RESERVED_DEVICE_RE = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;
const WINDOWS_DRIVE_RELATIVE_RE = /^[A-Za-z]:(?![\\/])/;
const SAFE_EXTERNAL_URI_PROTOCOLS = new Set([
  "http:",
  "https:",
  "mailto:",
  "obsidian:",
]);
const ASCII_CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

/**
 * Normalizes a path segment for cross-platform security checks by stripping trailing
 * spaces and dots (which NTFS silently trims on Windows) and lowercasing.
 */
function normalizeSegmentForSecurity(rawSegment: string): string {
  return rawSegment.replace(/[\s.]+$/, "").toLowerCase();
}

/**
 * Returns true if any segment of `targetPath` matches MintaAI's sensitive file/directory exclusion rules.
 */
export function isSensitivePath(targetPath: string): boolean {
  const normalized = targetPath.replace(/\\/g, "/");
  const segments = normalized
    .split("/")
    .filter((segment) => segment.length > 0);

  for (const rawSegment of segments) {
    const segment = normalizeSegmentForSecurity(rawSegment);
    if (segment.length === 0) {
      continue;
    }

    if (SENSITIVE_EXACT_NAMES.has(segment)) {
      return true;
    }

    if (segment.startsWith(".env.") || segment.startsWith("secrets.")) {
      return true;
    }

    for (const ext of SENSITIVE_EXTENSIONS) {
      if (segment.endsWith(ext)) {
        return true;
      }
    }
  }

  return false;
}

function hasWindowsReservedDeviceName(inputPath: string): boolean {
  const withoutDrive = /^[A-Za-z]:/.test(inputPath)
    ? inputPath.slice(2)
    : inputPath;
  const segments = withoutDrive
    .split(/[\\/]+/)
    .filter((segment) => segment.length > 0);

  for (const segment of segments) {
    const stripped = segment.replace(/[\s.]+$/, "");
    if (stripped.length === 0) {
      continue;
    }
    const dotIdx = stripped.indexOf(".");
    const baseName = (
      dotIdx === -1 ? stripped : stripped.slice(0, dotIdx)
    ).trimEnd();
    if (WINDOWS_RESERVED_DEVICE_RE.test(baseName)) {
      return true;
    }
  }

  return false;
}

function extractWindowsDriveLetter(inputPath: string): string | null {
  const match = /^([A-Za-z]):/.exec(inputPath);
  return match?.[1] ? match[1].toUpperCase() : null;
}

function hasPathTraversalSegment(inputPath: string): boolean {
  const segments = inputPath.split(/[\\/]+/);
  return segments.some((segment) => segment === "..");
}

function assertSafeRawPath(rawPath: string, canonicalRoot?: string): void {
  if (typeof rawPath !== "string" || rawPath.trim().length === 0) {
    throw new PathSecurityError(
      "INVALID_PATH_INPUT",
      "Path must be a non-empty string",
    );
  }

  if (rawPath.includes("\0")) {
    throw new PathSecurityError(
      "NULL_BYTE_DETECTED",
      "Path contains null byte",
    );
  }

  if (/[\r\n]/.test(rawPath)) {
    throw new PathSecurityError(
      "INVALID_PATH_INPUT",
      "Path must not contain line breaks",
    );
  }

  const trimmed = rawPath.trim();

  // Block Windows UNC paths (\\server\share, //server/share, /\server\share, \/server/share)
  // and device/extended paths (\\?\, \\.\) even with leading whitespace or mixed slashes.
  if (/^[/\\]{2}/.test(trimmed)) {
    throw new PathSecurityError(
      "UNC_OR_DEVICE_PATH_BLOCKED",
      "UNC network paths and Windows device paths are not permitted",
    );
  }

  // Block Windows drive-relative paths (e.g. C:foo, D:bar\baz)
  if (WINDOWS_DRIVE_RELATIVE_RE.test(trimmed)) {
    throw new PathSecurityError(
      "DRIVE_RELATIVE_PATH_BLOCKED",
      `Windows drive-relative paths are not permitted: "${trimmed}"`,
    );
  }

  // Block NTFS alternate data streams (any ':' after an optional leading drive letter like C:)
  const afterDrive = /^[A-Za-z]:/.test(trimmed) ? trimmed.slice(2) : trimmed;
  if (afterDrive.includes(":")) {
    throw new PathSecurityError(
      "ALTERNATE_DATA_STREAM_BLOCKED",
      "NTFS alternate data streams or colon-delimited paths are not permitted",
    );
  }

  // Block Windows reserved device names (CON, PRN, AUX, NUL, COM1-COM9, LPT1-LPT9)
  if (hasWindowsReservedDeviceName(trimmed)) {
    throw new PathSecurityError(
      "RESERVED_DEVICE_NAME_BLOCKED",
      "Windows reserved device names (CON, PRN, AUX, NUL, COM1-COM9, LPT1-LPT9) are not permitted",
    );
  }

  if (hasPathTraversalSegment(trimmed)) {
    throw new PathSecurityError(
      "PATH_TRAVERSAL_BLOCKED",
      'Path traversal segments ("..") are not permitted',
    );
  }

  if (canonicalRoot) {
    const rootDrive = extractWindowsDriveLetter(canonicalRoot);
    const targetDrive = extractWindowsDriveLetter(trimmed);
    if (rootDrive && targetDrive && rootDrive !== targetDrive) {
      throw new PathSecurityError(
        "DRIVE_LETTER_MISMATCH",
        `Target drive "${targetDrive}:" does not match root drive "${rootDrive}:"`,
      );
    }
  }
}

function isWithinCanonicalRoot(
  canonicalRoot: string,
  canonicalTarget: string,
  allowRoot: boolean,
): boolean {
  const rel = path.relative(canonicalRoot, canonicalTarget);
  if (rel === "") {
    return allowRoot;
  }
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    return false;
  }
  return true;
}

function resolveWithNearestAncestorSync(candidatePath: string): string {
  try {
    return fs.realpathSync(candidatePath);
  } catch (err) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code !== "ENOENT") {
      throw err;
    }
  }

  const missingSegments: string[] = [];
  let current = candidatePath;

  while (true) {
    const parent = path.dirname(current);
    if (parent === current) {
      throw new PathSecurityError(
        "ROOT_NOT_FOUND",
        `No existing ancestor found for path: ${candidatePath}`,
      );
    }
    missingSegments.unshift(path.basename(current));
    current = parent;

    try {
      const realAncestor = fs.realpathSync(current);
      return path.join(realAncestor, ...missingSegments);
    } catch (err) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code !== "ENOENT") {
        throw err;
      }
    }
  }
}

async function resolveWithNearestAncestorAsync(
  candidatePath: string,
): Promise<string> {
  try {
    return await fs.promises.realpath(candidatePath);
  } catch (err) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code !== "ENOENT") {
      throw err;
    }
  }

  const missingSegments: string[] = [];
  let current = candidatePath;

  while (true) {
    const parent = path.dirname(current);
    if (parent === current) {
      throw new PathSecurityError(
        "ROOT_NOT_FOUND",
        `No existing ancestor found for path: ${candidatePath}`,
      );
    }
    missingSegments.unshift(path.basename(current));
    current = parent;

    try {
      const realAncestor = await fs.promises.realpath(current);
      return path.join(realAncestor, ...missingSegments);
    } catch (err) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code !== "ENOENT") {
        throw err;
      }
    }
  }
}

function finalizeBoundaryCheck(
  canonicalRoot: string,
  canonicalTarget: string,
  options: ValidatePathOptions,
): string {
  const allowRoot = options.allowRoot ?? true;
  const allowSensitive = options.allowSensitive ?? false;

  if (!isWithinCanonicalRoot(canonicalRoot, canonicalTarget, allowRoot)) {
    throw new PathSecurityError(
      "OUTSIDE_ROOT_BOUNDARY",
      "Resolved path escapes the allowed root directory",
    );
  }

  if (!allowSensitive) {
    const relativeToRoot = path.relative(canonicalRoot, canonicalTarget);
    if (relativeToRoot !== "" && isSensitivePath(relativeToRoot)) {
      throw new PathSecurityError(
        "SENSITIVE_PATH_BLOCKED",
        `Access to sensitive path "${relativeToRoot}" is blocked by security policy`,
      );
    }
  }

  return canonicalTarget;
}

/**
 * Synchronously validates that `targetPath` resolves canonically inside `rootDir`
 * (following symlinks/junctions and checking nearest existing ancestor for new files).
 */
export function validatePathWithinRootSync(
  rootDir: string,
  targetPath: string,
  options: ValidatePathOptions = {},
): string {
  assertSafeRawPath(rootDir);
  const trimmedRoot = rootDir.trim();
  let canonicalRoot: string;
  try {
    canonicalRoot = fs.realpathSync(trimmedRoot);
  } catch {
    throw new PathSecurityError(
      "ROOT_NOT_FOUND",
      `Root directory does not exist: ${trimmedRoot}`,
    );
  }

  assertSafeRawPath(targetPath, canonicalRoot);
  const trimmedTarget = targetPath.trim();
  const candidate = path.isAbsolute(trimmedTarget)
    ? path.resolve(trimmedTarget)
    : path.resolve(canonicalRoot, trimmedTarget);

  const canonicalTarget = resolveWithNearestAncestorSync(candidate);
  return finalizeBoundaryCheck(canonicalRoot, canonicalTarget, options);
}

/**
 * Asynchronously validates that `targetPath` resolves canonically inside `rootDir`
 * (following symlinks/junctions and checking nearest existing ancestor for new files).
 */
export async function validatePathWithinRoot(
  rootDir: string,
  targetPath: string,
  options: ValidatePathOptions = {},
): Promise<string> {
  assertSafeRawPath(rootDir);
  const trimmedRoot = rootDir.trim();
  let canonicalRoot: string;
  try {
    canonicalRoot = await fs.promises.realpath(trimmedRoot);
  } catch {
    throw new PathSecurityError(
      "ROOT_NOT_FOUND",
      `Root directory does not exist: ${trimmedRoot}`,
    );
  }

  assertSafeRawPath(targetPath, canonicalRoot);
  const trimmedTarget = targetPath.trim();
  const candidate = path.isAbsolute(trimmedTarget)
    ? path.resolve(trimmedTarget)
    : path.resolve(canonicalRoot, trimmedTarget);

  const canonicalTarget = await resolveWithNearestAncestorAsync(candidate);
  return finalizeBoundaryCheck(canonicalRoot, canonicalTarget, options);
}

/**
 * Strips embedded credentials (`user:pass@` or `token@`) from Git remote URLs.
 * Preserves credential-free SCP-style SSH remotes such as `git@github.com:org/repo.git`.
 */
export function sanitizeGitRemoteUrl(
  rawUrl: string | null | undefined,
): string | null {
  if (!rawUrl) {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) {
    return null;
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.username = "";
      parsed.password = "";
      return parsed.toString();
    } catch {
      return trimmed.replace(/\/\/[^/@]+@/, "//");
    }
  }

  // Handle SCP-style SSH remotes like git:password@github.com:org/repo.git
  const scpMatch = /^([^@:\s]+):([^@\s]+)@([^:\s]+:.+)$/.exec(trimmed);
  if (scpMatch) {
    const [, user, , hostAndPath] = scpMatch;
    return `${user}@${hostAndPath}`;
  }

  return trimmed;
}

/**
 * Validates that a URI is safe to render in links or open externally.
 * Allows only `http:`, `https:`, `mailto:`, `obsidian:`, and safe relative paths (`/foo`, `./foo`).
 * Strictly rejects `javascript:`, `data:`, `vbscript:`, control characters, and protocol-relative `//` URLs.
 */
export function isSafeExternalUri(uri: string): boolean {
  if (typeof uri !== "string") {
    return false;
  }

  if (ASCII_CONTROL_CHARS_RE.test(uri)) {
    return false;
  }

  const trimmed = uri.trim();
  if (trimmed.length === 0) {
    return false;
  }

  if (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.startsWith("\\")
  ) {
    return false;
  }

  if (trimmed.startsWith("/") || trimmed.startsWith("./")) {
    return !trimmed.includes("\\");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (!SAFE_EXTERNAL_URI_PROTOCOLS.has(parsed.protocol)) {
    return false;
  }

  if (parsed.protocol === "http:" || parsed.protocol === "https:") {
    return /^https?:\/\//i.test(trimmed) && parsed.hostname.length > 0;
  }

  if (parsed.protocol === "mailto:") {
    return trimmed.slice("mailto:".length).trim().length > 0;
  }

  return trimmed.slice("obsidian:".length).trim().length > 0;
}

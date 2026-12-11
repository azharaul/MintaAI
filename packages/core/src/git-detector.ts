import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import {
  PathSecurityError,
  sanitizeGitRemoteUrl,
  type GitRepoInfo,
} from "@mintaai/shared";
import { CoreServiceError } from "./errors";

const execFileAsync = promisify(execFile);

const GIT_TIMEOUT_MS = 5000;

async function runGitCommand(
  cwd: string,
  args: string[],
): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync("git", ["--no-pager", ...args], {
      cwd,
      timeout: GIT_TIMEOUT_MS,
      windowsHide: true,
      maxBuffer: 512 * 1024,
    });
    const trimmed = stdout.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

const WINDOWS_DRIVE_RELATIVE_RE = /^[A-Za-z]:(?![\\/])/;
const WINDOWS_RESERVED_DEVICE_RE = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

export function assertSafeLocalDirectoryInput(rawPath: string): void {
  if (typeof rawPath !== "string" || rawPath.trim().length === 0) {
    throw new CoreServiceError(
      "VALIDATION_ERROR",
      "Local path must be a non-empty string",
      400,
    );
  }
  if (rawPath.includes("\0") || /[\r\n]/.test(rawPath)) {
    throw new CoreServiceError(
      "PATH_SECURITY_ERROR",
      "Path contains null byte or control characters",
      400,
    );
  }
  const trimmed = rawPath.trim();
  if (/^[/\\]{2}/.test(trimmed)) {
    throw new CoreServiceError(
      "PATH_SECURITY_ERROR",
      "UNC network paths and Windows device paths are not permitted",
      400,
    );
  }
  if (WINDOWS_DRIVE_RELATIVE_RE.test(trimmed)) {
    throw new CoreServiceError(
      "PATH_SECURITY_ERROR",
      `Windows drive-relative paths are not permitted: "${trimmed}"`,
      400,
    );
  }
  const afterDrive = /^[A-Za-z]:/.test(trimmed) ? trimmed.slice(2) : trimmed;
  if (afterDrive.includes(":")) {
    throw new CoreServiceError(
      "PATH_SECURITY_ERROR",
      "NTFS alternate data streams are not permitted",
      400,
    );
  }
  for (const segment of afterDrive.split(/[\\/]+/).filter(Boolean)) {
    const stripped = segment.replace(/[\s.]+$/, "");
    const dotIdx = stripped.indexOf(".");
    const baseName = (
      dotIdx === -1 ? stripped : stripped.slice(0, dotIdx)
    ).trimEnd();
    if (WINDOWS_RESERVED_DEVICE_RE.test(baseName)) {
      throw new CoreServiceError(
        "PATH_SECURITY_ERROR",
        "Windows reserved device names are not permitted in directory paths",
        400,
      );
    }
  }
}

/**
 * Resolves and validates that `inputPath` exists on disk and is a directory.
 */
export async function resolveExistingDirectory(
  inputPath: string,
): Promise<string> {
  assertSafeLocalDirectoryInput(inputPath);
  const resolved = path.resolve(inputPath.trim());

  let canonical: string;
  try {
    canonical = await fs.promises.realpath(resolved);
  } catch (err) {
    if (err instanceof PathSecurityError) {
      throw new CoreServiceError("PATH_SECURITY_ERROR", err.message, 400);
    }
    throw new CoreServiceError(
      "DIRECTORY_NOT_FOUND",
      `Directory does not exist: ${resolved}`,
      400,
    );
  }

  let stats: fs.Stats;
  try {
    stats = await fs.promises.stat(canonical);
  } catch {
    throw new CoreServiceError(
      "DIRECTORY_NOT_FOUND",
      `Unable to inspect directory: ${canonical}`,
      400,
    );
  }

  if (!stats.isDirectory()) {
    throw new CoreServiceError(
      "VALIDATION_ERROR",
      `Path is not a directory: ${canonical}`,
      400,
    );
  }

  return canonical;
}

/**
 * Safely inspects a local directory to detect Git repository metadata without using a shell.
 * Embedded credentials in remote URLs are always stripped via `sanitizeGitRemoteUrl`.
 */
export async function detectGitRepository(
  inputPath: string,
): Promise<GitRepoInfo> {
  const canonicalDir = await resolveExistingDirectory(inputPath);

  const isInsideWorkTree = await runGitCommand(canonicalDir, [
    "rev-parse",
    "--is-inside-work-tree",
  ]);

  if (isInsideWorkTree !== "true") {
    return {
      isGitRepo: false,
      rootPath: canonicalDir,
      currentBranch: null,
      defaultBranch: null,
      remoteUrl: null,
      isDirty: false,
      headCommit: null,
    };
  }

  const [
    topLevel,
    currentBranchRaw,
    headCommit,
    rawRemoteUrl,
    statusPorcelain,
    originHead,
  ] = await Promise.all([
    runGitCommand(canonicalDir, ["rev-parse", "--show-toplevel"]),
    runGitCommand(canonicalDir, ["rev-parse", "--abbrev-ref", "HEAD"]),
    runGitCommand(canonicalDir, ["rev-parse", "--short", "HEAD"]),
    runGitCommand(canonicalDir, ["config", "--get", "remote.origin.url"]),
    runGitCommand(canonicalDir, [
      "--no-optional-locks",
      "status",
      "--porcelain",
    ]),
    runGitCommand(canonicalDir, [
      "symbolic-ref",
      "--short",
      "refs/remotes/origin/HEAD",
    ]),
  ]);

  let rootPath = canonicalDir;
  if (topLevel) {
    try {
      rootPath = await fs.promises.realpath(topLevel);
    } catch {
      rootPath = path.resolve(topLevel);
    }
  }

  const currentBranch = currentBranchRaw === "HEAD" ? null : currentBranchRaw;
  let defaultBranch: string | null = null;
  if (originHead && originHead.startsWith("origin/")) {
    defaultBranch = originHead.slice("origin/".length);
  } else if (currentBranch) {
    defaultBranch = currentBranch;
  } else {
    defaultBranch = "main";
  }

  return {
    isGitRepo: true,
    rootPath,
    currentBranch,
    defaultBranch,
    remoteUrl: sanitizeGitRemoteUrl(rawRemoteUrl),
    isDirty: statusPorcelain !== null && statusPorcelain.length > 0,
    headCommit,
  };
}

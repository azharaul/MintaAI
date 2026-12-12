import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_DIRECTORIES = 500;
const DRIVE_RELATIVE_RE = /^[A-Za-z]:(?![\\/])/;
const RESERVED_WIN_NAMES = new Set([
  "CON",
  "PRN",
  "AUX",
  "NUL",
  "COM1",
  "COM2",
  "COM3",
  "COM4",
  "COM5",
  "COM6",
  "COM7",
  "COM8",
  "COM9",
  "LPT1",
  "LPT2",
  "LPT3",
  "LPT4",
  "LPT5",
  "LPT6",
  "LPT7",
  "LPT8",
  "LPT9",
]);
const SKIPPED_SYSTEM_DIRS = new Set([
  "$recycle.bin",
  "system volume information",
  "config.msi",
  "recovery",
  "$windows.~bt",
  "$windows.~ws",
]);

function validateRequestedPath(raw: string): string {
  if (raw.includes("\0") || /[\r\n]/.test(raw)) {
    throw new Error("INVALID_BROWSE_PATH");
  }
  const trimmed = raw.trim();
  if (
    !trimmed ||
    /^[/\\]{2}/.test(trimmed) ||
    DRIVE_RELATIVE_RE.test(trimmed)
  ) {
    throw new Error("INVALID_BROWSE_PATH");
  }

  const afterDrive = /^[A-Za-z]:/.test(trimmed) ? trimmed.slice(2) : trimmed;
  if (afterDrive.includes(":")) {
    throw new Error("INVALID_BROWSE_PATH");
  }

  for (const segment of afterDrive.split(/[\\/]+/)) {
    const base = segment
      .replace(/[\s.]+$/, "")
      .split(".")[0]
      ?.toUpperCase();
    if (base && RESERVED_WIN_NAMES.has(base)) {
      throw new Error("INVALID_BROWSE_PATH");
    }
  }

  return path.resolve(trimmed);
}

const INVALID_FOLDER_CHARS_RE = /[<>:"/\\|?*\x00-\x1f]/;

function validateFolderName(raw: unknown): string {
  if (typeof raw !== "string") {
    throw new Error("INVALID_FOLDER_NAME");
  }
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed === "." ||
    trimmed === ".." ||
    trimmed.length > 180 ||
    INVALID_FOLDER_CHARS_RE.test(trimmed) ||
    /[\s.]+$/.test(trimmed)
  ) {
    throw new Error("INVALID_FOLDER_NAME");
  }
  const base = trimmed.split(".")[0]?.toUpperCase();
  if (base && RESERVED_WIN_NAMES.has(base)) {
    throw new Error("INVALID_FOLDER_NAME");
  }
  return trimmed;
}

function normalizePathForCompare(p: string): string {
  const resolved = path.resolve(p).replace(/[\\/]+$/, "");
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

function isWithinProtectedTree(
  normalizedPath: string,
  protectedRoots: string[],
  sep: string,
): boolean {
  return protectedRoots.some(
    (root) =>
      normalizedPath === root || normalizedPath.startsWith(`${root}${sep}`),
  );
}

function isProtectedPath(
  targetPath: string,
  extraRoots?: { home?: string; cwd?: string },
): boolean {
  const resolved = path.resolve(targetPath);
  // Filesystem or drive root (e.g. "C:\", "D:\", "/")
  if (path.dirname(resolved) === resolved) {
    return true;
  }

  const normalized = normalizePathForCompare(resolved);
  const home = normalizePathForCompare(extraRoots?.home ?? os.homedir());
  if (normalized === home) {
    return true;
  }

  // Never allow renaming or deleting the running app directory or any ancestor of it
  let cwdCursor = path.resolve(
    /*turbopackIgnore: true*/
    extraRoots?.cwd ?? process.cwd(),
  );
  while (true) {
    if (normalizePathForCompare(cwdCursor) === normalized) {
      return true;
    }
    const parent = path.dirname(cwdCursor);
    if (parent === cwdCursor) break;
    cwdCursor = parent;
  }

  if (process.platform === "win32") {
    const winProtectedExact = new Set([
      "c:\\program files",
      "c:\\program files (x86)",
      "c:\\users",
      "c:\\programdata",
    ]);
    if (
      winProtectedExact.has(normalized) ||
      isWithinProtectedTree(normalized, ["c:\\windows"], "\\")
    ) {
      return true;
    }
  } else {
    const posixProtectedExact = new Set(["/home", "/root", "/var"]);
    const posixProtectedTrees = [
      "/bin",
      "/boot",
      "/dev",
      "/etc",
      "/lib",
      "/proc",
      "/sbin",
      "/sys",
      "/system",
      "/usr",
    ];
    if (
      posixProtectedExact.has(normalized) ||
      isWithinProtectedTree(normalized, posixProtectedTrees, "/")
    ) {
      return true;
    }
  }

  return false;
}

async function isProtectedOrRealProtectedPath(
  targetPath: string,
): Promise<boolean> {
  if (isProtectedPath(targetPath)) {
    return true;
  }

  const [realTarget, realHome, realCwd] = await Promise.all([
    fs.realpath(targetPath).catch(() => null),
    fs.realpath(os.homedir()).catch(() => path.resolve(os.homedir())),
    fs
      .realpath(/*turbopackIgnore: true*/ process.cwd())
      .catch(() => path.resolve(/*turbopackIgnore: true*/ process.cwd())),
  ]);

  if (!realTarget) {
    return false;
  }

  return (
    isProtectedPath(realTarget) ||
    isProtectedPath(realTarget, { home: realHome, cwd: realCwd })
  );
}

async function parseJsonObject(
  request: NextRequest,
): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function listQuickRoots(): Promise<
  Array<{ label: string; path: string }>
> {
  const roots: Array<{ label: string; path: string }> = [];
  const home = os.homedir();
  if (home) {
    roots.push({ label: "Home", path: path.resolve(home) });
  }

  if (process.platform === "win32") {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const checks = await Promise.all(
      letters.map(async (letter) => {
        const drivePath = `${letter}:\\`;
        try {
          await fs.access(drivePath);
          return { label: `${letter}:`, path: drivePath };
        } catch {
          return null;
        }
      }),
    );
    for (const item of checks) {
      if (item) {
        roots.push(item);
      }
    }
  } else {
    roots.push({ label: "/", path: "/" });
  }

  return roots;
}

export async function GET(request: NextRequest) {
  try {
    const rawPath = request.nextUrl.searchParams.get("path")?.trim() ?? "";
    let targetPath: string;
    if (!rawPath) {
      targetPath = path.resolve(os.homedir());
    } else {
      try {
        targetPath = validateRequestedPath(rawPath);
      } catch {
        return NextResponse.json(
          {
            code: "INVALID_PATH",
            message:
              "Invalid directory path. UNC paths, drive-relative paths, and reserved device names are not allowed.",
            statusCode: 400,
          },
          { status: 400 },
        );
      }
    }

    let stats;
    try {
      stats = await fs.stat(targetPath);
    } catch {
      return NextResponse.json(
        {
          code: "DIRECTORY_NOT_FOUND",
          message: `Directory does not exist or cannot be accessed: ${targetPath}`,
          statusCode: 404,
        },
        { status: 404 },
      );
    }

    if (!stats.isDirectory()) {
      targetPath = path.dirname(targetPath);
    }

    let entries;
    try {
      entries = await fs.readdir(targetPath, { withFileTypes: true });
    } catch {
      return NextResponse.json(
        {
          code: "DIRECTORY_UNREADABLE",
          message: `Permission denied reading directory: ${targetPath}`,
          statusCode: 403,
        },
        { status: 403 },
      );
    }

    const directories: Array<{ name: string; path: string }> = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) {
        continue;
      }
      if (SKIPPED_SYSTEM_DIRS.has(entry.name.toLowerCase())) {
        continue;
      }
      directories.push({
        name: entry.name,
        path: path.join(targetPath, entry.name),
      });
    }

    directories.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );

    const parentCandidate = path.dirname(targetPath);
    const parentPath = parentCandidate === targetPath ? null : parentCandidate;
    const roots = await listQuickRoots();

    return NextResponse.json({
      currentPath: targetPath,
      parentPath,
      roots,
      directories: directories.slice(0, MAX_DIRECTORIES),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json(
        {
          code: "INVALID_JSON",
          message: "Request body must be a JSON object.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    let parentPath: string;
    try {
      if (typeof body.parentPath !== "string") {
        throw new Error("INVALID_BROWSE_PATH");
      }
      parentPath = validateRequestedPath(body.parentPath);
    } catch {
      return NextResponse.json(
        {
          code: "INVALID_PATH",
          message: "Invalid parent directory path.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    let folderName: string;
    try {
      folderName = validateFolderName(body.folderName);
    } catch {
      return NextResponse.json(
        {
          code: "INVALID_FOLDER_NAME",
          message:
            'Invalid folder name. Avoid slashes, reserved Windows names, trailing dots, or characters <>:"|?*.',
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    let parentStats;
    try {
      parentStats = await fs.stat(parentPath);
    } catch {
      return NextResponse.json(
        {
          code: "DIRECTORY_NOT_FOUND",
          message: `Parent directory does not exist: ${parentPath}`,
          statusCode: 404,
        },
        { status: 404 },
      );
    }
    if (!parentStats.isDirectory()) {
      return NextResponse.json(
        {
          code: "NOT_A_DIRECTORY",
          message: `Path is not a directory: ${parentPath}`,
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    const createdPath = path.join(parentPath, folderName);
    if (
      normalizePathForCompare(path.dirname(createdPath)) !==
      normalizePathForCompare(parentPath)
    ) {
      return NextResponse.json(
        {
          code: "INVALID_FOLDER_NAME",
          message: "Folder name must stay inside the selected directory.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    try {
      await fs.stat(createdPath);
      return NextResponse.json(
        {
          code: "FOLDER_EXISTS",
          message: `Folder "${folderName}" already exists here.`,
          statusCode: 409,
        },
        { status: 409 },
      );
    } catch {
      // Does not exist yet — safe to create
    }

    try {
      await fs.mkdir(createdPath, { recursive: false });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "EEXIST") {
        return NextResponse.json(
          {
            code: "FOLDER_EXISTS",
            message: `Folder "${folderName}" already exists here.`,
            statusCode: 409,
          },
          { status: 409 },
        );
      }
      if (code === "EACCES" || code === "EPERM") {
        return NextResponse.json(
          {
            code: "PERMISSION_DENIED",
            message: `Permission denied creating folder in ${parentPath}.`,
            statusCode: 403,
          },
          { status: 403 },
        );
      }
      throw err;
    }

    return NextResponse.json(
      {
        createdPath,
        folderName,
        parentPath,
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json(
        {
          code: "INVALID_JSON",
          message: "Request body must be a JSON object.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    let targetPath: string;
    try {
      if (typeof body.targetPath !== "string") {
        throw new Error("INVALID_BROWSE_PATH");
      }
      targetPath = validateRequestedPath(body.targetPath);
    } catch {
      return NextResponse.json(
        {
          code: "INVALID_PATH",
          message: "Invalid target directory path.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    if (await isProtectedOrRealProtectedPath(targetPath)) {
      return NextResponse.json(
        {
          code: "PROTECTED_PATH",
          message:
            "System, drive root, home, or active workspace directories cannot be renamed.",
          statusCode: 403,
        },
        { status: 403 },
      );
    }

    let newName: string;
    try {
      newName = validateFolderName(body.newName);
    } catch {
      return NextResponse.json(
        {
          code: "INVALID_FOLDER_NAME",
          message:
            'Invalid folder name. Avoid slashes, reserved Windows names, trailing dots, or characters <>:"|?*.',
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    let stats;
    try {
      stats = await fs.lstat(targetPath);
    } catch {
      return NextResponse.json(
        {
          code: "DIRECTORY_NOT_FOUND",
          message: `Directory does not exist: ${targetPath}`,
          statusCode: 404,
        },
        { status: 404 },
      );
    }
    if (!stats.isDirectory() || stats.isSymbolicLink()) {
      return NextResponse.json(
        {
          code: "NOT_A_DIRECTORY",
          message: "Only regular directories can be renamed here.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    const parentPath = path.dirname(targetPath);
    const renamedPath = path.join(parentPath, newName);
    if (
      normalizePathForCompare(path.dirname(renamedPath)) !==
      normalizePathForCompare(parentPath)
    ) {
      return NextResponse.json(
        {
          code: "INVALID_FOLDER_NAME",
          message: "New folder name must stay in the same parent directory.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    if (renamedPath === targetPath) {
      return NextResponse.json({
        oldPath: targetPath,
        renamedPath,
        folderName: newName,
        parentPath,
      });
    }

    const isCaseOnlyRename =
      process.platform === "win32" &&
      normalizePathForCompare(renamedPath) ===
        normalizePathForCompare(targetPath);

    if (!isCaseOnlyRename) {
      try {
        await fs.stat(renamedPath);
        return NextResponse.json(
          {
            code: "FOLDER_EXISTS",
            message: `A folder or file named "${newName}" already exists here.`,
            statusCode: 409,
          },
          { status: 409 },
        );
      } catch {
        // Safe to rename
      }
    }

    try {
      await fs.rename(targetPath, renamedPath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "EACCES" || code === "EPERM" || code === "EBUSY") {
        return NextResponse.json(
          {
            code: "PERMISSION_DENIED",
            message:
              "Could not rename folder (permission denied or folder is currently open in another app).",
            statusCode: 403,
          },
          { status: 403 },
        );
      }
      throw err;
    }

    return NextResponse.json({
      oldPath: targetPath,
      renamedPath,
      folderName: newName,
      parentPath,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json(
        {
          code: "INVALID_JSON",
          message: "Request body must be a JSON object.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    if (body.confirm !== true) {
      return NextResponse.json(
        {
          code: "CONFIRMATION_REQUIRED",
          message:
            "Explicit confirmation (confirm: true) is required to delete a folder.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    let targetPath: string;
    try {
      if (typeof body.targetPath !== "string") {
        throw new Error("INVALID_BROWSE_PATH");
      }
      targetPath = validateRequestedPath(body.targetPath);
    } catch {
      return NextResponse.json(
        {
          code: "INVALID_PATH",
          message: "Invalid target directory path.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    if (await isProtectedOrRealProtectedPath(targetPath)) {
      return NextResponse.json(
        {
          code: "PROTECTED_PATH",
          message:
            "System, drive root, home, or active workspace directories cannot be deleted.",
          statusCode: 403,
        },
        { status: 403 },
      );
    }

    let stats;
    try {
      stats = await fs.lstat(targetPath);
    } catch {
      return NextResponse.json(
        {
          code: "DIRECTORY_NOT_FOUND",
          message: `Directory does not exist: ${targetPath}`,
          statusCode: 404,
        },
        { status: 404 },
      );
    }
    if (!stats.isDirectory() || stats.isSymbolicLink()) {
      return NextResponse.json(
        {
          code: "NOT_A_DIRECTORY",
          message: "Only regular directories can be deleted here.",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    const entries = await fs.readdir(targetPath);
    const allowNonEmpty = body.allowNonEmpty === true;
    if (entries.length > 0 && !allowNonEmpty) {
      return NextResponse.json(
        {
          code: "DIRECTORY_NOT_EMPTY",
          itemCount: entries.length,
          message: `Folder is not empty (${entries.length} item${entries.length === 1 ? "" : "s"}). Confirm recursive deletion to proceed.`,
          statusCode: 409,
        },
        { status: 409 },
      );
    }

    try {
      if (entries.length === 0) {
        await fs.rmdir(targetPath);
      } else {
        await fs.rm(targetPath, { recursive: true, force: false });
      }
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "EACCES" || code === "EPERM" || code === "EBUSY") {
        return NextResponse.json(
          {
            code: "PERMISSION_DENIED",
            message:
              "Could not delete folder (permission denied or files inside are open in another app).",
            statusCode: 403,
          },
          { status: 403 },
        );
      }
      throw err;
    }

    return NextResponse.json({
      deletedPath: targetPath,
      parentPath: path.dirname(targetPath),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

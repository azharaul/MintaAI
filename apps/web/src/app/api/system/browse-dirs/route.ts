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

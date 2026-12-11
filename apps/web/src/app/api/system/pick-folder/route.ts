import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

const PICKER_TIMEOUT_MS = 120_000;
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

function sanitizeTitle(raw: unknown): string {
  if (typeof raw !== "string") {
    return "Select Folder";
  }
  const cleaned = raw.replace(/[\r\n\t\0-\x1f\x7f]/g, " ").trim();
  if (!cleaned) {
    return "Select Folder";
  }
  return cleaned.slice(0, 100);
}

async function resolveSafeInitialPath(raw: unknown): Promise<string | null> {
  if (typeof raw !== "string") {
    return null;
  }
  if (raw.includes("\0") || /[\r\n]/.test(raw)) {
    return null;
  }
  const trimmed = raw.trim();
  if (
    !trimmed ||
    /^[/\\]{2}/.test(trimmed) ||
    DRIVE_RELATIVE_RE.test(trimmed)
  ) {
    return null;
  }

  const afterDrive = /^[A-Za-z]:/.test(trimmed) ? trimmed.slice(2) : trimmed;
  if (afterDrive.includes(":")) {
    return null;
  }

  for (const segment of afterDrive.split(/[\\/]+/)) {
    const base = segment
      .replace(/[\s.]+$/, "")
      .split(".")[0]
      ?.toUpperCase();
    if (base && RESERVED_WIN_NAMES.has(base)) {
      return null;
    }
  }

  const resolved = path.resolve(trimmed);
  try {
    const stats = await fs.stat(resolved);
    if (stats.isDirectory()) {
      return resolved;
    }
  } catch {
    const parent = path.dirname(resolved);
    try {
      const parentStats = await fs.stat(parent);
      if (parentStats.isDirectory()) {
        return parent;
      }
    } catch {
      return null;
    }
  }
  return null;
}

async function pickFolderWindows(
  title: string,
  initialPath: string | null,
): Promise<{ supported: boolean; cancelled: boolean; path: string | null }> {
  const psScript = [
    "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
    "Add-Type -AssemblyName System.Windows.Forms",
    "$owner = New-Object System.Windows.Forms.Form",
    "$owner.TopMost = $true",
    "$owner.StartPosition = [System.Windows.Forms.FormStartPosition]::CenterScreen",
    "$owner.Opacity = 0",
    "$owner.ShowInTaskbar = $false",
    "$dialog = New-Object System.Windows.Forms.FolderBrowserDialog",
    "$dialog.Description = $env:MINTAAI_PICKER_TITLE",
    "$dialog.ShowNewFolderButton = $true",
    "if ($env:MINTAAI_PICKER_INIT -and (Test-Path -LiteralPath $env:MINTAAI_PICKER_INIT)) { $dialog.SelectedPath = $env:MINTAAI_PICKER_INIT }",
    "$result = $dialog.ShowDialog($owner)",
    "$owner.Dispose()",
    "if ($result -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $dialog.SelectedPath }",
  ].join("; ");

  try {
    const { stdout } = await execFileAsync(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-STA", "-Command", psScript],
      {
        timeout: PICKER_TIMEOUT_MS,
        windowsHide: true,
        env: {
          ...process.env,
          MINTAAI_PICKER_TITLE: title,
          MINTAAI_PICKER_INIT: initialPath ?? "",
        },
      },
    );
    const selected = stdout.trim();
    if (!selected) {
      return { supported: true, cancelled: true, path: null };
    }
    return { supported: true, cancelled: false, path: path.resolve(selected) };
  } catch {
    return { supported: false, cancelled: false, path: null };
  }
}

async function pickFolderMac(
  title: string,
  initialPath: string | null,
): Promise<{ supported: boolean; cancelled: boolean; path: string | null }> {
  const script = initialPath
    ? "on run argv\nset p to POSIX path of (choose folder with prompt (item 1 of argv) default location (POSIX file (item 2 of argv)))\nreturn p\nend run"
    : "on run argv\nset p to POSIX path of (choose folder with prompt (item 1 of argv))\nreturn p\nend run";
  const args = initialPath
    ? ["-e", script, "--", title, initialPath]
    : ["-e", script, "--", title];

  try {
    const { stdout } = await execFileAsync("osascript", args, {
      timeout: PICKER_TIMEOUT_MS,
    });
    const selected = stdout.trim();
    if (!selected) {
      return { supported: true, cancelled: true, path: null };
    }
    return { supported: true, cancelled: false, path: path.resolve(selected) };
  } catch (err) {
    const stderr =
      typeof err === "object" && err !== null && "stderr" in err
        ? String((err as { stderr?: unknown }).stderr ?? "")
        : "";
    if (stderr.includes("-128")) {
      return { supported: true, cancelled: true, path: null };
    }
    return { supported: false, cancelled: false, path: null };
  }
}

async function pickFolderLinux(
  title: string,
  initialPath: string | null,
): Promise<{ supported: boolean; cancelled: boolean; path: string | null }> {
  const startDir = initialPath ?? os.homedir();
  const zenityArgs = [
    "--file-selection",
    "--directory",
    `--title=${title}`,
    `--filename=${startDir.endsWith("/") ? startDir : `${startDir}/`}`,
  ];
  try {
    const { stdout } = await execFileAsync("zenity", zenityArgs, {
      timeout: PICKER_TIMEOUT_MS,
    });
    const selected = stdout.trim();
    if (!selected) {
      return { supported: true, cancelled: true, path: null };
    }
    return { supported: true, cancelled: false, path: path.resolve(selected) };
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: unknown }).code
        : undefined;
    if (code === 1) {
      return { supported: true, cancelled: true, path: null };
    }
  }

  try {
    const { stdout } = await execFileAsync(
      "kdialog",
      ["--getexistingdirectory", startDir, "--title", title],
      { timeout: PICKER_TIMEOUT_MS },
    );
    const selected = stdout.trim();
    if (!selected) {
      return { supported: true, cancelled: true, path: null };
    }
    return { supported: true, cancelled: false, path: path.resolve(selected) };
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: unknown }).code
        : undefined;
    if (code === 1) {
      return { supported: true, cancelled: true, path: null };
    }
    return { supported: false, cancelled: false, path: null };
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: { initialPath?: unknown; title?: unknown } = {};
    try {
      const text = await request.text();
      if (text.trim()) {
        const parsed: unknown = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return NextResponse.json(
            {
              code: "INVALID_JSON",
              message: "Request body must be a JSON object",
              statusCode: 400,
            },
            { status: 400 },
          );
        }
        body = parsed as { initialPath?: unknown; title?: unknown };
      }
    } catch {
      return NextResponse.json(
        {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON",
          statusCode: 400,
        },
        { status: 400 },
      );
    }

    const title = sanitizeTitle(body.title);
    const initialPath = await resolveSafeInitialPath(body.initialPath);

    let result: { supported: boolean; cancelled: boolean; path: string | null };
    if (process.platform === "win32") {
      result = await pickFolderWindows(title, initialPath);
    } else if (process.platform === "darwin") {
      result = await pickFolderMac(title, initialPath);
    } else {
      result = await pickFolderLinux(title, initialPath);
    }

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

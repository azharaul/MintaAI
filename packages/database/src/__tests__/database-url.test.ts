import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeDatabase,
  createDatabase,
  normalizeDatabaseUrl,
  resolveDatabaseUrl,
} from "../client";

describe("resolveDatabaseUrl & normalizeDatabaseUrl", () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-dburl-"));
  });

  afterEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
    try {
      fs.rmSync(tempDir, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 50,
      });
    } catch {
      // ignore Windows SQLite WAL handle cleanup race
    }
  });

  it("handles in-memory SQLite specifications without filesystem mutation", () => {
    expect(normalizeDatabaseUrl(":memory:")).toBe(":memory:");
    expect(normalizeDatabaseUrl("file::memory:")).toBe(":memory:");
    expect(normalizeDatabaseUrl("file::memory:?cache=shared")).toBe(
      "file::memory:?cache=shared",
    );
    expect(normalizeDatabaseUrl("file:?mode=memory&cache=shared")).toBe(
      "file:?mode=memory&cache=shared",
    );
    expect(resolveDatabaseUrl(":memory:")).toBe(":memory:");
  });

  it("normalizes Windows file:///C:/... URLs without mangling drive letters", () => {
    expect(
      normalizeDatabaseUrl("file:///C:/Users/alice/mintaai.db", {
        platform: "win32",
        cwd: "D:\\work",
      }),
    ).toBe("file:///C:/Users/alice/mintaai.db");

    expect(
      normalizeDatabaseUrl("file:///c:/Users/alice/mintaai.db", {
        platform: "win32",
        cwd: "D:\\work",
      }),
    ).toBe("file:///c:/Users/alice/mintaai.db");

    expect(
      normalizeDatabaseUrl("file:///C:/Users/My%20User/data/mintaai.db", {
        platform: "win32",
        cwd: "C:\\work",
      }),
    ).toBe("file:///C:/Users/My%20User/data/mintaai.db");

    expect(
      normalizeDatabaseUrl("file://localhost/C:/Users/alice/mintaai.db", {
        platform: "win32",
        cwd: "C:\\work",
      }),
    ).toBe("file:///C:/Users/alice/mintaai.db");

    expect(
      normalizeDatabaseUrl("file:/C:/Users/alice/../bob/mintaai.db?mode=rwc", {
        platform: "win32",
        cwd: "C:\\work",
      }),
    ).toBe("file:///C:/Users/bob/mintaai.db?mode=rwc");

    expect(
      normalizeDatabaseUrl("file:///C:\\Users\\alice\\mintaai.db", {
        platform: "linux",
        cwd: "/app",
      }),
    ).toBe("file:///C:/Users/alice/mintaai.db");
  });

  it("normalizes plain absolute and relative paths on Windows", () => {
    expect(
      normalizeDatabaseUrl("C:\\Users\\alice\\mintaai.db", {
        platform: "win32",
        cwd: "D:\\repo",
      }),
    ).toBe("file:///C:/Users/alice/mintaai.db");

    expect(
      normalizeDatabaseUrl("C:/Users/My User/mintaai.db", {
        platform: "win32",
        cwd: "D:\\repo",
      }),
    ).toBe("file:///C:/Users/My%20User/mintaai.db");

    expect(
      normalizeDatabaseUrl("file:C:\\Users\\alice\\mintaai.db", {
        platform: "win32",
        cwd: "D:\\repo",
      }),
    ).toBe("file:///C:/Users/alice/mintaai.db");

    expect(
      normalizeDatabaseUrl("./data/mintaai.db", {
        platform: "win32",
        cwd: "C:\\workspace\\MintaAI",
      }),
    ).toBe("file:///C:/workspace/MintaAI/data/mintaai.db");

    expect(
      normalizeDatabaseUrl("file:./data/mintaai.db?mode=rwc", {
        platform: "win32",
        cwd: "D:\\projects\\MintaAI",
      }),
    ).toBe("file:///D:/projects/MintaAI/data/mintaai.db?mode=rwc");
  });

  it("normalizes file:// URLs and plain paths on Linux and macOS", () => {
    expect(
      normalizeDatabaseUrl("file:///tmp/mintaai.db", {
        platform: "linux",
        cwd: "/srv/app",
      }),
    ).toBe("file:///tmp/mintaai.db");

    expect(
      normalizeDatabaseUrl("file:///Users/alice/My%20App/mintaai.db?mode=ro", {
        platform: "darwin",
        cwd: "/Users/alice",
      }),
    ).toBe("file:///Users/alice/My%20App/mintaai.db?mode=ro");

    expect(
      normalizeDatabaseUrl("/var/lib/mintaai/app.db", {
        platform: "linux",
        cwd: "/srv/app",
      }),
    ).toBe("file:///var/lib/mintaai/app.db");

    expect(
      normalizeDatabaseUrl("/Users/alice/my data/mintaai.db", {
        platform: "darwin",
        cwd: "/Users/alice",
      }),
    ).toBe("file:///Users/alice/my%20data/mintaai.db");

    expect(
      normalizeDatabaseUrl("./data/mintaai.db", {
        platform: "linux",
        cwd: "/srv/mintaai",
      }),
    ).toBe("file:///srv/mintaai/data/mintaai.db");

    expect(
      normalizeDatabaseUrl("file:./data/mintaai.db", {
        platform: "darwin",
        cwd: "/Users/alice/MintaAI",
      }),
    ).toBe("file:///Users/alice/MintaAI/data/mintaai.db");
  });

  it("creates parent directories and opens a working database via resolveDatabaseUrl", async () => {
    const nestedDbPath = path.join(tempDir, "nested", "db dir", "mintaai.db");
    const url = resolveDatabaseUrl(nestedDbPath);

    expect(url.startsWith("file:///")).toBe(true);
    expect(fs.existsSync(path.dirname(nestedDbPath))).toBe(true);

    const db = await createDatabase(url);
    try {
      const result = await db.$client.execute("SELECT 1 AS ok;");
      expect(Number(result.rows[0]?.ok)).toBe(1);
    } finally {
      closeDatabase(db);
    }
  });
});

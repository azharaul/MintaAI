import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PathSecurityError,
  isSafeExternalUri,
  isSensitivePath,
  sanitizeGitRemoteUrl,
  validatePathWithinRoot,
  validatePathWithinRootSync,
} from "../path-security";

describe("path-security", () => {
  let rootDir: string;
  let outsideDir: string;

  beforeEach(() => {
    rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-root-"));
    outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), "mintaai-outside-"));
    fs.mkdirSync(path.join(rootDir, "src"), { recursive: true });
    fs.writeFileSync(path.join(rootDir, "src", "index.ts"), "export {};\n");
    fs.writeFileSync(path.join(outsideDir, "secret.txt"), "outside\n");
  });

  afterEach(() => {
    fs.rmSync(rootDir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  });

  it("allows valid existing and new paths within root (sync & async)", async () => {
    const existingSync = validatePathWithinRootSync(rootDir, "src/index.ts");
    const existingAsync = await validatePathWithinRoot(rootDir, "src/index.ts");
    const canonicalRoot = fs.realpathSync(rootDir);

    expect(existingSync).toBe(path.join(canonicalRoot, "src", "index.ts"));
    expect(existingAsync).toBe(existingSync);

    const newFile = await validatePathWithinRoot(
      rootDir,
      "src/nested/new-file.ts",
    );
    expect(newFile).toBe(
      path.join(canonicalRoot, "src", "nested", "new-file.ts"),
    );
  });

  it("rejects path traversal, null bytes, UNC paths, and ADS paths", async () => {
    expect(() =>
      validatePathWithinRootSync(rootDir, "../outside.txt"),
    ).toThrowError(PathSecurityError);
    await expect(
      validatePathWithinRoot(rootDir, "src/../../etc/passwd"),
    ).rejects.toMatchObject({
      code: "PATH_TRAVERSAL_BLOCKED",
    });
    await expect(
      validatePathWithinRoot(rootDir, "src/file\0.ts"),
    ).rejects.toMatchObject({
      code: "NULL_BYTE_DETECTED",
    });
    await expect(
      validatePathWithinRoot(rootDir, "\\\\server\\share\\file.txt"),
    ).rejects.toMatchObject({
      code: "UNC_OR_DEVICE_PATH_BLOCKED",
    });
    await expect(
      validatePathWithinRoot(rootDir, "file.txt:hidden"),
    ).rejects.toMatchObject({
      code: "ALTERNATE_DATA_STREAM_BLOCKED",
    });
  });

  it("rejects absolute paths outside root and enforces allowRoot option", async () => {
    await expect(
      validatePathWithinRoot(rootDir, path.join(outsideDir, "secret.txt")),
    ).rejects.toMatchObject({
      code: "OUTSIDE_ROOT_BOUNDARY",
    });

    await expect(
      validatePathWithinRoot(rootDir, rootDir, { allowRoot: false }),
    ).rejects.toMatchObject({
      code: "OUTSIDE_ROOT_BOUNDARY",
    });
  });

  it("blocks sensitive paths by default unless allowSensitive is true", async () => {
    expect(isSensitivePath(".env")).toBe(true);
    expect(isSensitivePath("config/.env.local")).toBe(true);
    expect(isSensitivePath(".git/config")).toBe(true);
    expect(isSensitivePath("certs/server.pem")).toBe(true);
    expect(isSensitivePath("keys/private.key")).toBe(true);
    expect(isSensitivePath(".obsidian/workspace.json")).toBe(true);
    expect(isSensitivePath("src/app.ts")).toBe(false);

    await expect(validatePathWithinRoot(rootDir, ".env")).rejects.toMatchObject(
      {
        code: "SENSITIVE_PATH_BLOCKED",
      },
    );
    await expect(
      validatePathWithinRoot(rootDir, ".env", { allowSensitive: true }),
    ).resolves.toContain(".env");
  });

  it("blocks symlinks/junctions escaping root boundary", async () => {
    const linkPath = path.join(rootDir, "escape-link");
    try {
      fs.symlinkSync(
        outsideDir,
        linkPath,
        process.platform === "win32" ? "junction" : "dir",
      );
    } catch {
      // Skip if environment disallows symlink/junction creation
      return;
    }

    await expect(
      validatePathWithinRoot(rootDir, "escape-link/secret.txt"),
    ).rejects.toMatchObject({
      code: "OUTSIDE_ROOT_BOUNDARY",
    });
  });

  it("sanitizes embedded credentials from Git remote URLs", () => {
    expect(
      sanitizeGitRemoteUrl(
        "https://user:ghp_secret123@github.com/azharaul/MintaAI.git",
      ),
    ).toBe("https://github.com/azharaul/MintaAI.git");
    expect(
      sanitizeGitRemoteUrl("https://token@github.com/azharaul/MintaAI.git"),
    ).toBe("https://github.com/azharaul/MintaAI.git");
    expect(sanitizeGitRemoteUrl("git@github.com:azharaul/MintaAI.git")).toBe(
      "git@github.com:azharaul/MintaAI.git",
    );
    expect(
      sanitizeGitRemoteUrl("git:secret@github.com:azharaul/MintaAI.git"),
    ).toBe("git@github.com:azharaul/MintaAI.git");
    expect(sanitizeGitRemoteUrl("")).toBeNull();
    expect(sanitizeGitRemoteUrl(null)).toBeNull();
  });

  it("blocks NTFS trailing dot and space tricks in isSensitivePath and path validation", async () => {
    expect(isSensitivePath(".env ")).toBe(true);
    expect(isSensitivePath(".env.")).toBe(true);
    expect(isSensitivePath(".env . ")).toBe(true);
    expect(isSensitivePath("config/.env.local.")).toBe(true);
    expect(isSensitivePath("config/.env.production   ")).toBe(true);
    expect(isSensitivePath("certs/key.pem.")).toBe(true);
    expect(isSensitivePath("certs/key.pem   ")).toBe(true);
    expect(isSensitivePath("certs/server.key. ")).toBe(true);
    expect(isSensitivePath(".git.")).toBe(true);
    expect(isSensitivePath(".git /config")).toBe(true);
    expect(isSensitivePath(".obsidian./workspace.json")).toBe(true);
    expect(isSensitivePath("credentials.json.")).toBe(true);
    expect(isSensitivePath("keys/id_rsa ")).toBe(true);
    expect(isSensitivePath("secrets.yaml. ")).toBe(true);
    expect(isSensitivePath("src/readme.md")).toBe(false);

    await expect(
      validatePathWithinRoot(rootDir, ".env "),
    ).rejects.toMatchObject({
      code: "SENSITIVE_PATH_BLOCKED",
    });
    await expect(
      validatePathWithinRoot(rootDir, "key.pem."),
    ).rejects.toMatchObject({
      code: "SENSITIVE_PATH_BLOCKED",
    });
    await expect(
      validatePathWithinRoot(rootDir, ".git."),
    ).rejects.toMatchObject({
      code: "SENSITIVE_PATH_BLOCKED",
    });
  });

  it("rejects Windows drive-relative paths", async () => {
    for (const candidate of [
      "C:foo",
      "c:foo\\bar",
      "D:.",
      "Z:../secret",
      "C:",
    ]) {
      expect(() => validatePathWithinRootSync(rootDir, candidate)).toThrowError(
        PathSecurityError,
      );
      await expect(
        validatePathWithinRoot(rootDir, candidate),
      ).rejects.toMatchObject({
        code: "DRIVE_RELATIVE_PATH_BLOCKED",
      });
    }
  });

  it("rejects Windows reserved device names with or without extensions", async () => {
    const reserved = [
      "CON",
      "con",
      "PRN",
      "AUX",
      "NUL",
      "COM1",
      "com9",
      "LPT1",
      "lpt9",
      "CON.txt",
      "nul.tar.gz",
      "dir/AUX .md",
      "sub/COM1/file.txt",
      "sub/LPT4.log",
      "NUL.",
    ];

    for (const candidate of reserved) {
      expect(() => validatePathWithinRootSync(rootDir, candidate)).toThrowError(
        PathSecurityError,
      );
      await expect(
        validatePathWithinRoot(rootDir, candidate),
      ).rejects.toMatchObject({
        code: "RESERVED_DEVICE_NAME_BLOCKED",
      });
    }

    // Non-reserved lookalikes must remain allowed
    for (const allowed of [
      "src/console.ts",
      "src/nullify.ts",
      "src/COM0.txt",
      "src/COM10.txt",
      "src/LPT0.txt",
      "src/printer.ts",
    ]) {
      await expect(
        validatePathWithinRoot(rootDir, allowed),
      ).resolves.toBeTypeOf("string");
    }
  });

  it("validates safe external URIs and rejects dangerous schemes, control chars, and protocol-relative URLs", () => {
    // Allowed URIs
    expect(isSafeExternalUri("http://localhost:3000/api")).toBe(true);
    expect(isSafeExternalUri("https://example.com/docs?page=1#intro")).toBe(
      true,
    );
    expect(isSafeExternalUri("HTTPS://GITHUB.COM/org/repo")).toBe(true);
    expect(isSafeExternalUri("mailto:dev@mintaai.local")).toBe(true);
    expect(
      isSafeExternalUri("obsidian://open?vault=My%20Vault&file=note.md"),
    ).toBe(true);
    expect(isSafeExternalUri("/foo")).toBe(true);
    expect(isSafeExternalUri("/projects/123?tab=specs#v1")).toBe(true);
    expect(isSafeExternalUri("./foo")).toBe(true);
    expect(isSafeExternalUri("./docs/spec.md")).toBe(true);

    // Rejected dangerous schemes
    expect(isSafeExternalUri("javascript:alert(1)")).toBe(false);
    expect(isSafeExternalUri("JAVASCRIPT:alert(1)")).toBe(false);
    expect(isSafeExternalUri("  javascript:alert(1)")).toBe(false);
    expect(isSafeExternalUri("data:text/html,<script>alert(1)</script>")).toBe(
      false,
    );
    expect(isSafeExternalUri("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeExternalUri("file:///etc/passwd")).toBe(false);
    expect(isSafeExternalUri("ftp://example.com/file")).toBe(false);

    // Rejected control characters
    expect(isSafeExternalUri("java\tscript:alert(1)")).toBe(false);
    expect(isSafeExternalUri("java\nscript:alert(1)")).toBe(false);
    expect(isSafeExternalUri("https://example.com\r\nX-Injected: 1")).toBe(
      false,
    );
    expect(isSafeExternalUri("https://example.com/\u0000test")).toBe(false);
    expect(isSafeExternalUri("/foo\u007fbar")).toBe(false);

    // Rejected protocol-relative, backslash, empty, and malformed URLs
    expect(isSafeExternalUri("//evil.com/phish")).toBe(false);
    expect(isSafeExternalUri("///evil.com")).toBe(false);
    expect(isSafeExternalUri("/\\evil.com")).toBe(false);
    expect(isSafeExternalUri("\\\\evil.com\\share")).toBe(false);
    expect(isSafeExternalUri("./foo\\bar")).toBe(false);
    expect(isSafeExternalUri("")).toBe(false);
    expect(isSafeExternalUri("   ")).toBe(false);
    expect(isSafeExternalUri("mailto:")).toBe(false);
    expect(isSafeExternalUri("obsidian:")).toBe(false);
    expect(isSafeExternalUri("https://")).toBe(false);
    expect(isSafeExternalUri("https:example.com")).toBe(false);
    expect(isSafeExternalUri("../escape")).toBe(false);
  });

  it("blocks leading-whitespace UNC, mixed-slash UNC, drive-relative bypasses, and line breaks", async () => {
    for (const unc of [
      " \\\\server\\share\\file.txt",
      "  //server/share/file.txt",
      "/\\server\\share\\file.txt",
      "\\/server/share/file.txt",
      " /\\server\\share",
    ]) {
      expect(() => validatePathWithinRootSync(rootDir, unc)).toThrowError(
        PathSecurityError,
      );
      await expect(validatePathWithinRoot(rootDir, unc)).rejects.toMatchObject({
        code: "UNC_OR_DEVICE_PATH_BLOCKED",
      });
    }

    await expect(
      validatePathWithinRoot(rootDir, " C:foo"),
    ).rejects.toMatchObject({
      code: "DRIVE_RELATIVE_PATH_BLOCKED",
    });
    await expect(
      validatePathWithinRoot(rootDir, "src/file\nname.ts"),
    ).rejects.toMatchObject({
      code: "INVALID_PATH_INPUT",
    });
  });
});

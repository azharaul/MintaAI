import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  PathSecurityError,
  isSensitivePath,
  sanitizeGitRemoteUrl,
  validatePathWithinRoot,
  validatePathWithinRootSync,
} from '../path-security';

describe('path-security', () => {
  let rootDir: string;
  let outsideDir: string;

  beforeEach(() => {
    rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mintaai-root-'));
    outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mintaai-outside-'));
    fs.mkdirSync(path.join(rootDir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(rootDir, 'src', 'index.ts'), 'export {};\n');
    fs.writeFileSync(path.join(outsideDir, 'secret.txt'), 'outside\n');
  });

  afterEach(() => {
    fs.rmSync(rootDir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  });

  it('allows valid existing and new paths within root (sync & async)', async () => {
    const existingSync = validatePathWithinRootSync(rootDir, 'src/index.ts');
    const existingAsync = await validatePathWithinRoot(rootDir, 'src/index.ts');
    const canonicalRoot = fs.realpathSync(rootDir);

    expect(existingSync).toBe(path.join(canonicalRoot, 'src', 'index.ts'));
    expect(existingAsync).toBe(existingSync);

    const newFile = await validatePathWithinRoot(rootDir, 'src/nested/new-file.ts');
    expect(newFile).toBe(path.join(canonicalRoot, 'src', 'nested', 'new-file.ts'));
  });

  it('rejects path traversal, null bytes, UNC paths, and ADS paths', async () => {
    expect(() => validatePathWithinRootSync(rootDir, '../outside.txt')).toThrowError(
      PathSecurityError,
    );
    await expect(validatePathWithinRoot(rootDir, 'src/../../etc/passwd')).rejects.toMatchObject({
      code: 'PATH_TRAVERSAL_BLOCKED',
    });
    await expect(validatePathWithinRoot(rootDir, 'src/file\0.ts')).rejects.toMatchObject({
      code: 'NULL_BYTE_DETECTED',
    });
    await expect(validatePathWithinRoot(rootDir, '\\\\server\\share\\file.txt')).rejects.toMatchObject({
      code: 'UNC_OR_DEVICE_PATH_BLOCKED',
    });
    await expect(validatePathWithinRoot(rootDir, 'file.txt:hidden')).rejects.toMatchObject({
      code: 'ALTERNATE_DATA_STREAM_BLOCKED',
    });
  });

  it('rejects absolute paths outside root and enforces allowRoot option', async () => {
    await expect(
      validatePathWithinRoot(rootDir, path.join(outsideDir, 'secret.txt')),
    ).rejects.toMatchObject({
      code: 'OUTSIDE_ROOT_BOUNDARY',
    });

    await expect(
      validatePathWithinRoot(rootDir, rootDir, { allowRoot: false }),
    ).rejects.toMatchObject({
      code: 'OUTSIDE_ROOT_BOUNDARY',
    });
  });

  it('blocks sensitive paths by default unless allowSensitive is true', async () => {
    expect(isSensitivePath('.env')).toBe(true);
    expect(isSensitivePath('config/.env.local')).toBe(true);
    expect(isSensitivePath('.git/config')).toBe(true);
    expect(isSensitivePath('certs/server.pem')).toBe(true);
    expect(isSensitivePath('keys/private.key')).toBe(true);
    expect(isSensitivePath('.obsidian/workspace.json')).toBe(true);
    expect(isSensitivePath('src/app.ts')).toBe(false);

    await expect(validatePathWithinRoot(rootDir, '.env')).rejects.toMatchObject({
      code: 'SENSITIVE_PATH_BLOCKED',
    });
    await expect(
      validatePathWithinRoot(rootDir, '.env', { allowSensitive: true }),
    ).resolves.toContain('.env');
  });

  it('blocks symlinks/junctions escaping root boundary', async () => {
    const linkPath = path.join(rootDir, 'escape-link');
    try {
      fs.symlinkSync(outsideDir, linkPath, process.platform === 'win32' ? 'junction' : 'dir');
    } catch {
      // Skip if environment disallows symlink/junction creation
      return;
    }

    await expect(validatePathWithinRoot(rootDir, 'escape-link/secret.txt')).rejects.toMatchObject({
      code: 'OUTSIDE_ROOT_BOUNDARY',
    });
  });

  it('sanitizes embedded credentials from Git remote URLs', () => {
    expect(sanitizeGitRemoteUrl('https://user:ghp_secret123@github.com/azharaul/MintaAI.git')).toBe(
      'https://github.com/azharaul/MintaAI.git',
    );
    expect(sanitizeGitRemoteUrl('https://token@github.com/azharaul/MintaAI.git')).toBe(
      'https://github.com/azharaul/MintaAI.git',
    );
    expect(sanitizeGitRemoteUrl('git@github.com:azharaul/MintaAI.git')).toBe(
      'git@github.com:azharaul/MintaAI.git',
    );
    expect(sanitizeGitRemoteUrl('git:secret@github.com:azharaul/MintaAI.git')).toBe(
      'git@github.com:azharaul/MintaAI.git',
    );
    expect(sanitizeGitRemoteUrl('')).toBeNull();
    expect(sanitizeGitRemoteUrl(null)).toBeNull();
  });
});

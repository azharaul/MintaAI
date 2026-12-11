import { describe, expect, it } from 'vitest';
import { createId, generateId, nowUtc } from '../ids';

describe('@mintaai/shared IDs and UTC timestamps', () => {
  it('generates 26-character Crockford Base32 ULIDs with optional trimmed prefixes', () => {
    const bare = generateId();
    expect(bare).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);

    const prefixed = generateId('prj');
    expect(prefixed).toMatch(/^prj_[0-9A-HJKMNP-TV-Z]{26}$/);

    const trimmed = createId('  tsk  ');
    expect(trimmed).toMatch(/^tsk_[0-9A-HJKMNP-TV-Z]{26}$/);

    const emptyPrefix = generateId('   ');
    expect(emptyPrefix).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it('produces unique IDs across rapid bursts', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId('mem')));
    expect(ids.size).toBe(100);
  });

  it('formats nowUtc() as a valid UTC ISO-8601 timestamp', () => {
    const iso = nowUtc();
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(Number.isNaN(Date.parse(iso))).toBe(false);
  });
});

import { randomBytes } from 'node:crypto';

const CROCKFORD_BASE32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const TIME_LENGTH = 10;
const RANDOM_LENGTH = 16;

/**
 * Returns the current timestamp formatted as a UTC ISO-8601 string.
 */
export function nowUtc(): string {
  return new Date().toISOString();
}

/**
 * Encodes a 48-bit millisecond timestamp into 10 Crockford Base32 characters.
 */
function encodeTime(timestampMs: number): string {
  let time = Math.floor(timestampMs);
  let encoded = '';
  for (let i = 0; i < TIME_LENGTH; i += 1) {
    const mod = time % 32;
    encoded = CROCKFORD_BASE32.charAt(mod) + encoded;
    time = Math.floor(time / 32);
  }
  return encoded;
}

/**
 * Encodes 80 bits of cryptographic randomness into 16 Crockford Base32 characters.
 */
function encodeRandom(): string {
  const bytes = randomBytes(10);
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += CROCKFORD_BASE32.charAt((value >>> bits) & 0x1f);
    }
  }

  return output.slice(0, RANDOM_LENGTH);
}

/**
 * Generates a collision-free, lexicographically time-sortable ULID-style ID.
 * Optionally prepends a domain prefix (e.g. `prj_01J...`).
 */
export function generateId(prefix?: string): string {
  const ulid = `${encodeTime(Date.now())}${encodeRandom()}`;
  if (prefix && prefix.trim().length > 0) {
    return `${prefix.trim()}_${ulid}`;
  }
  return ulid;
}

/**
 * Alias for `generateId`.
 */
export const createId = generateId;

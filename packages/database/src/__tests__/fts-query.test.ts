import { describe, expect, it } from "vitest";
import { buildSafeFtsQuery } from "../repositories/knowledge.repo";

describe("buildSafeFtsQuery (SQLite FTS5 query hardening)", () => {
  it("returns null for empty, whitespace-only, or punctuation-only queries", () => {
    expect(buildSafeFtsQuery("")).toBeNull();
    expect(buildSafeFtsQuery("   \t\n  ")).toBeNull();
    expect(buildSafeFtsQuery(`"'*():^{}[]\\`)).toBeNull();
  });

  it("wraps tokens in quoted prefix terms joined by AND", () => {
    expect(buildSafeFtsQuery("sqlite wal")).toBe(`"sqlite"* AND "wal"*`);
    expect(buildSafeFtsQuery("  FTS5   architecture  ")).toBe(
      `"FTS5"* AND "architecture"*`,
    );
  });

  it("strips FTS5 syntax injection characters and control bytes", () => {
    expect(buildSafeFtsQuery(`title:"hack"* OR (col:^1) {a}[b]\\c\0d`)).toBe(
      `"titlehack"* AND "OR"* AND "col1"* AND "abc"* AND "d"*`,
    );
  });

  it("safely quotes FTS5 boolean operators as literal prefix terms", () => {
    expect(buildSafeFtsQuery("NOT NEAR AND OR")).toBe(
      `"NOT"* AND "NEAR"* AND "AND"* AND "OR"*`,
    );
  });

  it("caps excessive token counts at 16 to prevent query blowup", () => {
    const manyTokens = Array.from({ length: 30 }, (_, i) => `tok${i}`).join(
      " ",
    );
    const query = buildSafeFtsQuery(manyTokens);
    expect(query).not.toBeNull();
    expect(query!.split(" AND ")).toHaveLength(16);
    expect(query).toContain(`"tok15"*`);
    expect(query).not.toContain(`"tok16"*`);
  });
});

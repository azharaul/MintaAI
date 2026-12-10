import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "../csv";

describe("escapeCsvCell (RFC-4180 + OWASP CSV Injection Defense)", () => {
  it("returns plain values and empty string for nullish inputs", () => {
    expect(escapeCsvCell("hello")).toBe("hello");
    expect(escapeCsvCell(42)).toBe("42");
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
  });

  it("quotes values containing commas, double quotes, or newlines per RFC-4180", () => {
    expect(escapeCsvCell("a, b")).toBe('"a, b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("neutralizes spreadsheet formula-injection prefixes (=, +, -, @, tab, CR)", () => {
    expect(escapeCsvCell("=cmd|' /C calc'!A0")).toBe("'=cmd|' /C calc'!A0");
    expect(escapeCsvCell("+1+2")).toBe("'+1+2");
    expect(escapeCsvCell("-2+3")).toBe("'-2+3");
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell("\t=1+1")).toBe("'\t=1+1");
    expect(escapeCsvCell("\r=1+1")).toBe('"\'\r=1+1"');
  });

  it("combines formula neutralization with RFC-4180 quoting when commas/quotes are present", () => {
    expect(escapeCsvCell('=HYPERLINK("http://evil.local","click")')).toBe(
      '"\'=HYPERLINK(""http://evil.local"",""click"")"',
    );
  });
});

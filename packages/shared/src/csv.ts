/**
 * RFC-4180 CSV cell escaping with OWASP CSV/Spreadsheet formula-injection mitigation.
 * Prefixes leading formula trigger characters (=, +, -, @, tab, CR) with a single quote
 * before applying standard double-quote escaping.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (
    str.includes(",") ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r")
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

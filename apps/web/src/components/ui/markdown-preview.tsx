"use client";

import * as React from "react";

function renderInlineMarkdown(text: string): React.ReactNode {
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`inline-${keyIdx++}`}
          className="rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--surface-0)] px-1 py-0.5 font-mono text-[11px] text-[var(--accent-primary)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      parts.push(
        <strong
          key={`inline-${keyIdx++}`}
          className="font-semibold text-[var(--text-primary)]"
        >
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={`inline-${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else {
      parts.push(token);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length === 1 ? parts[0] : parts;
}

function splitTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = splitTableCells(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

export function SafeMarkdownPreview({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    // Fenced code blocks
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      const startIdx = i;
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      blocks.push(
        <div
          key={`code-${startIdx}`}
          className="my-2 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--surface-1)] bg-[var(--surface-0)]"
        >
          {lang ? (
            <div className="border-b border-[var(--surface-1)] bg-[var(--bg-mantle)] px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-[var(--text-subtext)]">
              {lang}
            </div>
          ) : null}
          <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
            {codeLines.join("\n")}
          </pre>
        </div>,
      );
      continue;
    }

    // Markdown tables
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1] ?? "")
    ) {
      const startIdx = i;
      const headers = splitTableCells(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (
        i < lines.length &&
        (lines[i] ?? "").trim().includes("|") &&
        (lines[i] ?? "").trim() !== ""
      ) {
        rows.push(splitTableCells(lines[i] ?? ""));
        i += 1;
      }
      blocks.push(
        <div
          key={`table-${startIdx}`}
          className="my-2.5 overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--surface-1)]"
        >
          <table className="w-full border-collapse text-left text-[length:var(--text-xs)]">
            <thead className="bg-[var(--bg-mantle)]">
              <tr>
                {headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className="border-b border-[var(--surface-1)] px-2.5 py-1.5 font-semibold text-[var(--text-primary)]"
                  >
                    {renderInlineMarkdown(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="border-b border-[var(--surface-1)]/60 last:border-b-0 odd:bg-[var(--bg-base)] even:bg-[var(--surface-0)]/35"
                >
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-2.5 py-1.5 align-top text-[var(--text-primary)]"
                    >
                      {renderInlineMarkdown(row[cIdx] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Headings
    if (line.startsWith("#### ")) {
      blocks.push(
        <h4
          key={i}
          className="mt-2.5 text-[length:var(--text-xs)] font-semibold text-[var(--text-primary)]"
        >
          {renderInlineMarkdown(line.slice(5))}
        </h4>,
      );
      i += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push(
        <h3
          key={i}
          className="mt-3 text-[length:var(--text-sm)] font-semibold text-[var(--text-primary)]"
        >
          {renderInlineMarkdown(line.slice(4))}
        </h3>,
      );
      i += 1;
      continue;
    }

    if (line.startsWith("## ")) {
      blocks.push(
        <h2
          key={i}
          className="mt-4 border-b border-[var(--surface-1)] pb-1 text-[length:var(--text-base)] font-semibold text-[var(--text-primary)]"
        >
          {renderInlineMarkdown(line.slice(3))}
        </h2>,
      );
      i += 1;
      continue;
    }

    if (line.startsWith("# ")) {
      blocks.push(
        <h1
          key={i}
          className="mb-2 text-[length:var(--text-lg)] font-semibold text-[var(--text-primary)]"
        >
          {renderInlineMarkdown(line.slice(2))}
        </h1>,
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr key={i} className="my-3 border-t border-[var(--surface-1)]" />,
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={i}
          className="my-1.5 border-l-2 border-[var(--accent-primary)]/70 bg-[var(--surface-0)]/40 py-1 pl-3 pr-2 text-[length:var(--text-xs)] italic leading-relaxed text-[var(--text-subtext)]"
        >
          {renderInlineMarkdown(trimmed.slice(2))}
        </blockquote>,
      );
      i += 1;
      continue;
    }

    // Checklist items
    const checkMatch = line.match(/^(\s*)[-*]\s+\[([ xX])\]\s+(.*)$/);
    if (checkMatch) {
      const indent = Math.min(3, Math.floor((checkMatch[1]?.length ?? 0) / 2));
      const checked = checkMatch[2]?.toLowerCase() === "x";
      const body = checkMatch[3] ?? "";
      blocks.push(
        <div
          key={i}
          style={{ marginLeft: `${12 + indent * 14}px` }}
          className="flex items-start gap-2 text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)]"
        >
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border text-[9px] font-bold ${
              checked
                ? "border-[var(--status-success)] bg-[var(--status-success)]/20 text-[var(--status-success)]"
                : "border-[var(--surface-1)] bg-[var(--surface-0)] text-transparent"
            }`}
          >
            ✓
          </span>
          <span className={checked ? "text-[var(--text-subtext)] line-through" : ""}>
            {renderInlineMarkdown(body)}
          </span>
        </div>,
      );
      i += 1;
      continue;
    }

    // Bullet lists
    const bulletMatch = line.match(/^(\s*)[-*]\s+(.*)$/);
    if (bulletMatch) {
      const indent = Math.min(3, Math.floor((bulletMatch[1]?.length ?? 0) / 2));
      const body = bulletMatch[2] ?? "";
      blocks.push(
        <div
          key={i}
          style={{ marginLeft: `${12 + indent * 14}px` }}
          className="flex items-start gap-2 text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)]"
        >
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
          <span>{renderInlineMarkdown(body)}</span>
        </div>,
      );
      i += 1;
      continue;
    }

    // Ordered lists
    const orderedMatch = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
    if (orderedMatch) {
      const indent = Math.min(
        3,
        Math.floor((orderedMatch[1]?.length ?? 0) / 2),
      );
      const num = orderedMatch[2] ?? "1";
      const body = orderedMatch[3] ?? "";
      blocks.push(
        <div
          key={i}
          style={{ marginLeft: `${12 + indent * 14}px` }}
          className="flex items-start gap-2 text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)]"
        >
          <span className="min-w-[1.25rem] shrink-0 font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
            {num}.
          </span>
          <span>{renderInlineMarkdown(body)}</span>
        </div>,
      );
      i += 1;
      continue;
    }

    // Blank line
    if (trimmed === "") {
      blocks.push(<div key={i} className="h-2" />);
      i += 1;
      continue;
    }

    // Normal paragraph
    blocks.push(
      <p
        key={i}
        className="text-[length:var(--text-xs)] leading-relaxed text-[var(--text-primary)]"
      >
        {renderInlineMarkdown(line)}
      </p>,
    );
    i += 1;
  }

  return <div className="space-y-0.5">{blocks}</div>;
}

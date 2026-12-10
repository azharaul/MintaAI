import { describe, expect, it } from 'vitest';
import { buildObsidianUri, parseMarkdownDocument } from '../phase3';

describe('phase3 markdown parser & obsidian URI', () => {
  it('parses YAML frontmatter, tags, wikilinks, and H1 title', () => {
    const md = [
      '---',
      'title: "Architecture Overview"',
      'tags:',
      '  - mintaai',
      '  - architecture',
      '---',
      '',
      '# Ignored H1 because frontmatter has title',
      '',
      'See [[DATA-MODEL]] and [[ADR-001|Modular Monolith]] plus #sqlite.',
    ].join('\n');

    const parsed = parseMarkdownDocument(md, 'arch.md');
    expect(parsed.title).toBe('Architecture Overview');
    expect(parsed.tags).toEqual(expect.arrayContaining(['mintaai', 'architecture', 'sqlite']));
    expect(parsed.wikilinks).toEqual(expect.arrayContaining(['DATA-MODEL', 'ADR-001']));
    expect(parsed.contentHash).toHaveLength(64);
  });

  it('builds properly encoded obsidian:// URIs', () => {
    const uri = buildObsidianUri('My Vault', 'MintaAI\\docs\\PRD.md');
    expect(uri).toBe('obsidian://open?vault=My%20Vault&file=MintaAI%2Fdocs%2FPRD.md');
  });
});

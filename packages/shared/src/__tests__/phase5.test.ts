import { describe, expect, it } from 'vitest';
import {
  createSkillInputSchema,
  formatSkillMarkdown,
  mcpJsonRpcRequestSchema,
} from '../phase5';

describe('Phase 5 shared schemas (Agents, Skills, Evidence, MCP)', () => {
  it('validates kebab-case skill slugs and formats SKILL.md frontmatter', () => {
    const parsed = createSkillInputSchema.parse({
      slug: 'nextjs-api-check',
      name: 'Next.js API Check',
      description: 'Verify Next.js route handlers and Zod schemas.',
      instructionsMd: 'Always run lint, typecheck, and build.',
      tags: ['nextjs', 'verification'],
    });

    const md = formatSkillMarkdown(parsed);
    expect(md).toContain('name: nextjs-api-check');
    expect(md).toContain('# Next.js API Check');
    expect(md).toContain('Always run lint, typecheck, and build.');

    expect(
      createSkillInputSchema.safeParse({
        slug: 'Invalid Slug!',
        name: 'Bad',
        description: 'Bad',
        instructionsMd: 'Bad',
      }).success,
    ).toBe(false);
  });

  it('validates MCP JSON-RPC 2.0 request envelopes', () => {
    const ok = mcpJsonRpcRequestSchema.safeParse({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
    });
    expect(ok.success).toBe(true);
  });
});

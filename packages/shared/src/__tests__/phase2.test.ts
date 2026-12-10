import { describe, expect, it } from 'vitest';
import {
  createAiProviderInputSchema,
  createSpecDocInputSchema,
  generatePlanDraftInputSchema,
  redactSecret,
} from '../phase2';

describe('phase2 shared schemas and redaction', () => {
  it('redacts secrets without exposing full tokens', () => {
    expect(redactSecret(null)).toBeNull();
    expect(redactSecret('')).toBeNull();
    expect(redactSecret('short')).toBe('••••••••');
    expect(redactSecret('sk-proj-1234567890abcdef')).toBe('sk-p••••cdef');
  });

  it('validates AI provider creation input and rejects non-http URLs', () => {
    const valid = createAiProviderInputSchema.parse({
      name: 'Local Ollama',
      kind: 'ollama',
      baseUrl: 'http://127.0.0.1:11434/v1',
      defaultModel: 'qwen2.5-coder:7b',
    });
    expect(valid.kind).toBe('ollama');

    expect(() =>
      createAiProviderInputSchema.parse({
        name: 'Bad URL',
        baseUrl: 'file:///etc/passwd',
        defaultModel: 'gpt-4o',
      }),
    ).toThrow();
  });

  it('validates specification and planner draft inputs', () => {
    const spec = createSpecDocInputSchema.parse({
      docType: 'prd',
      title: 'Core PRD',
      contentMd: '# PRD\n\nDetails here.',
    });
    expect(spec.docType).toBe('prd');

    const plan = generatePlanDraftInputSchema.parse({
      projectId: 'prj_123',
      artifactType: 'architecture',
      ideaPrompt: 'Build a local-first personal AI development workspace with SQLite.',
    });
    expect(plan.artifactType).toBe('architecture');
  });
});

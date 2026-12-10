import { describe, expect, it } from 'vitest';
import {
  createCheckpointInputSchema,
  createWorkflowRunInputSchema,
} from '../phase6';

describe('Phase 6 shared schemas (Workflow Runs & Checkpoints)', () => {
  it('validates workflow run and checkpoint payloads with safe defaults', () => {
    const run = createWorkflowRunInputSchema.parse({
      title: 'Release v0.6.0',
      phase: 'phase-6',
      currentStep: 'Run E2E verification',
    });
    expect(run.status).toBe('active');

    const cp = createCheckpointInputSchema.parse({
      phase: 'phase-6',
      summary: 'All checks passed',
    });
    expect(cp.verificationStatus).toBe('verified');
  });
});

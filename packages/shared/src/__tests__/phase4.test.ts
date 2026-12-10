import { describe, expect, it } from 'vitest';
import {
  scoreTaskForRecommendation,
  wouldCreateDependencyCycle,
} from '../phase4';

describe('Phase 4 shared DAG & task recommendation helpers', () => {
  it('detects direct self-loops and transitive cycles while allowing valid DAG edges', () => {
    const edges = [
      { taskId: 'B', dependsOnTaskId: 'A' },
      { taskId: 'C', dependsOnTaskId: 'B' },
    ];

    expect(wouldCreateDependencyCycle(edges, 'A', 'A')).toBe(true);
    expect(wouldCreateDependencyCycle(edges, 'A', 'B')).toBe(true);
    expect(wouldCreateDependencyCycle(edges, 'A', 'C')).toBe(true);
    expect(wouldCreateDependencyCycle(edges, 'D', 'C')).toBe(false);
    expect(wouldCreateDependencyCycle(edges, 'C', 'A')).toBe(false);
  });

  it('scores ready critical tasks in active milestones deterministically higher', () => {
    const highActive = scoreTaskForRecommendation(
      { priority: 'critical', status: 'ready', claimedBy: null },
      { status: 'active', sortOrder: 1 },
    );
    const lowBacklog = scoreTaskForRecommendation(
      { priority: 'low', status: 'backlog', claimedBy: 'agent-1' },
      { status: 'planned', sortOrder: 5 },
    );

    expect(highActive.score).toBeGreaterThan(lowBacklog.score);
    expect(highActive.reasons.length).toBeGreaterThanOrEqual(3);
  });
});

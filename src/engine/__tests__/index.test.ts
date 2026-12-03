import { expect, it } from '@jest/globals';
import * as engine from '../index';

it('exports the full CONTRACTS.md API', () => {
  const names = [
    'toLocalDate', 'daysBetween', 'initialStreak', 'completeDay', 'viewStreak', 'scoreRecall',
    'initialGateProgress', 'applyAcquired', 'applyRetained', 'applyFluent', 'isLevelMastered', 'missedItems',
    'ladderScheduler', 'freshness', 'isDue', 'initialDifficulty', 'updateDifficulty', 'drillFocus',
    'nextLevel', 'planSession', 'acornsFor', 'rankFor',
  ];
  for (const n of names) expect((engine as Record<string, unknown>)[n]).toBeDefined();
});

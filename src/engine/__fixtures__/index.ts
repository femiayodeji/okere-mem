import type { AttemptResult, LevelDef } from '../types';

export function level(over: Partial<LevelDef> = {}): LevelDef {
  return {
    id: 'link-L2',
    technique: 'link',
    title: 'L2',
    chainLength: 5,
    recall: 'ordered',
    scaffolding: 'examples',
    distractors: false,
    speedTargetSecPerItem: null,
    gates: ['acquired', 'retained', 'fluent'],
    minViewMs: 2000,
    ...over,
  };
}

export const foundation = (id = 'found-F1') =>
  level({ id, technique: 'foundations', gates: ['acquired', 'retained'] });

/** Builds an AttemptResult with `correct` of `n` items right. */
export function result(correct: number, n = 5, avgSecPerItem = 1, errors: Partial<AttemptResult['errorCounts']> = {}): AttemptResult {
  const items = Array.from({ length: n }, (_, i) => ({
    index: i,
    expected: `w${i}`,
    given: i < correct ? `w${i}` : null,
    correct: i < correct,
    error: i < correct ? null : ('omission' as const),
  }));
  return {
    accuracy: n ? correct / n : 0,
    items,
    errorCounts: { order: 0, confusion: 0, omission: 0, ...errors },
    durationMs: avgSecPerItem * 1000 * n,
    avgSecPerItem,
  };
}

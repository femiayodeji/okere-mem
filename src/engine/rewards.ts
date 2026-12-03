import type { AttemptResult } from './types';

/** Acorns come from successful retrieval only: per correct item, doubled in Review, +3 for a perfect run. */
export function acornsFor(result: AttemptResult, isReview: boolean): number {
  const correct = result.items.filter((i) => i.correct).length;
  if (correct === 0) return 0;
  const perfect = correct === result.items.length ? 3 : 0;
  return correct * (isReview ? 2 : 1) + perfect;
}

export const RANKS = [
  { id: 'beginner', title: 'Beginner', min: 0 },
  { id: 'apprentice', title: 'Apprentice', min: 3 },
  { id: 'stasher', title: 'Stasher', min: 9 },
  { id: 'expert', title: 'Expert', min: 18 },
  { id: 'master', title: 'Master', min: 30 },
  { id: 'grandmaster', title: 'Grandmaster', min: 45 },
] as const;

/** Rank for a number of passed gates. `next` is the gate count for the next rank, or null at the top. */
export function rankFor(passedGateCount: number): { id: string; title: string; next: number | null } {
  let i = 0;
  for (let j = 0; j < RANKS.length; j++) if (passedGateCount >= RANKS[j].min) i = j;
  const r = RANKS[i];
  return { id: r.id, title: r.title, next: i + 1 < RANKS.length ? RANKS[i + 1].min : null };
}

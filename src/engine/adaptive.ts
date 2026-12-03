import { meetsTarget } from './scoring';
import type { AttemptResult, DifficultyState, ErrorType, LevelDef } from './types';

/** Consecutive successes/misses needed before a difficulty step. */
export const STEP_AFTER = 2;
/** Multiplier applied to older error counts before adding a new attempt's errors. */
export const ERROR_DECAY = 0.7;
/** Minimum decayed error weight before drillFocus reports a focus. */
export const FOCUS_THRESHOLD = 0.5;

export const BOUNDS = {
  itemCount: [3, 30] as const,
  secPerItem: [1.5, 20] as const,
  distractorSimilarity: [0, 1] as const,
  recallDelaySec: [10, 120] as const,
};

const ERROR_TYPES: ErrorType[] = ['order', 'confusion', 'omission'];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const round = (v: number, dp = 3) => Math.round(v * 10 ** dp) / 10 ** dp;

export function initialDifficulty(key: string, level: LevelDef): DifficultyState {
  const count = Array.isArray(level.chainLength) ? level.chainLength[0] : level.chainLength;
  const sec = level.speedTargetSecPerItem ?? (level.minViewMs / 1000) * 2;
  return {
    key,
    itemCount: clamp(count, BOUNDS.itemCount),
    secPerItem: round(clamp(sec, BOUNDS.secPerItem)),
    distractorSimilarity: level.distractors ? 0.5 : 0,
    recallDelaySec: 15,
    successStreak: 0,
    missStreak: 0,
    recentErrors: { order: 0, confusion: 0, omission: 0 },
  };
}

function step(d: DifficultyState, dir: 1 | -1): DifficultyState {
  const secFactor = dir === 1 ? 0.9 : 1 / 0.9;
  return {
    ...d,
    itemCount: clamp(d.itemCount + dir, BOUNDS.itemCount),
    secPerItem: round(clamp(d.secPerItem * secFactor, BOUNDS.secPerItem)),
    distractorSimilarity: round(clamp(d.distractorSimilarity + 0.1 * dir, BOUNDS.distractorSimilarity)),
    recallDelaySec: clamp(d.recallDelaySec + 5 * dir, BOUNDS.recallDelaySec),
  };
}

/**
 * Practice drills only. Steps up after STEP_AFTER consecutive results at the
 * success target, down after STEP_AFTER consecutive misses, and keeps a decayed
 * tally of recent error types.
 */
export function updateDifficulty(
  d: DifficultyState,
  result: AttemptResult,
  successTarget: number,
): DifficultyState {
  const recentErrors = { ...d.recentErrors };
  for (const t of ERROR_TYPES) {
    recentErrors[t] = round((recentErrors[t] ?? 0) * ERROR_DECAY + (result.errorCounts[t] ?? 0));
  }
  let next: DifficultyState = { ...d, recentErrors };
  if (meetsTarget(result.accuracy, successTarget)) {
    next.successStreak = d.successStreak + 1;
    next.missStreak = 0;
    if (next.successStreak >= STEP_AFTER) next = { ...step(next, 1), successStreak: 0 };
  } else {
    next.missStreak = d.missStreak + 1;
    next.successStreak = 0;
    if (next.missStreak >= STEP_AFTER) next = { ...step(next, -1), missStreak: 0 };
  }
  return next;
}

/** Dominant recent error type, or null when recent errors are negligible. */
export function drillFocus(d: DifficultyState): ErrorType | null {
  let best: ErrorType | null = null;
  let bestVal = FOCUS_THRESHOLD - 1e-9;
  for (const t of ERROR_TYPES) {
    const v = d.recentErrors[t] ?? 0;
    if (v > bestVal) {
      best = t;
      bestVal = v;
    }
  }
  return best;
}

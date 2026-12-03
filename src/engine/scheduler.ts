import { DAY_MS, daysBetween, startOfLocalDayPlus, toLocalDate } from './dates';
import { meetsTarget } from './scoring';
import type { Freshness, Scheduler, Stash } from './types';

export const LADDER = [1, 2, 4, 8, 16, 32] as const;
/** Quality this far below the target sends a stash back to the first rung. */
export const LAPSE_MARGIN = 0.2;

function rungIndex(intervalDays: number): number {
  // Highest rung not above the current interval (tolerates unknown values).
  let idx = 0;
  for (let i = 0; i < LADDER.length; i++) if (LADDER[i] <= intervalDays) idx = i;
  return idx;
}

/**
 * Simple interval ladder. The first review is exactly 24h after learning (it
 * doubles as the Retained gate). Later reviews fall due at local midnight of the
 * target calendar day, so playing earlier in the day than last time still counts.
 * Replaceable with an FSRS-style implementation of the same interface.
 */
export const ladderScheduler: Scheduler = {
  initial(learnedAt) {
    return { dueAt: new Date(learnedAt.getTime() + DAY_MS), intervalDays: LADDER[0] };
  },
  next(stash, quality, successTarget, reviewedAt) {
    const idx = rungIndex(stash.intervalDays);
    let nextIdx: number;
    if (meetsTarget(quality, successTarget)) nextIdx = Math.min(idx + 1, LADDER.length - 1);
    else if (quality < successTarget - LAPSE_MARGIN - 1e-9) nextIdx = 0;
    else nextIdx = idx;
    const intervalDays = LADDER[nextIdx];
    return { dueAt: startOfLocalDayPlus(reviewedAt, intervalDays), intervalDays };
  },
};

export function isDue(stash: Stash, now: Date): boolean {
  return now.getTime() >= Date.parse(stash.dueAt);
}

/** fresh: not due; due: due today or overdue by <= 2 days; dusty: overdue by > 2 days. */
export function freshness(stash: Stash, now: Date): Freshness {
  if (!isDue(stash, now)) return 'fresh';
  const overdue = daysBetween(toLocalDate(new Date(stash.dueAt)), toLocalDate(now));
  return overdue > 2 ? 'dusty' : 'due';
}

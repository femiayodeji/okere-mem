import { daysBetween } from './dates';
import type { LocalDate, StreakState, StreakView } from './types';

/** Consecutive missed days the streak survives. A further missed day resets it. */
export const GRACE_DAYS = 2;

export function initialStreak(): StreakState {
  return { count: 0, lastCompletedDate: null, best: 0 };
}

/**
 * Records a completed day. Idempotent for the same date. A date earlier than the
 * last completed date (e.g. after travelling west across timezones) is a no-op:
 * the streak never decrements.
 */
export function completeDay(s: StreakState, today: LocalDate): StreakState {
  let count: number;
  if (s.lastCompletedDate === null) {
    count = 1;
  } else {
    const gap = daysBetween(s.lastCompletedDate, today);
    if (gap <= 0) return s;
    const missed = gap - 1;
    count = missed <= GRACE_DAYS ? s.count + 1 : 1;
  }
  return { count, lastCompletedDate: today, best: Math.max(s.best, count) };
}

/** What the UI should show today. `count` is 0 once the streak is already broken. */
export function viewStreak(s: StreakState, today: LocalDate): StreakView {
  if (s.lastCompletedDate === null) {
    return { count: 0, completedToday: false, graceDaysUsed: 0, lastGraceDay: false };
  }
  const gap = daysBetween(s.lastCompletedDate, today);
  if (gap <= 0) {
    // Completed today (or on a "later" date after a timezone change).
    return { count: s.count, completedToday: true, graceDaysUsed: 0, lastGraceDay: false };
  }
  const missed = gap - 1; // days strictly between last completion and today
  if (missed > GRACE_DAYS) {
    return { count: 0, completedToday: false, graceDaysUsed: 0, lastGraceDay: false };
  }
  return {
    count: s.count,
    completedToday: false,
    graceDaysUsed: missed,
    // All grace used: if today is missed too, the streak resets.
    lastGraceDay: missed === GRACE_DAYS,
  };
}

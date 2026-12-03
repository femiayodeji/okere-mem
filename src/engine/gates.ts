import { DAY_MS, toLocalDate } from './dates';
import { meetsTarget } from './scoring';
import type { AttemptResult, GateProgress, LevelDef, TrackId } from './types';

export { missedItems } from './scoring';

export function initialGateProgress(levelId: string, track: TrackId): GateProgress {
  return {
    levelId,
    track,
    acquired: 'pending',
    retained: 'locked',
    fluent: 'locked',
    acquiredAt: null,
    acquiredDate: null,
    lastFailedGate: null,
  };
}

export function hasFluentGate(level: LevelDef): boolean {
  return level.gates.includes('fluent');
}

/** Speed target in seconds per item; defaults to twice the minimum viewing time. */
export function speedTargetFor(level: LevelDef): number {
  return level.speedTargetSecPerItem ?? (level.minViewMs / 1000) * 2;
}

/** Acquired gate: fixed-difficulty test at the end of the learning session. */
export function applyAcquired(
  gp: GateProgress,
  result: AttemptResult,
  successTarget: number,
  now: Date,
): GateProgress {
  if (gp.acquired !== 'pending') return gp;
  if (!meetsTarget(result.accuracy, successTarget)) return { ...gp, lastFailedGate: 'acquired' };
  return {
    ...gp,
    acquired: 'passed',
    retained: 'pending',
    acquiredAt: now.toISOString(),
    acquiredDate: toLocalDate(now),
    lastFailedGate: null,
  };
}

/** True once at least 24h have passed since the Acquired gate. */
export function retainedWindowOpen(gp: GateProgress, now: Date): boolean {
  if (!gp.acquiredAt) return false;
  return now.getTime() - Date.parse(gp.acquiredAt) >= DAY_MS;
}

/**
 * Retained gate: recall with no re-study, at least 24h after Acquired. Attempts
 * before the 24h mark are ignored (returned unchanged). On pass the Fluent gate
 * becomes 'pending', unless `level` is given and has no Fluent gate (Foundations).
 */
export function applyRetained(
  gp: GateProgress,
  result: AttemptResult,
  successTarget: number,
  now: Date,
  level?: LevelDef,
): GateProgress {
  if (gp.acquired !== 'passed' || gp.retained !== 'pending') return gp;
  if (!retainedWindowOpen(gp, now)) return gp;
  if (!meetsTarget(result.accuracy, successTarget)) return { ...gp, lastFailedGate: 'retained' };
  const fluent = level && !hasFluentGate(level) ? gp.fluent : 'pending';
  return { ...gp, retained: 'passed', fluent, lastFailedGate: null };
}

/** True when today is a different local date than the Acquired date. */
export function fluentDayOk(gp: GateProgress, now: Date): boolean {
  return gp.acquiredDate !== null && toLocalDate(now) !== gp.acquiredDate;
}

/**
 * Fluent gate: a later Practice session on a different local day, at the success
 * target AND within the speed target. Attempts on the Acquired date are ignored.
 */
export function applyFluent(
  gp: GateProgress,
  result: AttemptResult,
  level: LevelDef,
  successTarget: number,
  now: Date,
): GateProgress {
  if (!hasFluentGate(level)) return gp;
  if (gp.retained !== 'passed' || gp.fluent !== 'pending') return gp;
  if (!fluentDayOk(gp, now)) return gp;
  const fast = result.avgSecPerItem <= speedTargetFor(level) + 1e-9;
  if (!meetsTarget(result.accuracy, successTarget) || !fast) return { ...gp, lastFailedGate: 'fluent' };
  return { ...gp, fluent: 'passed', lastFailedGate: null };
}

export function isLevelMastered(gp: GateProgress, level: LevelDef): boolean {
  return level.gates.every((g) => gp[g] === 'passed');
}

export function passedGateCount(progress: GateProgress[]): number {
  let n = 0;
  for (const gp of progress) {
    if (gp.acquired === 'passed') n++;
    if (gp.retained === 'passed') n++;
    if (gp.fluent === 'passed') n++;
  }
  return n;
}

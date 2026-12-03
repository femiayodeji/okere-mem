import { fluentDayOk, hasFluentGate, initialGateProgress, isLevelMastered } from './gates';
import { isDue } from './scheduler';
import type { GateProgress, LevelDef, PracticeTask, SessionPlan, Stash, TrackId } from './types';

function findProgress(progress: GateProgress[], levelId: string, track: TrackId): GateProgress {
  return (
    progress.find((p) => p.levelId === levelId && p.track === track) ??
    initialGateProgress(levelId, track)
  );
}

/** First level (in order) not yet mastered whose predecessor is mastered; null when all are. */
export function nextLevel(progress: GateProgress[], levels: LevelDef[], track: TrackId): LevelDef | null {
  for (const level of levels) {
    if (!isLevelMastered(findProgress(progress, level.id, track), level)) return level;
  }
  return null;
}

export function planSession(input: {
  stashes: Stash[];
  progress: GateProgress[];
  levels: LevelDef[];
  track: TrackId;
  now: Date;
}): SessionPlan {
  const { stashes, progress, levels, track, now } = input;
  const review = stashes
    .filter((s) => isDue(s, now))
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt) || a.id.localeCompare(b.id));

  const level = nextLevel(progress, levels, track);
  if (!level) {
    const last = levels[levels.length - 1];
    return { review, practice: { kind: 'practice', levelId: last ? last.id : '', track } };
  }
  const gp = findProgress(progress, level.id, track);
  let kind: PracticeTask['kind'];
  if (gp.acquired !== 'passed') {
    kind = gp.lastFailedGate === 'acquired' ? 'remediate' : 'learn';
  } else if (hasFluentGate(level) && gp.retained === 'passed' && gp.fluent === 'pending' && fluentDayOk(gp, now)) {
    kind = 'fluent';
  } else if (gp.lastFailedGate === 'retained') {
    kind = 'remediate';
  } else {
    kind = 'practice';
  }
  return { review, practice: { kind, levelId: level.id, track } };
}

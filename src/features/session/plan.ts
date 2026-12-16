// Builds today's session (Review then Practice) and applies drill outcomes to the store.
import {
  acornsFor,
  applyAcquired,
  applyFluent,
  applyRetained,
  drillFocus,
  initialDifficulty,
  isLevelMastered,
  ladderScheduler,
  planSession,
  retainedWindowOpen,
  toLocalDate,
  updateDifficulty,
  type AttemptResult,
  type GateId,
  type GateProgress,
  type Item,
  type LevelDef,
  type OkereState,
  type PracticeTask,
  type Stash,
  type TrackId,
} from '@/engine';
import { COPY, LEVELS, getLevel } from '@/content';
import type { AttemptKind } from '@/db';
import { clock, pick, uid } from '../runtime';
import { gateFor, useApp } from '../store';
import type { DrillMode } from '../drill/model';

export type LessonKey = 'F1' | 'F2' | 'F3' | 'link-intro';

export type Step =
  | { kind: 'review'; stash: Stash; level: LevelDef }
  | { kind: 'lesson'; level: LevelDef; key: LessonKey | null }
  | { kind: 'drill'; level: LevelDef; track: TrackId; mode: DrillMode; task: PracticeTask; items?: Item[] };

/** Foundations are track-agnostic: their gates live under 'practical'. */
export function gateTrack(level: LevelDef, track: TrackId): TrackId {
  return level.technique === 'foundations' ? 'practical' : track;
}

function progressForTrack(progress: GateProgress[], track: TrackId): GateProgress[] {
  if (track === 'practical') return progress;
  const found = progress.filter((p) => p.track === 'practical' && getLevelSafe(p.levelId)?.technique === 'foundations');
  return [...progress.filter((p) => p.track === track), ...found.map((p) => ({ ...p, track }))];
}

function getLevelSafe(id: string): LevelDef | undefined {
  return LEVELS.find((l) => l.id === id);
}

export function lessonKeyFor(level: LevelDef): LessonKey | null {
  if (level.technique === 'foundations') {
    const m = level.id.match(/F[123]/);
    return m ? (m[0] as LessonKey) : null;
  }
  return level.id === LEVELS.find((l) => l.technique === 'link')?.id ? 'link-intro' : null;
}

/** Picks the track with gate work to do (practical first), else practical practice. */
export function choosePractice(now: Date): PracticeTask {
  const { stashes, progress } = useApp.getState();
  let fallback: PracticeTask | null = null;
  for (const track of ['practical', 'sport'] as TrackId[]) {
    const plan = planSession({ stashes, progress: progressForTrack(progress, track), levels: LEVELS, track, now });
    if (plan.practice.kind !== 'practice') return plan.practice;
    fallback ??= plan.practice;
  }
  return fallback!;
}

/**
 * extra: practice only (after the day is done). reviewOnly: just the due reviews, started
 * from the Stash screen; it does not complete the day (Practice is still needed for that).
 */
export function buildSession(extra = false, reviewOnly = false): Step[] {
  const now = clock.now();
  const { stashes, progress, meta } = useApp.getState();
  const plan = planSession({ stashes, progress, levels: LEVELS, track: 'practical', now });
  const steps: Step[] = extra
    ? []
    : plan.review.flatMap((stash) => {
        const level = getLevelSafe(stash.levelId);
        return level ? [{ kind: 'review' as const, stash, level }] : [];
      });
  if (reviewOnly) return steps;

  const task = choosePractice(now);
  const level = getLevel(task.levelId);
  const gp = gateFor(progress, level.id, gateTrack(level, task.track));
  const stashFor = () =>
    stashes.find((s) => s.levelId === level.id && s.track === gateTrack(level, task.track));

  if (task.kind === 'learn' && !meta[`intro:${level.id}`]) {
    steps.push({ kind: 'lesson', level, key: lessonKeyFor(level) });
  }
  let mode: DrillMode;
  let items: Item[] | undefined;
  if (task.kind === 'learn') mode = 'gate-acquired';
  else if (task.kind === 'fluent') {
    mode = 'gate-fluent';
    items = stashFor()?.items;
  } else if (task.kind === 'remediate') {
    if (gp.acquired !== 'passed') mode = 'gate-acquired';
    else {
      mode = 'remediate';
      items = stashFor()?.items;
    }
  } else mode = 'practice';
  // F3 material is chunks; re-encode it via a new chunk drill rather than as words.
  if (level.id.includes('F3') && mode !== 'gate-acquired') items = undefined;
  steps.push({ kind: 'drill', level, track: task.track, mode, task, items });
  return steps;
}

export type Outcome = {
  result: AttemptResult;
  acorns: number;
  before: GateProgress;
  after: GateProgress;
  newlyPassed: GateId[];
  mastered: boolean;
  reaction: OkereState;
  line: string;
  passedMark: boolean;
  nextReview: string | null;
};

/** Applies a finished drill to gates, stash schedule, difficulty, acorns and the attempt log. */
export function applyOutcome(
  input: { level: LevelDef; track: TrackId; mode: DrillMode; stash?: Stash; items: Item[] },
  result: AttemptResult,
): Outcome {
  const { level, mode, stash, items } = input;
  const track = gateTrack(level, input.track);
  const app = useApp.getState();
  const now = clock.now();
  const target = app.settings.successTarget;
  const before = gateFor(app.progress, level.id, track);
  let after = before;
  let kind: AttemptKind = 'practice';
  let nextReview: string | null = null;

  switch (mode) {
    case 'gate-acquired': {
      kind = 'gate-acquired';
      after = applyAcquired(before, result, target, now);
      if (after.acquired === 'passed' && before.acquired !== 'passed') {
        const sched = ladderScheduler.initial(now);
        const s: Stash = {
          id: `${level.id}:${track}:${uid()}`,
          levelId: level.id,
          track,
          items,
          createdAt: now.toISOString(),
          dueAt: sched.dueAt.toISOString(),
          intervalDays: sched.intervalDays,
          lastQuality: result.accuracy,
          reviews: 0,
        };
        app.upsertStash(s);
        nextReview = s.dueAt;
      }
      break;
    }
    case 'review': {
      if (!stash) break;
      const gateReview = before.retained === 'pending' && retainedWindowOpen(before, now);
      kind = gateReview ? 'gate-retained' : 'review';
      if (gateReview) after = applyRetained(before, result, target, now, level);
      const sched = ladderScheduler.next(stash, result.accuracy, target, now);
      app.upsertStash({
        ...stash,
        dueAt: sched.dueAt.toISOString(),
        intervalDays: sched.intervalDays,
        lastQuality: result.accuracy,
        reviews: stash.reviews + 1,
      });
      nextReview = sched.dueAt.toISOString();
      break;
    }
    case 'gate-fluent':
      kind = 'gate-fluent';
      after = applyFluent(before, result, level, target, now);
      break;
    case 'practice': {
      const key = `${level.technique}:${input.track}`;
      const d = app.difficulty[key] ?? initialDifficulty(key, level);
      app.setDifficulty(updateDifficulty(d, result, target));
      break;
    }
    default:
      break;
  }

  if (after !== before) app.setGate(after);
  const acorns = acornsFor(result, mode === 'review');
  app.addAcorns(acorns);
  app.recordAttempt(level.id, track, kind, result);

  const newlyPassed = (['acquired', 'retained', 'fluent'] as GateId[]).filter(
    (g) => before[g] !== 'passed' && after[g] === 'passed',
  );
  const mastered = isLevelMastered(after, level) && !isLevelMastered(before, level);
  const passedMark = result.accuracy + 1e-9 >= target;
  const reaction: OkereState = mastered ? 'levelup' : newlyPassed.length ? 'proud' : passedMark ? 'happy' : 'encourage';
  return {
    result,
    acorns,
    before,
    after,
    newlyPassed,
    mastered,
    reaction,
    line: pick(COPY.reactions[reaction]),
    passedMark,
    nextReview,
  };
}

/** Practice difficulty + error focus for the drill spec. */
export function difficultyFor(level: LevelDef, track: TrackId) {
  const key = `${level.technique}:${track}`;
  const d = useApp.getState().difficulty[key] ?? initialDifficulty(key, level);
  return { difficulty: d, focus: drillFocus(d) };
}

export function todayStats() {
  const { attempts, stashes, streak } = useApp.getState();
  const now = clock.now();
  const today = toLocalDate(now);
  const reviewsToday = attempts.filter((a) => a.localDate === today && (a.kind === 'review' || a.kind === 'gate-retained')).length;
  const practiceToday = attempts.some((a) => a.localDate === today && a.kind !== 'review' && a.kind !== 'gate-retained' && a.kind !== 'baseline');
  const due = planSession({ stashes, progress: [], levels: [], track: 'practical', now }).review.length;
  const done = streak.lastCompletedDate === today;
  const goal = done ? 1 : (reviewsToday + (practiceToday ? 1 : 0)) / (reviewsToday + due + 1);
  return { due, done, goal };
}

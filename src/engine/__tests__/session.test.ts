import { describe, expect, it } from '@jest/globals';
import { applyAcquired, applyRetained, initialGateProgress } from '../gates';
import { nextLevel, planSession } from '../session';
import type { GateProgress, LevelDef, Stash } from '../types';
import { foundation, level, result } from '../__fixtures__';

const levels: LevelDef[] = [foundation('found-F1'), level({ id: 'link-L1' }), level({ id: 'link-L2' })];
const mastered = (id: string, fluent = true): GateProgress => ({
  ...initialGateProgress(id, 'practical'), acquired: 'passed', retained: 'passed', fluent: fluent ? 'passed' : 'locked',
  acquiredAt: '2026-01-01T10:00:00.000Z', acquiredDate: '2026-01-01',
});
const now = new Date(2026, 0, 20, 9, 0);

function stash(id: string, dueAt: Date): Stash {
  return { id, levelId: 'link-L1', track: 'practical', items: [], createdAt: '2026-01-01T00:00:00.000Z', dueAt: dueAt.toISOString(), intervalDays: 1, lastQuality: null, reviews: 0 };
}

describe('nextLevel', () => {
  it('first level with no progress', () => {
    expect(nextLevel([], levels, 'practical')?.id).toBe('found-F1');
  });
  it('foundations mastered without fluent', () => {
    expect(nextLevel([mastered('found-F1', false)], levels, 'practical')?.id).toBe('link-L1');
  });
  it('is per track', () => {
    expect(nextLevel([mastered('found-F1', false)], levels, 'sport')?.id).toBe('found-F1');
  });
  it('null when everything is mastered', () => {
    expect(nextLevel([mastered('found-F1', false), mastered('link-L1'), mastered('link-L2')], levels, 'practical')).toBeNull();
  });
});

describe('planSession', () => {
  it('day one: no review, learn the first level', () => {
    expect(planSession({ stashes: [], progress: [], levels, track: 'practical', now })).toEqual({
      review: [], practice: { kind: 'learn', levelId: 'found-F1', track: 'practical' },
    });
  });
  it('includes only due stashes, oldest first', () => {
    const a = stash('a', new Date(2026, 0, 19));
    const b = stash('b', new Date(2026, 0, 15));
    const c = stash('c', new Date(2026, 0, 21));
    const plan = planSession({ stashes: [a, b, c], progress: [], levels, track: 'practical', now });
    expect(plan.review.map((s) => s.id)).toEqual(['b', 'a']);
  });
  it('remediate after a failed acquired gate', () => {
    const gp = applyAcquired(initialGateProgress('found-F1', 'practical'), result(1), 0.8, now);
    expect(planSession({ stashes: [], progress: [gp], levels, track: 'practical', now }).practice.kind).toBe('remediate');
  });
  it('practice while waiting for retained', () => {
    const gp = applyAcquired(initialGateProgress('link-L1', 'practical'), result(5), 0.8, now);
    const plan = planSession({ stashes: [], progress: [mastered('found-F1', false), gp], levels, track: 'practical', now });
    expect(plan.practice).toEqual({ kind: 'practice', levelId: 'link-L1', track: 'practical' });
  });
  it('remediate after a failed retained gate', () => {
    const t0 = new Date(2026, 0, 18, 9, 0);
    let gp = applyAcquired(initialGateProgress('link-L1', 'practical'), result(5), 0.8, t0);
    gp = applyRetained(gp, result(1), 0.8, now);
    expect(planSession({ stashes: [], progress: [mastered('found-F1', false), gp], levels, track: 'practical', now }).practice.kind).toBe('remediate');
  });
  it('fluent when pending and on a different day than acquired', () => {
    const t0 = new Date(2026, 0, 18, 9, 0);
    let gp = applyAcquired(initialGateProgress('link-L1', 'practical'), result(5), 0.8, t0);
    gp = applyRetained(gp, result(5), 0.8, new Date(2026, 0, 19, 10, 0));
    const progress = [mastered('found-F1', false), gp];
    expect(planSession({ stashes: [], progress, levels, track: 'practical', now }).practice).toEqual({ kind: 'fluent', levelId: 'link-L1', track: 'practical' });
  });
  it('not fluent on the acquired date', () => {
    const gp: GateProgress = { ...mastered('link-L1'), fluent: 'pending', acquiredDate: '2026-01-20' };
    expect(planSession({ stashes: [], progress: [mastered('found-F1', false), gp], levels, track: 'practical', now }).practice.kind).toBe('practice');
  });
  it('all mastered: practice on the last level', () => {
    const progress = [mastered('found-F1', false), mastered('link-L1'), mastered('link-L2')];
    expect(planSession({ stashes: [], progress, levels, track: 'practical', now }).practice).toEqual({ kind: 'practice', levelId: 'link-L2', track: 'practical' });
  });
});

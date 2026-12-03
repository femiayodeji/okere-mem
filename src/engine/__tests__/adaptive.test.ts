import { describe, expect, it } from '@jest/globals';
import { BOUNDS, drillFocus, initialDifficulty, updateDifficulty } from '../adaptive';
import { level, result } from '../__fixtures__';

const T = 0.8;
const base = () => initialDifficulty('link:practical', level({ chainLength: 8, minViewMs: 2000 }));

describe('initialDifficulty', () => {
  it('derives from the level', () => {
    expect(base()).toEqual({
      key: 'link:practical', itemCount: 8, secPerItem: 4, distractorSimilarity: 0, recallDelaySec: 15,
      successStreak: 0, missStreak: 0, recentErrors: { order: 0, confusion: 0, omission: 0 },
    });
  });
  it('uses the low end of a range, speed target and distractors', () => {
    const d = initialDifficulty('k', level({ chainLength: [15, 20], speedTargetSecPerItem: 3, distractors: true }));
    expect(d.itemCount).toBe(15);
    expect(d.secPerItem).toBe(3);
    expect(d.distractorSimilarity).toBe(0.5);
  });
});

describe('updateDifficulty', () => {
  it('one success does not step', () => {
    const d = updateDifficulty(base(), result(5), T);
    expect(d.itemCount).toBe(8);
    expect(d.successStreak).toBe(1);
  });
  it('steps up after 2 consecutive successes', () => {
    const d = updateDifficulty(updateDifficulty(base(), result(5), T), result(4), T);
    expect(d).toMatchObject({ itemCount: 9, secPerItem: 3.6, distractorSimilarity: 0.1, recallDelaySec: 20, successStreak: 0, missStreak: 0 });
  });
  it('a miss breaks the success run', () => {
    let d = updateDifficulty(base(), result(5), T);
    d = updateDifficulty(d, result(1), T);
    d = updateDifficulty(d, result(5), T);
    expect(d.itemCount).toBe(8);
    expect(d.successStreak).toBe(1);
  });
  it('steps down after 2 consecutive misses', () => {
    const d = updateDifficulty(updateDifficulty(base(), result(1), T), result(2), T);
    expect(d).toMatchObject({ itemCount: 7, secPerItem: 4.444, distractorSimilarity: 0, recallDelaySec: 10, missStreak: 0 });
  });
  it('stays within bounds', () => {
    let d = base();
    for (let i = 0; i < 200; i++) d = updateDifficulty(d, result(5), T);
    expect(d.itemCount).toBe(BOUNDS.itemCount[1]);
    expect(d.secPerItem).toBe(BOUNDS.secPerItem[0]);
    expect(d.distractorSimilarity).toBe(1);
    expect(d.recallDelaySec).toBe(BOUNDS.recallDelaySec[1]);
    for (let i = 0; i < 200; i++) d = updateDifficulty(d, result(0), T);
    expect(d.itemCount).toBe(BOUNDS.itemCount[0]);
    expect(d.secPerItem).toBe(BOUNDS.secPerItem[1]);
    expect(d.distractorSimilarity).toBe(0);
    expect(d.recallDelaySec).toBe(BOUNDS.recallDelaySec[0]);
  });
  it('is deterministic and pure', () => {
    const d0 = base();
    const snapshot = JSON.stringify(d0);
    expect(updateDifficulty(d0, result(5), T)).toEqual(updateDifficulty(d0, result(5), T));
    expect(JSON.stringify(d0)).toBe(snapshot);
  });
});

describe('recentErrors and drillFocus', () => {
  it('null with no errors', () => {
    expect(drillFocus(base())).toBeNull();
  });
  it('accumulates with decay', () => {
    let d = updateDifficulty(base(), result(3, 5, 1, { order: 2 }), T);
    expect(d.recentErrors.order).toBe(2);
    d = updateDifficulty(d, result(4, 5, 1, { confusion: 1 }), T);
    expect(d.recentErrors).toEqual({ order: 1.4, confusion: 1, omission: 0 });
    expect(drillFocus(d)).toBe('order');
  });
  it('focus shifts as old errors decay', () => {
    let d = updateDifficulty(base(), result(3, 5, 1, { order: 2 }), T);
    for (let i = 0; i < 3; i++) d = updateDifficulty(d, result(3, 5, 1, { omission: 2 }), T);
    expect(drillFocus(d)).toBe('omission');
  });
  it('fades back to null', () => {
    let d = updateDifficulty(base(), result(4, 5, 1, { confusion: 1 }), T);
    for (let i = 0; i < 3; i++) d = updateDifficulty(d, result(5), T);
    expect(drillFocus(d)).toBeNull();
  });
});

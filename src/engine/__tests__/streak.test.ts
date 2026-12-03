import { describe, expect, it } from '@jest/globals';
import { completeDay, initialStreak, viewStreak } from '../streak';
import type { StreakState } from '../types';

const s = (count: number, last: string | null, best = count): StreakState => ({ count, lastCompletedDate: last, best });

describe('completeDay', () => {
  it('starts at 1 from a fresh state', () => {
    expect(completeDay(initialStreak(), '2026-01-01')).toEqual(s(1, '2026-01-01'));
  });
  it('increments on consecutive days', () => {
    let st = initialStreak();
    for (const d of ['2026-01-01', '2026-01-02', '2026-01-03']) st = completeDay(st, d);
    expect(st).toEqual(s(3, '2026-01-03'));
  });
  it('is idempotent for the same date', () => {
    const a = completeDay(s(4, '2026-01-01', 4), '2026-01-02');
    expect(completeDay(a, '2026-01-02')).toBe(a);
  });
  it('survives 1 missed day without counting it', () => {
    expect(completeDay(s(4, '2026-01-01'), '2026-01-03').count).toBe(5);
  });
  it('survives 2 missed days without counting them', () => {
    expect(completeDay(s(4, '2026-01-01'), '2026-01-04').count).toBe(5);
  });
  it('resets after 3 missed days (new streak of 1) but keeps best', () => {
    const r = completeDay(s(4, '2026-01-01', 9), '2026-01-05');
    expect(r).toEqual(s(1, '2026-01-05', 9));
  });
  it('updates best', () => {
    expect(completeDay(s(9, '2026-01-01', 9), '2026-01-02').best).toBe(10);
  });
  it('never decrements when the date goes backwards (timezone change)', () => {
    const st = s(5, '2026-06-02');
    expect(completeDay(st, '2026-06-01')).toBe(st);
  });
  it('crosses month, year and leap-day boundaries', () => {
    expect(completeDay(s(1, '2026-01-31'), '2026-02-01').count).toBe(2);
    expect(completeDay(s(1, '2026-12-31'), '2027-01-01').count).toBe(2);
    expect(completeDay(s(1, '2028-02-28'), '2028-02-29').count).toBe(2);
    expect(completeDay(s(1, '2028-02-29'), '2028-03-01').count).toBe(2);
    // grace across leap day: 02-27 -> 03-01 is 2 missed days in 2028
    expect(completeDay(s(1, '2028-02-27'), '2028-03-01').count).toBe(2);
    // in 2027 (no leap day) 02-26 -> 03-01 is also 2 missed days
    expect(completeDay(s(1, '2027-02-26'), '2027-03-01').count).toBe(2);
    // 2028: 02-26 -> 03-01 is 3 missed days -> reset
    expect(completeDay(s(1, '2028-02-26'), '2028-03-01').count).toBe(1);
  });
  it('is unaffected by DST transitions (consecutive dates)', () => {
    expect(completeDay(s(1, '2026-03-07'), '2026-03-08').count).toBe(2);
    expect(completeDay(s(2, '2026-03-08'), '2026-03-09').count).toBe(3);
    expect(completeDay(s(1, '2026-03-28'), '2026-03-29').count).toBe(2);
    expect(completeDay(s(2, '2026-03-29'), '2026-03-30').count).toBe(3);
    expect(completeDay(s(1, '2026-10-25'), '2026-10-26').count).toBe(2);
  });
});

describe('viewStreak', () => {
  it('empty state', () => {
    expect(viewStreak(initialStreak(), '2026-01-01')).toEqual({ count: 0, completedToday: false, graceDaysUsed: 0, lastGraceDay: false });
  });
  it('completed today', () => {
    expect(viewStreak(s(3, '2026-01-01'), '2026-01-01')).toEqual({ count: 3, completedToday: true, graceDaysUsed: 0, lastGraceDay: false });
  });
  it('day after completion: no grace used yet', () => {
    expect(viewStreak(s(3, '2026-01-01'), '2026-01-02')).toEqual({ count: 3, completedToday: false, graceDaysUsed: 0, lastGraceDay: false });
  });
  it('one missed day', () => {
    expect(viewStreak(s(3, '2026-01-01'), '2026-01-03')).toEqual({ count: 3, completedToday: false, graceDaysUsed: 1, lastGraceDay: false });
  });
  it('two missed days: last grace day', () => {
    expect(viewStreak(s(3, '2026-01-01'), '2026-01-04')).toEqual({ count: 3, completedToday: false, graceDaysUsed: 2, lastGraceDay: true });
  });
  it('three missed days: broken, count 0', () => {
    expect(viewStreak(s(3, '2026-01-01'), '2026-01-05')).toEqual({ count: 0, completedToday: false, graceDaysUsed: 0, lastGraceDay: false });
  });
  it('earlier date after timezone change reads as completed', () => {
    expect(viewStreak(s(3, '2026-01-02'), '2026-01-01').completedToday).toBe(true);
  });
  it('grace across year boundary', () => {
    expect(viewStreak(s(7, '2026-12-30'), '2027-01-02').graceDaysUsed).toBe(2);
  });
  it('view and completeDay agree: completing on the last grace day keeps the streak', () => {
    const st = s(3, '2026-01-01');
    expect(viewStreak(st, '2026-01-04').lastGraceDay).toBe(true);
    expect(completeDay(st, '2026-01-04').count).toBe(4);
  });
});

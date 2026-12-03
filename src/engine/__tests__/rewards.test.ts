import { describe, expect, it } from '@jest/globals';
import { acornsFor, rankFor } from '../rewards';
import { result } from '../__fixtures__';

describe('acornsFor', () => {
  it('nothing for zero correct', () => {
    expect(acornsFor(result(0), false)).toBe(0);
    expect(acornsFor(result(0), true)).toBe(0);
  });
  it('per correct item, doubled in review, bonus for perfect', () => {
    expect(acornsFor(result(3), false)).toBe(3);
    expect(acornsFor(result(3), true)).toBe(6);
    expect(acornsFor(result(5), false)).toBe(8);
    expect(acornsFor(result(5), true)).toBe(13);
  });
});

describe('rankFor', () => {
  it('maps gate counts to ranks', () => {
    expect(rankFor(0)).toEqual({ id: 'beginner', title: 'Beginner', next: 3 });
    expect(rankFor(2).id).toBe('beginner');
    expect(rankFor(3).id).toBe('apprentice');
    expect(rankFor(18).id).toBe('expert');
    expect(rankFor(45)).toEqual({ id: 'grandmaster', title: 'Grandmaster', next: null });
    expect(rankFor(999).id).toBe('grandmaster');
  });
  it('is monotonic', () => {
    let prevNext = 0;
    for (let n = 0; n <= 50; n++) {
      const r = rankFor(n);
      if (r.next !== null) expect(r.next).toBeGreaterThan(n);
      if (r.next !== null) expect(r.next).toBeGreaterThanOrEqual(prevNext);
      prevNext = r.next ?? prevNext;
    }
  });
});

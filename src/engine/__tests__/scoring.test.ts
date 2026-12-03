import { describe, expect, it } from '@jest/globals';
import { missedItems, scoreRecall } from '../scoring';

const expected = ['apple', 'boat', 'candle', 'drum', 'eagle'];

describe('scoreRecall', () => {
  it('all correct (case/space-insensitive)', () => {
    const r = scoreRecall(expected, ['Apple ', 'boat', 'CANDLE', 'drum', 'eagle'], 10000);
    expect(r.accuracy).toBe(1);
    expect(r.errorCounts).toEqual({ order: 0, confusion: 0, omission: 0 });
    expect(r.avgSecPerItem).toBe(2);
    expect(r.durationMs).toBe(10000);
  });
  it('classifies omissions (null, blank, missing)', () => {
    const r = scoreRecall(expected, ['apple', null, '  ', 'drum'], 5000);
    expect(r.errorCounts.omission).toBe(3);
    expect(r.items[1]).toEqual({ index: 1, expected: 'boat', given: null, correct: false, error: 'omission' });
    expect(r.items[2].given).toBeNull();
    expect(r.accuracy).toBeCloseTo(0.4);
  });
  it('classifies order errors (in list, wrong place)', () => {
    const r = scoreRecall(expected, ['boat', 'apple', 'candle', 'drum', 'eagle'], 1);
    expect(r.errorCounts.order).toBe(2);
    expect(r.items[0].error).toBe('order');
    expect(r.accuracy).toBeCloseTo(0.6);
  });
  it('classifies confusion (not in list)', () => {
    const r = scoreRecall(expected, ['apple', 'goat', 'candle', 'drum', 'eagle'], 1);
    expect(r.items[1].error).toBe('confusion');
    expect(r.items[1].given).toBe('goat');
  });
  it('confusables take priority over order', () => {
    const list = ['cat', 'hat', 'dog'];
    const r = scoreRecall(list, ['hat', 'hat', 'dog'], 1, { cat: ['hat', 'bat'] });
    expect(r.items[0].error).toBe('confusion');
    const r2 = scoreRecall(list, ['hat', 'hat', 'dog'], 1);
    expect(r2.items[0].error).toBe('order');
  });
  it('ignores extra given items and handles empty input', () => {
    expect(scoreRecall(['a'], ['a', 'b'], 1000).accuracy).toBe(1);
    const e = scoreRecall([], [], 1000);
    expect(e.accuracy).toBe(0);
    expect(e.avgSecPerItem).toBe(0);
  });
  it('missedItems returns only misses', () => {
    const r = scoreRecall(expected, ['apple', null, 'drum', 'drum', 'x'], 1);
    expect(missedItems(r).map((i) => i.index)).toEqual([1, 2, 4]);
  });
});

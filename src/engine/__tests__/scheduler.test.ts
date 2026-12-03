import { describe, expect, it } from '@jest/globals';
import { freshness, isDue, ladderScheduler, LADDER } from '../scheduler';
import type { Stash } from '../types';

const DAY = 86_400_000;
const T = 0.8;

function stash(dueAt: Date, intervalDays = 1): Stash {
  return { id: 's', levelId: 'L', track: 'practical', items: [], createdAt: new Date(0).toISOString(), dueAt: dueAt.toISOString(), intervalDays, lastQuality: null, reviews: 0 };
}

describe('ladderScheduler.initial', () => {
  it('is exactly 24h later with interval 1', () => {
    const t = new Date(2026, 2, 7, 22, 30);
    const r = ladderScheduler.initial(t);
    expect(r.intervalDays).toBe(1);
    expect(r.dueAt.getTime() - t.getTime()).toBe(DAY);
  });
});

describe('ladderScheduler.next', () => {
  const at = new Date(2026, 4, 10, 15, 45);
  it('climbs the ladder on success and caps at 32', () => {
    let iv = 1;
    const seen: number[] = [];
    for (let i = 0; i < 8; i++) {
      iv = ladderScheduler.next({ intervalDays: iv, reviews: i }, 0.9, T, at).intervalDays;
      seen.push(iv);
    }
    expect(seen).toEqual([2, 4, 8, 16, 32, 32, 32, 32]);
    expect([...LADDER]).toEqual([1, 2, 4, 8, 16, 32]);
  });
  it('exactly at target counts as success', () => {
    expect(ladderScheduler.next({ intervalDays: 4, reviews: 2 }, 0.8, T, at).intervalDays).toBe(8);
  });
  it('slightly below target stays', () => {
    expect(ladderScheduler.next({ intervalDays: 8, reviews: 3 }, 0.7, T, at).intervalDays).toBe(8);
    expect(ladderScheduler.next({ intervalDays: 8, reviews: 3 }, 0.6, T, at).intervalDays).toBe(8);
  });
  it('well below target resets to 1', () => {
    expect(ladderScheduler.next({ intervalDays: 16, reviews: 4 }, 0.59, T, at).intervalDays).toBe(1);
    expect(ladderScheduler.next({ intervalDays: 16, reviews: 4 }, 0, T, at).intervalDays).toBe(1);
  });
  it('respects a different success target', () => {
    expect(ladderScheduler.next({ intervalDays: 2, reviews: 1 }, 0.9, 1.0, at).intervalDays).toBe(2);
    expect(ladderScheduler.next({ intervalDays: 2, reviews: 1 }, 0.75, 0.7, at).intervalDays).toBe(4);
  });
  it('due at local midnight of the target calendar day', () => {
    const r = ladderScheduler.next({ intervalDays: 2, reviews: 1 }, 1, T, at);
    expect(r.dueAt).toEqual(new Date(2026, 4, 14));
  });
  it('tolerates off-ladder intervals', () => {
    expect(ladderScheduler.next({ intervalDays: 5, reviews: 1 }, 1, T, at).intervalDays).toBe(8);
    expect(ladderScheduler.next({ intervalDays: 100, reviews: 1 }, 1, T, at).intervalDays).toBe(32);
  });
});

describe('isDue / freshness', () => {
  const due = new Date(2026, 5, 10, 9, 0);
  it('fresh before due', () => {
    const s = stash(due);
    expect(isDue(s, new Date(due.getTime() - 1))).toBe(false);
    expect(freshness(s, new Date(due.getTime() - 1))).toBe('fresh');
  });
  it('due from dueAt up to 2 days overdue', () => {
    const s = stash(due);
    expect(isDue(s, due)).toBe(true);
    expect(freshness(s, due)).toBe('due');
    expect(freshness(s, new Date(2026, 5, 12, 23, 0))).toBe('due');
  });
  it('dusty when overdue by more than 2 days', () => {
    expect(freshness(stash(due), new Date(2026, 5, 13, 0, 30))).toBe('dusty');
  });
});

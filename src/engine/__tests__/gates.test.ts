import { describe, expect, it } from '@jest/globals';
import { applyAcquired, applyFluent, applyRetained, initialGateProgress, isLevelMastered, passedGateCount, speedTargetFor } from '../gates';
import { foundation, level, result } from '../__fixtures__';

const T = 0.8;
const t0 = new Date(2026, 0, 10, 20, 0, 0); // local 2026-01-10 20:00
const plusH = (h: number) => new Date(t0.getTime() + h * 3600_000);

describe('initialGateProgress', () => {
  it('acquired pending, others locked', () => {
    expect(initialGateProgress('link-L1', 'sport')).toMatchObject({
      levelId: 'link-L1', track: 'sport', acquired: 'pending', retained: 'locked', fluent: 'locked', acquiredAt: null, acquiredDate: null,
    });
  });
});

describe('applyAcquired', () => {
  it('pass sets acquired, opens retained, records time and local date', () => {
    const gp = applyAcquired(initialGateProgress('L', 'practical'), result(4), T, t0);
    expect(gp.acquired).toBe('passed');
    expect(gp.retained).toBe('pending');
    expect(gp.fluent).toBe('locked');
    expect(gp.acquiredAt).toBe(t0.toISOString());
    expect(gp.acquiredDate).toBe('2026-01-10');
  });
  it('exactly at target passes (float-safe)', () => {
    expect(applyAcquired(initialGateProgress('L', 'practical'), result(7, 10), 0.7, t0).acquired).toBe('passed');
  });
  it('fail leaves pending and records lastFailedGate', () => {
    const gp = applyAcquired(initialGateProgress('L', 'practical'), result(3), T, t0);
    expect(gp.acquired).toBe('pending');
    expect(gp.retained).toBe('locked');
    expect(gp.lastFailedGate).toBe('acquired');
  });
  it('honours a higher success target', () => {
    expect(applyAcquired(initialGateProgress('L', 'practical'), result(4), 0.9, t0).acquired).toBe('pending');
  });
  it('re-applying after pass is a no-op', () => {
    const gp = applyAcquired(initialGateProgress('L', 'practical'), result(5), T, t0);
    expect(applyAcquired(gp, result(0), T, plusH(1))).toBe(gp);
  });
});

describe('applyRetained', () => {
  const acquired = applyAcquired(initialGateProgress('L', 'practical'), result(5), T, t0);
  it('ignored before 24h', () => {
    expect(applyRetained(acquired, result(5), T, plusH(23.99))).toBe(acquired);
    expect(applyRetained(acquired, result(5), T, plusH(4))).toBe(acquired);
  });
  it('counts at exactly 24h', () => {
    expect(applyRetained(acquired, result(5), T, plusH(24)).retained).toBe('passed');
  });
  it('pass opens fluent', () => {
    expect(applyRetained(acquired, result(4), T, plusH(30)).fluent).toBe('pending');
  });
  it('fail stays pending and never resets acquired', () => {
    const gp = applyRetained(acquired, result(2), T, plusH(30));
    expect(gp.retained).toBe('pending');
    expect(gp.acquired).toBe('passed');
    expect(gp.lastFailedGate).toBe('retained');
  });
  it('does nothing before acquired', () => {
    const gp = initialGateProgress('L', 'practical');
    expect(applyRetained(gp, result(5), T, plusH(48))).toBe(gp);
  });
  it('Foundations level keeps fluent locked and is mastered after retained', () => {
    const f = foundation();
    const gp = applyRetained(acquired, result(5), T, plusH(25), f);
    expect(gp.fluent).toBe('locked');
    expect(isLevelMastered(gp, f)).toBe(true);
  });
});

describe('applyFluent', () => {
  const lvl = level({ speedTargetSecPerItem: 3 });
  const acquired = applyAcquired(initialGateProgress('L', 'practical'), result(5), T, t0);
  const retained = applyRetained(acquired, result(5), T, plusH(24));
  const nextDay = new Date(2026, 0, 12, 9, 0);

  it('passes on a different day with accuracy and speed', () => {
    const gp = applyFluent(retained, result(4, 5, 3), lvl, T, nextDay);
    expect(gp.fluent).toBe('passed');
    expect(isLevelMastered(gp, lvl)).toBe(true);
  });
  it('ignored on the acquired local date', () => {
    const sameDay = { ...acquired, retained: 'passed' as const, fluent: 'pending' as const };
    expect(applyFluent(sameDay, result(5, 5, 1), lvl, T, new Date(2026, 0, 10, 23, 59))).toBe(sameDay);
  });
  it('passes just after local midnight (different date, even <24h)', () => {
    const early = { ...acquired, retained: 'passed' as const, fluent: 'pending' as const };
    expect(applyFluent(early, result(5, 5, 1), lvl, T, new Date(2026, 0, 11, 0, 1)).fluent).toBe('passed');
  });
  it('fails when too slow', () => {
    const gp = applyFluent(retained, result(5, 5, 3.5), lvl, T, nextDay);
    expect(gp.fluent).toBe('pending');
    expect(gp.lastFailedGate).toBe('fluent');
    expect(gp.retained).toBe('passed');
  });
  it('fails when inaccurate', () => {
    expect(applyFluent(retained, result(3, 5, 1), lvl, T, nextDay).fluent).toBe('pending');
  });
  it('default speed target is minViewMs/1000*2', () => {
    const def = level({ minViewMs: 2500 });
    expect(speedTargetFor(def)).toBe(5);
    expect(applyFluent(retained, result(5, 5, 5), def, T, nextDay).fluent).toBe('passed');
    expect(applyFluent(retained, result(5, 5, 5.1), def, T, nextDay).fluent).toBe('pending');
  });
  it('requires retained passed', () => {
    expect(applyFluent(acquired, result(5, 5, 1), lvl, T, nextDay)).toBe(acquired);
  });
  it('no-op for levels without a fluent gate', () => {
    expect(applyFluent(retained, result(5, 5, 1), foundation(), T, nextDay)).toBe(retained);
  });
});

describe('isLevelMastered / passedGateCount', () => {
  it('needs every listed gate', () => {
    const gp = { ...initialGateProgress('L', 'practical'), acquired: 'passed' as const, retained: 'passed' as const, fluent: 'pending' as const };
    expect(isLevelMastered(gp, level())).toBe(false);
    expect(isLevelMastered(gp, foundation())).toBe(true);
    expect(passedGateCount([gp, initialGateProgress('M', 'sport')])).toBe(2);
  });
});

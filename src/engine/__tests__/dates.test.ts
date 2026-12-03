/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { addDays, daysBetween, toLocalDate } from '../dates';

describe('daysBetween', () => {
  it('counts calendar days', () => {
    expect(daysBetween('2026-01-01', '2026-01-02')).toBe(1);
    expect(daysBetween('2026-01-02', '2026-01-01')).toBe(-1);
    expect(daysBetween('2026-01-01', '2026-01-01')).toBe(0);
  });
  it('crosses month and year boundaries', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365);
  });
  it('handles leap years', () => {
    expect(daysBetween('2028-02-28', '2028-02-29')).toBe(1);
    expect(daysBetween('2028-02-29', '2028-03-01')).toBe(1);
    expect(daysBetween('2028-01-01', '2029-01-01')).toBe(366);
    expect(daysBetween('2027-02-28', '2027-03-01')).toBe(1);
  });
  it('is DST-safe (US 2026-03-08, EU 2026-03-29, autumn changes)', () => {
    expect(daysBetween('2026-03-07', '2026-03-08')).toBe(1);
    expect(daysBetween('2026-03-08', '2026-03-09')).toBe(1);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-10-31', '2026-11-02')).toBe(2);
  });
  it('rejects malformed dates', () => {
    expect(() => daysBetween('2026-1-1', '2026-01-02')).toThrow();
  });
});

describe('addDays', () => {
  it('adds across boundaries', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

/**
 * Runs toLocalDate in a child Node process with a given TZ (the jest worker's
 * timezone cannot be switched at runtime). dates.ts has no runtime imports, so
 * Node's type stripping can load it directly.
 */
function localDateIn(tz: string, iso: string): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { execFileSync } = require('child_process') as typeof import('child_process');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require('path') as typeof import('path');
  const file = path.join(__dirname, '..', 'dates.ts');
  return execFileSync(
    process.execPath,
    ['--experimental-strip-types', '--no-warnings', '-e', `process.stdout.write(require(${JSON.stringify(file)}).toLocalDate(new Date(${JSON.stringify(iso)})))`],
    { env: { ...process.env, TZ: tz }, encoding: 'utf8' },
  );
}

describe('toLocalDate', () => {
  it('uses local calendar fields, zero-padded', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toLocalDate(new Date(2026, 0, 6, 0, 0))).toBe('2026-01-06');
  });
  it('follows the local timezone across the US DST night (2026-03-08)', () => {
    expect(localDateIn('America/New_York', '2026-03-08T04:30:00Z')).toBe('2026-03-07'); // 23:30 EST
    expect(localDateIn('America/New_York', '2026-03-08T06:59:00Z')).toBe('2026-03-08'); // 01:59 EST
    expect(localDateIn('America/New_York', '2026-03-08T07:30:00Z')).toBe('2026-03-08'); // 03:30 EDT
    expect(localDateIn('America/New_York', '2026-03-09T03:59:00Z')).toBe('2026-03-08'); // 23:59 EDT
  });
  it('follows the local timezone across the EU DST night (2026-03-29)', () => {
    expect(localDateIn('Europe/Berlin', '2026-03-28T22:59:00Z')).toBe('2026-03-28'); // 23:59 CET
    expect(localDateIn('Europe/Berlin', '2026-03-28T23:30:00Z')).toBe('2026-03-29'); // 00:30 CET
    expect(localDateIn('Europe/Berlin', '2026-03-29T21:59:00Z')).toBe('2026-03-29'); // 23:59 CEST
    expect(localDateIn('Europe/Berlin', '2026-03-29T22:30:00Z')).toBe('2026-03-30'); // 00:30 CEST
  });
  it('the same instant maps to different dates in different zones (travel)', () => {
    const iso = '2026-06-01T23:30:00Z';
    expect(localDateIn('Africa/Lagos', iso)).toBe('2026-06-02');
    expect(localDateIn('America/Los_Angeles', iso)).toBe('2026-06-01');
  });
});

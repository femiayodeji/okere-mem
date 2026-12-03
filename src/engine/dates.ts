import type { LocalDate } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;
export { DAY_MS };

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Local calendar date ('YYYY-MM-DD') of `d` in the Date's local timezone. */
export function toLocalDate(d: Date): LocalDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parses 'YYYY-MM-DD' into a UTC-midnight timestamp (ms). Throws on malformed input. */
export function parseLocalDate(s: LocalDate): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) throw new Error(`Invalid LocalDate: ${s}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Calendar days from a to b (b - a). DST-safe: both dates are treated as UTC midnights. */
export function daysBetween(a: LocalDate, b: LocalDate): number {
  return Math.round((parseLocalDate(b) - parseLocalDate(a)) / DAY_MS);
}

/** Adds n calendar days to a LocalDate. */
export function addDays(d: LocalDate, n: number): LocalDate {
  const t = new Date(parseLocalDate(d) + n * DAY_MS);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Local midnight of the calendar day `n` days after `d` (in the Date's local timezone). */
export function startOfLocalDayPlus(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

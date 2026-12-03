// Word pools and confusable groups. Data lives in ./data/*.json (validated by tools/validate-content).
import type { TrackId } from '../engine/types';
import practicalData from './data/words-practical.json';
import sportData from './data/words-sport.json';
import confusablesData from './data/confusables.json';

export interface WordEntry {
  text: string;
  category: string;
}

function flatten(categories: Record<string, string[]>): WordEntry[] {
  const out: WordEntry[] = [];
  for (const [category, words] of Object.entries(categories)) {
    for (const text of words) out.push({ text, category });
  }
  return out;
}

export const WORDS: Record<TrackId, WordEntry[]> = {
  practical: flatten(practicalData.categories),
  sport: flatten(sportData.categories),
};

export function wordsFor(track: TrackId): WordEntry[] {
  return WORDS[track];
}

/** Stable item id from text: 'Hot-air balloon' -> 'hot-air-balloon'. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const CONFUSABLE_GROUPS: string[][] = confusablesData.groups;

const confusableIndex: Map<string, Set<string>> = (() => {
  const m = new Map<string, Set<string>>();
  for (const group of CONFUSABLE_GROUPS) {
    for (const w of group) {
      const set = m.get(w) ?? new Set<string>();
      for (const other of group) if (other !== w) set.add(other);
      m.set(w, set);
    }
  }
  return m;
})();

export function confusableSet(word: string): ReadonlySet<string> {
  return confusableIndex.get(word.trim().toLowerCase()) ?? new Set();
}

export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Same token, or one is the plain plural (+s / +es) of the other. */
function sameStem(p: string, q: string): boolean {
  return p === q || p === q + 's' || q === p + 's' || p === q + 'es' || q === p + 'es';
}

/**
 * True when two words are too alike to share a chain without being a deliberate distractor:
 * a declared confusable pair, edit distance <= 1, or a shared word token / plural stem.
 */
export function conflicts(a: string, b: string): boolean {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  if (x === y) return true;
  if (confusableSet(x).has(y)) return true;
  if (Math.abs(x.length - y.length) <= 1 && editDistance(x, y) <= 1) return true;
  const tx = x.split(/[\s-]+/);
  const ty = y.split(/[\s-]+/);
  return tx.some((p) => ty.some((q) => sameStem(p, q)));
}

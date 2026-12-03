// Pure content generators. RNG is injected; no I/O, no global state.
import type { Item, LevelDef, Rng, TrackId } from '../engine/types';
import examplesData from './data/examples.json';
import { CONFUSABLE_GROUPS, conflicts, slug, wordsFor, confusableSet } from './words';

/** Default share of an L5-style chain made of deliberate look-alike / sound-alike members. */
export const DEFAULT_DISTRACTOR_SIMILARITY = 0.3;
/** Roughly how long one distraction arithmetic problem takes; size n so n * this ≈ 10–20s. */
export const ARITHMETIC_SEC_PER_PROBLEM = 4;

// ---------- helpers ----------

function randInt(rng: Rng, min: number, maxInclusive: number): number {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

export function shuffle<T>(rng: Rng, input: readonly T[]): T[] {
  const a = input.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

const MASS_NOUNS = new Set([
  'cheese', 'butter', 'honey', 'popcorn', 'glue', 'chalk', 'toothpaste', 'sandpaper', 'seaweed',
  'bamboo', 'jelly', 'spaghetti', 'garlic', 'lettuce', 'broccoli', 'okra', 'cassava', 'corn',
  'bread', 'soap', 'suya', 'puff-puff', 'coral',
]);
const PLURAL_ONLY = new Set([
  'pyjamas', 'sunglasses', 'scissors', 'maracas', 'chopsticks', 'binoculars', 'tweezers',
  'pliers', 'headphones', 'bagpipes',
]);
const CONSONANT_SOUND_VOWELS = /^(uni|use|eu|one)/;

/** 'elephant' -> 'an elephant', 'cheese' -> 'some cheese', 'unicorn' -> 'a unicorn'. */
export function withArticle(word: string): string {
  const w = word.toLowerCase();
  if (MASS_NOUNS.has(w) || PLURAL_ONLY.has(w)) return `some ${word}`;
  if (/^[aeiou]/.test(w) && !CONSONANT_SOUND_VOWELS.test(w)) return `an ${word}`;
  return `a ${word}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

const curatedPairs: { a: string; b: string; example: string }[] = examplesData.pairs;
const curatedByKey = new Map(curatedPairs.map((p) => [`${p.a}|${p.b}`, p.example]));

/** Example link image from a to b (curated if we have one, else an absurd template). */
export function linkExample(rng: Rng, a: string, b: string, templateIndex?: number): string {
  const curated = curatedByKey.get(`${a}|${b}`);
  if (curated) return curated;
  const A = withArticle(a);
  const B = withArticle(b);
  const t =
    templateIndex === undefined
      ? pick(rng, examplesData.link)
      : examplesData.link[templateIndex % examplesData.link.length];
  return fill(t, { a: A, b: B, A: cap(A), B: cap(B) });
}

/** Vivid single-item picture prompt (F1 Visualization). */
export function visualizeExample(rng: Rng, w: string): string {
  return cap(fill(pick(rng, examplesData.visualize), { w: withArticle(w) }));
}

function toItem(text: string, example?: string): Item {
  return example === undefined ? { id: slug(text), text } : { id: slug(text), text, example };
}

/** Adds words from `pool` to `chosen` (in place) until it has `target` entries, skipping conflicts. */
function fillDistinct(rng: Rng, pool: readonly string[], chosen: string[], target: number): void {
  for (const w of shuffle(rng, pool)) {
    if (chosen.length >= target) break;
    if (chosen.some((c) => conflicts(c, w))) continue;
    chosen.push(w);
  }
  if (chosen.length < target) {
    throw new Error(`Not enough distinct words: wanted ${target}, got ${chosen.length}`);
  }
}

export function levelSize(level: LevelDef): number {
  return Array.isArray(level.chainLength) ? level.chainLength[0] : level.chainLength;
}

// ---------- public generators ----------

/**
 * Items for one chain/drill.
 * - count: opts.count, else the level's size (lower bound of a range, so gate tests are fixed-size).
 * - No duplicates, near-duplicates or confusables in one chain, unless level.distractors is true;
 *   then about `distractorSimilarity` of the chain (default 0.3) is deliberately made of confusable pairs.
 * - Examples are attached only when level.scaffolding === 'examples'.
 * - found-F3 (chunking) returns digit items; use generateDigits/chunkDigits for display.
 */
export function generateItems(
  level: LevelDef,
  track: TrackId,
  rng: Rng,
  opts?: { count?: number; distractorSimilarity?: number },
): Item[] {
  const count = Math.max(1, Math.round(opts?.count ?? levelSize(level)));

  if (level.id === 'found-F3') {
    return generateDigits(rng, count)
      .split('')
      .map((d, i) => ({ id: `digit-${i}-${d}`, text: d }));
  }

  const pool = wordsFor(track).map((w) => w.text);
  const poolSet = new Set(pool);
  const chosen: string[] = [];

  const similarity = level.distractors
    ? Math.min(1, Math.max(0, opts?.distractorSimilarity ?? DEFAULT_DISTRACTOR_SIMILARITY))
    : 0;
  if (similarity > 0) {
    const wantPairs = Math.min(Math.floor(count / 2), Math.max(1, Math.round((similarity * count) / 2)));
    const used = new Set<string>();
    let pairs = 0;
    for (const group of shuffle(rng, CONFUSABLE_GROUPS)) {
      if (pairs >= wantPairs) break;
      const members = shuffle(rng, group.filter((w) => poolSet.has(w) && !used.has(w)));
      if (members.length < 2) continue;
      const [x, y] = members;
      // the pair may be alike to each other, but not to anything else already chosen
      if (chosen.some((c) => conflicts(c, x) || conflicts(c, y))) continue;
      chosen.push(x, y);
      used.add(x).add(y);
      pairs++;
    }
  }
  fillDistinct(rng, pool, chosen, count);
  const words = similarity > 0 ? shuffle(rng, chosen) : chosen;

  if (level.scaffolding !== 'examples') return words.map((w) => toItem(w));
  if (level.id === 'found-F1') return words.map((w) => toItem(w, visualizeExample(rng, w)));
  // link example on each item, connecting it from the previous one; first item gets a picture prompt.
  // Templates are dealt without repeats within one chain.
  const order = shuffle(rng, examplesData.link.map((_, i) => i));
  return words.map((w, i) =>
    toItem(w, i === 0 ? visualizeExample(rng, w) : linkExample(rng, words[i - 1], w, order[(i - 1) % order.length])),
  );
}

/** Pairs for cued association (F2, L1). Practical-track words; curated examples preferred when shown. */
export function generatePairs(
  rng: Rng,
  n: number,
  withExamples: boolean,
): { a: Item; b: Item; example?: string }[] {
  const chosen: string[] = [];
  const out: { a: Item; b: Item; example?: string }[] = [];
  if (withExamples) {
    for (const p of shuffle(rng, curatedPairs)) {
      if (out.length >= n) break;
      if (chosen.some((c) => conflicts(c, p.a) || conflicts(c, p.b)) || conflicts(p.a, p.b)) continue;
      chosen.push(p.a, p.b);
      out.push({ a: toItem(p.a), b: toItem(p.b), example: p.example });
    }
  }
  const start = chosen.length;
  fillDistinct(rng, wordsFor('practical').map((w) => w.text), chosen, 2 * n);
  for (let i = start; i < chosen.length; i += 2) {
    const a = chosen[i];
    const b = chosen[i + 1];
    out.push(withExamples ? { a: toItem(a), b: toItem(b), example: linkExample(rng, a, b) } : { a: toItem(a), b: toItem(b) });
  }
  return out;
}

/** n random digits as a string (F3). Avoids runs of 3+ identical digits so chunks stay fair. */
export function generateDigits(rng: Rng, n: number): string {
  let s = '';
  while (s.length < n) {
    const d = String(Math.floor(rng() * 10));
    if (s.length >= 2 && s[s.length - 1] === d && s[s.length - 2] === d) continue;
    s += d;
  }
  return s;
}

/** '123456789012' -> ['123','456','789','012']; last chunk may be shorter. */
export function chunkDigits(digits: string, size = 3): string[] {
  if (!Number.isInteger(size) || size < 1) throw new Error(`Invalid chunk size: ${size}`);
  const out: string[] = [];
  for (let i = 0; i < digits.length; i += size) out.push(digits.slice(i, i + size));
  return out;
}

/** Simple mental-arithmetic distraction problems (about ARITHMETIC_SEC_PER_PROBLEM s each). */
export function generateArithmetic(rng: Rng, n: number): { prompt: string; answer: number }[] {
  const out: { prompt: string; answer: number }[] = [];
  for (let i = 0; i < n; i++) {
    const op = randInt(rng, 0, 2);
    if (op === 0) {
      const a = randInt(rng, 2, 20);
      const b = randInt(rng, 2, 20);
      out.push({ prompt: `${a} + ${b}`, answer: a + b });
    } else if (op === 1) {
      const a = randInt(rng, 5, 25);
      const b = randInt(rng, 1, a);
      out.push({ prompt: `${a} − ${b}`, answer: a - b });
    } else {
      const a = randInt(rng, 2, 9);
      const b = randInt(rng, 2, 9);
      out.push({ prompt: `${a} × ${b}`, answer: a * b });
    }
  }
  return out;
}

/** Look-alike / sound-alike map for error classification: every input word -> its confusables. */
export function confusablesFor(words: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const w of words) out[w] = [...confusableSet(w)];
  return out;
}

// Turns a level + drill mode into the concrete cards and prompts the drill UI shows.
import type { DifficultyState, ErrorType, Item, LevelDef, Rng, TrackId } from '@/engine';
import { confusablesFor, generateItems, generatePairs } from '@/content';

export type DrillMode = 'gate-acquired' | 'gate-fluent' | 'practice' | 'review' | 'remediate' | 'baseline';

/** 'pairs': A↔B cued; 'chain-cued': "what came after X?" over a chain. */
export type RecallPlan = 'pairs' | 'ordered' | 'forward-backward' | 'chain-cued';

export type EncodeCard = { from: string | null; text: string; example?: string; pair: boolean };
export type Prompt = { label: string; cue: string | null; expected: string };

export type DrillSpec = {
  level: LevelDef;
  track: TrackId;
  mode: DrillMode;
  items: Item[]; // chain, or flattened pairs [a0, b0, a1, b1, ...]
  recall: RecallPlan;
  encode: boolean; // false in Review (no re-study)
  scaffolding: LevelDef['scaffolding'];
  distractionSec: number; // 0 = none
  speedTargetSec: number | null; // per item, shown as a timer (Fluent)
  minViewMs: number;
  confusables: Record<string, string[]>;
};

export const isPairsLevel = (level: LevelDef) => level.recall === 'cued';

export function fixedSize(level: LevelDef): number {
  return Array.isArray(level.chainLength) ? level.chainLength[0] : level.chainLength;
}

/** Fresh material for a level. Pairs levels return flattened [a, b, a, b, ...]. */
export function makeItems(
  level: LevelDef,
  track: TrackId,
  rng: Rng,
  count: number,
  withExamples: boolean,
  distractorSimilarity?: number,
): Item[] {
  if (isPairsLevel(level)) {
    return generatePairs(rng, count, withExamples).flatMap((p) => [
      p.a,
      { ...p.b, example: p.example ?? p.b.example },
    ]);
  }
  const items = generateItems(level, track, rng, { count, distractorSimilarity });
  return withExamples ? items : items.map(({ example: _e, ...rest }) => rest);
}

export function recallPlanFor(level: LevelDef, focus: ErrorType | null = null): RecallPlan {
  if (isPairsLevel(level)) return 'pairs';
  if (level.recall === 'forward-backward') return 'forward-backward';
  // Error-aware drills (practice only): omissions → rebuild links with cued recall.
  if (focus === 'omission') return 'chain-cued';
  return 'ordered';
}

export function buildSpec(args: {
  level: LevelDef;
  track: TrackId;
  mode: DrillMode;
  rng: Rng;
  items?: Item[]; // reuse material (review, fluent, remediation)
  difficulty?: DifficultyState;
  focus?: ErrorType | null;
}): DrillSpec {
  const { level, track, mode, rng, difficulty, focus = null } = args;
  const scaffolding = mode === 'baseline' ? 'none' : level.scaffolding;
  const practice = mode === 'practice' && difficulty;
  const pairs = isPairsLevel(level);
  let count = practice ? difficulty.itemCount : fixedSize(level);
  if (pairs) count = Math.max(3, Math.min(count, 10));
  let similarity = practice ? difficulty.distractorSimilarity : level.distractors ? 0.5 : 0;
  // Error-aware drills: confusion errors → more look-alike items.
  if (practice && focus === 'confusion') similarity = Math.max(similarity, 0.6);
  const items = args.items ?? makeItems(level, track, rng, count, scaffolding === 'examples', similarity);
  const words = items.map((i) => i.text);
  return {
    level,
    track,
    mode,
    items,
    recall: mode === 'baseline' ? 'ordered' : recallPlanFor(level, practice ? focus : null),
    encode: mode !== 'review',
    scaffolding,
    distractionSec: mode === 'review' ? 0 : practice ? clamp(difficulty.recallDelaySec, 10, 20) : 15,
    speedTargetSec:
      mode === 'gate-fluent'
        ? level.speedTargetSecPerItem ?? (level.minViewMs / 1000) * 2
        : practice && level.speedTargetSecPerItem
          ? difficulty.secPerItem
          : null,
    minViewMs: mode === 'baseline' ? 1500 : level.minViewMs,
    confusables: confusablesFor(words),
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function encodeCards(spec: DrillSpec): EncodeCard[] {
  const { items } = spec;
  if (spec.recall === 'pairs') {
    const cards: EncodeCard[] = [];
    for (let i = 0; i + 1 < items.length; i += 2) {
      cards.push({ from: items[i].text, text: items[i + 1].text, example: items[i + 1].example, pair: true });
    }
    return cards;
  }
  const chained = spec.level.technique === 'link' && spec.mode !== 'baseline';
  return items.map((it, i) => ({
    from: chained && i > 0 ? items[i - 1].text : null,
    text: it.text,
    example: it.example,
    pair: false,
  }));
}

export function recallPrompts(spec: DrillSpec): Prompt[] {
  const t = spec.items.map((i) => i.text);
  switch (spec.recall) {
    case 'pairs': {
      const out: Prompt[] = [];
      for (let i = 0; i + 1 < t.length; i += 2) out.push({ label: 'What was linked to…', cue: t[i], expected: t[i + 1] });
      return out;
    }
    case 'chain-cued':
      return t.slice(1).map((w, i) => ({ label: 'What came after…', cue: t[i], expected: w }));
    case 'forward-backward': {
      const fwd = t.map((w, i) => ({ label: i === 0 ? 'Forwards. What came first?' : 'What came next?', cue: null, expected: w }));
      const back = [...t].reverse().map((w, i) => ({ label: i === 0 ? 'Now backwards. What came last?' : 'And before that?', cue: null, expected: w }));
      return [...fwd, ...back];
    }
    default:
      return t.map((w, i) => ({ label: i === 0 ? 'What came first?' : 'What came next?', cue: null, expected: w }));
  }
}

/** Targeted remediation: re-link only the missed items, then cued recall on them. */
export function remediation(spec: DrillSpec, prompts: Prompt[], missedIdx: number[]): { cards: EncodeCard[]; prompts: Prompt[] } {
  const t = spec.items.map((i) => i.text);
  const seen = new Set<string>();
  const cards: EncodeCard[] = [];
  const out: Prompt[] = [];
  for (const idx of missedIdx) {
    const p = prompts[idx];
    if (!p || seen.has(p.expected)) continue;
    seen.add(p.expected);
    const from = p.cue ?? prev(t, p.expected);
    const example = spec.scaffolding === 'none' ? undefined : spec.items.find((i) => i.text === p.expected)?.example;
    cards.push({ from, text: p.expected, example, pair: spec.recall === 'pairs' });
    out.push(
      from
        ? { label: spec.recall === 'pairs' ? 'What was linked to…' : 'What came after…', cue: from, expected: p.expected }
        : { label: 'What came first?', cue: null, expected: p.expected },
    );
  }
  return { cards, prompts: out };
}

function prev(list: string[], word: string): string | null {
  const i = list.indexOf(word);
  return i > 0 ? list[i - 1] : null;
}

export function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

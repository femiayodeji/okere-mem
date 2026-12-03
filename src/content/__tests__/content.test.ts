/// <reference types="jest" />
import {
  LEVELS,
  getLevel,
  generateItems,
  generatePairs,
  generateDigits,
  chunkDigits,
  generateArithmetic,
  confusablesFor,
  LESSONS,
  COPY,
  WORDS,
  CONFUSABLE_GROUPS,
  withArticle,
} from '..';
import { conflicts } from '../words';
import type { OkereState } from '../../engine/types';

/** Deterministic mulberry32 RNG. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const anyConflict = (words: string[]) => {
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++) if (conflicts(words[i], words[j])) return true;
  return false;
};

describe('levels', () => {
  it('has F1-F3 then L1-L6 in order', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([
      'found-F1', 'found-F2', 'found-F3',
      'link-L1', 'link-L2', 'link-L3', 'link-L4', 'link-L5', 'link-L6',
    ]);
  });
  it('foundations have acquired+retained gates only; link levels have all three', () => {
    for (const l of LEVELS) {
      if (l.technique === 'foundations') expect(l.gates).toEqual(['acquired', 'retained']);
      else expect(l.gates).toEqual(['acquired', 'retained', 'fluent']);
    }
  });
  it('matches the level table', () => {
    expect(getLevel('link-L1')).toMatchObject({ chainLength: 5, recall: 'cued', scaffolding: 'examples' });
    expect(getLevel('link-L2')).toMatchObject({ chainLength: 5, recall: 'ordered', scaffolding: 'examples' });
    expect(getLevel('link-L3')).toMatchObject({ chainLength: 8, scaffolding: 'hints-on-request' });
    expect(getLevel('link-L4')).toMatchObject({ chainLength: 12, recall: 'forward-backward', scaffolding: 'hints-on-request' });
    expect(getLevel('link-L5')).toMatchObject({ chainLength: [15, 20], scaffolding: 'none', distractors: true });
    expect(getLevel('link-L6').chainLength).toBe(20);
    expect(getLevel('link-L6').speedTargetSecPerItem).toBeGreaterThan(0);
  });
  it('getLevel throws on unknown id', () => {
    expect(() => getLevel('nope')).toThrow();
  });
});

describe('generateItems', () => {
  it('is deterministic for a given seed', () => {
    const l = getLevel('link-L3');
    expect(generateItems(l, 'practical', seeded(7))).toEqual(generateItems(l, 'practical', seeded(7)));
  });

  it.each(['practical', 'sport'] as const)('produces conflict-free chains of the right size (%s)', (track) => {
    for (const id of ['found-F1', 'link-L1', 'link-L2', 'link-L3', 'link-L4', 'link-L6']) {
      const level = getLevel(id);
      for (let seed = 1; seed <= 40; seed++) {
        const items = generateItems(level, track, seeded(seed));
        expect(items).toHaveLength(level.chainLength as number);
        expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
        expect(anyConflict(items.map((i) => i.text))).toBe(false);
      }
    }
  });

  it('respects opts.count and uses the lower bound of a range by default', () => {
    expect(generateItems(getLevel('link-L5'), 'practical', seeded(1))).toHaveLength(15);
    expect(generateItems(getLevel('link-L3'), 'sport', seeded(1), { count: 10 })).toHaveLength(10);
  });

  it('ignores distractorSimilarity on levels without distractors', () => {
    const items = generateItems(getLevel('link-L4'), 'practical', seeded(3), { distractorSimilarity: 1 });
    expect(anyConflict(items.map((i) => i.text))).toBe(false);
  });

  it('L5 deliberately includes confusable members', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const texts = generateItems(getLevel('link-L5'), 'practical', seeded(seed)).map((i) => i.text);
      const map = confusablesFor(texts);
      const alikePairs = texts.filter((t) => map[t].some((o) => texts.includes(o)));
      expect(alikePairs.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('L5 with similarity 0 has no confusables', () => {
    const texts = generateItems(getLevel('link-L5'), 'sport', seeded(9), { distractorSimilarity: 0 }).map((i) => i.text);
    expect(anyConflict(texts)).toBe(false);
  });

  it('attaches examples only where scaffolding is examples', () => {
    expect(generateItems(getLevel('link-L2'), 'practical', seeded(2)).every((i) => !!i.example)).toBe(true);
    expect(generateItems(getLevel('link-L3'), 'practical', seeded(2)).some((i) => i.example)).toBe(false);
    expect(generateItems(getLevel('link-L5'), 'practical', seeded(2)).some((i) => i.example)).toBe(false);
    const l2 = generateItems(getLevel('link-L2'), 'practical', seeded(4));
    expect(l2.every((i) => !/\{\w+\}/.test(i.example!))).toBe(true);
  });

  it('F3 returns digit items', () => {
    const items = generateItems(getLevel('found-F3'), 'practical', seeded(5));
    expect(items).toHaveLength(12);
    expect(items.every((i) => /^\d$/.test(i.text))).toBe(true);
  });
});

describe('generatePairs', () => {
  it('returns n conflict-free pairs, with examples when asked', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const pairs = generatePairs(seeded(seed), 5, true);
      expect(pairs).toHaveLength(5);
      expect(pairs.every((p) => typeof p.example === 'string' && p.example.length > 0)).toBe(true);
      expect(anyConflict(pairs.flatMap((p) => [p.a.text, p.b.text]))).toBe(false);
    }
    const plain = generatePairs(seeded(1), 8, false);
    expect(plain).toHaveLength(8);
    expect(plain.some((p) => p.example)).toBe(false);
  });
  it('can exceed the curated example count', () => {
    const pairs = generatePairs(seeded(2), 30, true);
    expect(pairs).toHaveLength(30);
    expect(pairs.every((p) => p.example)).toBe(true);
  });
});

describe('digits and arithmetic', () => {
  it('generateDigits gives n digits', () => {
    const d = generateDigits(seeded(1), 12);
    expect(d).toMatch(/^\d{12}$/);
  });
  it('chunkDigits splits into groups', () => {
    expect(chunkDigits('123456789012')).toEqual(['123', '456', '789', '012']);
    expect(chunkDigits('12345', 2)).toEqual(['12', '34', '5']);
    expect(() => chunkDigits('123', 0)).toThrow();
  });
  it('generateArithmetic answers are correct and non-negative', () => {
    const probs = generateArithmetic(seeded(3), 50);
    expect(probs).toHaveLength(50);
    for (const p of probs) {
      const [a, op, b] = p.prompt.split(' ');
      const x = Number(a);
      const y = Number(b);
      const expected = op === '+' ? x + y : op === '−' ? x - y : x * y;
      expect(p.answer).toBe(expected);
      expect(p.answer).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('confusables', () => {
  it('maps every input word, symmetric within groups', () => {
    const m = confusablesFor(['cat', 'pear', 'elephant']);
    expect(m.cat).toEqual(expect.arrayContaining(['hat', 'bat']));
    expect(m.pear).toContain('bear');
    expect(m.elephant).toEqual([]);
  });
  it('groups only reference known words', () => {
    const known = new Set([...WORDS.practical, ...WORDS.sport].map((w) => w.text));
    for (const g of CONFUSABLE_GROUPS) for (const w of g) expect(known.has(w)).toBe(true);
  });
});

describe('word lists', () => {
  it('have about 400 words each', () => {
    expect(WORDS.practical.length).toBeGreaterThanOrEqual(380);
    expect(WORDS.sport.length).toBeGreaterThanOrEqual(380);
  });
  it('withArticle handles vowels, mass and plural nouns', () => {
    expect(withArticle('elephant')).toBe('an elephant');
    expect(withArticle('unicorn')).toBe('a unicorn');
    expect(withArticle('cheese')).toBe('some cheese');
    expect(withArticle('scissors')).toBe('some scissors');
  });
});

describe('lessons and copy', () => {
  it('each lesson has 4-6 cards with title and body', () => {
    for (const id of ['F1', 'F2', 'F3', 'link-intro'] as const) {
      expect(LESSONS[id].length).toBeGreaterThanOrEqual(4);
      expect(LESSONS[id].length).toBeLessThanOrEqual(6);
      for (const c of LESSONS[id]) {
        expect(c.title.length).toBeGreaterThan(0);
        expect(c.body.length).toBeGreaterThan(0);
      }
    }
  });
  it('has 3-5 reactions for every Okere state', () => {
    const states: OkereState[] = ['idle', 'curious', 'happy', 'encourage', 'proud', 'sleepy', 'thinking', 'oops', 'levelup', 'dusty'];
    for (const s of states) {
      expect(COPY.reactions[s].length).toBeGreaterThanOrEqual(3);
      expect(COPY.reactions[s].length).toBeLessThanOrEqual(5);
    }
  });
  it('notification lines are short', () => {
    for (const lines of Object.values(COPY.notifications)) {
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) expect(l.length).toBeLessThanOrEqual(120);
    }
  });
});

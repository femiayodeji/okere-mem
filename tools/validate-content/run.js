#!/usr/bin/env node
// Okere content validator. Plain Node, no dependencies.
// Usage: node tools/validate-content/run.js   (exits 1 on any failure)
//
// A content batch is not accepted until this passes (CLAUDE.md, "Content and asset rules").
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = path.join(ROOT, 'src', 'content', 'data');

const errors = [];
const warnings = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

function load(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    fail(path.relative(ROOT, file), `cannot read/parse JSON (${e.message})`);
    return null;
  }
}

// ---------- rules ----------

const OKERE_STATES = ['idle', 'curious', 'happy', 'encourage', 'proud', 'sleepy', 'thinking', 'oops', 'levelup', 'dusty'];
const LESSON_IDS = ['F1', 'F2', 'F3', 'link-intro'];
const NOTIFICATION_KINDS = ['evening', 'morning', 'missed', 'lastGrace'];
const MAX_NOTIFICATION_CHARS = 120;

/** Abstract, unpicturable, offensive or unsuitable words that must never appear in a word list. */
const BANNED_WORDS = new Set([
  // abstract
  'love', 'hope', 'idea', 'freedom', 'justice', 'time', 'truth', 'peace', 'faith', 'luck', 'fear',
  'joy', 'anger', 'beauty', 'honesty', 'courage', 'wisdom', 'memory', 'thought', 'dream', 'mind',
  'reason', 'fact', 'problem', 'thing', 'stuff', 'way', 'life', 'death', 'soul', 'spirit', 'fate',
  'knowledge', 'power', 'energy', 'skill', 'success', 'failure', 'moment', 'future', 'past', 'chance',
  'idea', 'theory', 'opinion', 'history', 'science', 'music', 'art', 'news', 'information', 'advice',
  // weapons, drugs, alcohol, tobacco, gore, offensive
  'gun', 'pistol', 'rifle', 'bomb', 'grenade', 'bullet', 'knife', 'dagger', 'sword', 'drug', 'drugs',
  'beer', 'wine', 'vodka', 'whisky', 'whiskey', 'cigarette', 'cigar', 'syringe', 'blood', 'corpse',
  'coffin', 'grave', 'noose', 'poison', 'toilet', 'poo', 'vomit',
]);

/** Phrases banned from all player-facing copy (honesty + tone rules). */
const BANNED_PHRASES = [
  'improve your memory', 'improves your memory', 'improve memory', 'better memory', 'boost your brain',
  'brain boost', 'brain training', 'train your brain', 'photographic memory', 'unlimited memory',
  'never forget', 'increase your iq', 'raise your iq', 'smarter', 'genius brain', 'scientifically proven',
  'clinically proven', 'memory of an elephant', 'cure', 'dementia', 'alzheimer',
];

/** Words that guilt-trip or shame; banned from notifications and reactions. */
const SHAMING = [
  'lazy', 'disappoint', 'shame', 'ashamed', 'pathetic', 'you failed', 'loser', 'guilt', 'you should have',
  'how could you', 'give up', 'gave up', 'abandon', 'useless', 'stupid', 'dumb',
];

const PERMITTED_LICENSES = new Set(['CC0-1.0', 'CC-BY-4.0', 'CC-BY-3.0', 'OFL-1.1', 'owner-proprietary', 'MIT']);
const LICENSE_ONLY_IF_PLACEHOLDER = new Set(['MIT']); // third-party template assets must be replaced
const MANIFEST_FIELDS = ['id', 'type', 'purpose', 'source', 'license', 'status'];

// ---------- helpers ----------

function editDistance(a, b) {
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
const sameStem = (p, q) => p === q || p === q + 's' || q === p + 's' || p === q + 'es' || q === p + 'es';
const tokens = (w) => w.split(/[\s-]+/);

function checkCopyText(where, text, { shaming = false } = {}) {
  if (typeof text !== 'string' || text.trim() === '') {
    fail(where, 'empty text');
    return;
  }
  const lower = text.toLowerCase();
  for (const p of BANNED_PHRASES) if (lower.includes(p)) fail(where, `banned phrase "${p}" in: ${text}`);
  if (shaming) for (const p of SHAMING) if (lower.includes(p)) fail(where, `shaming/guilt phrase "${p}" in: ${text}`);
  if (/\{\w+\}/.test(text) && !where.includes('template')) fail(where, `unfilled template token in: ${text}`);
}

function checkMeta(where, meta) {
  if (!meta) return fail(where, 'missing _meta block (source/license/status)');
  for (const k of ['id', 'purpose', 'source', 'license', 'status']) if (!meta[k]) fail(where, `_meta.${k} missing`);
  if (meta.license && !PERMITTED_LICENSES.has(meta.license)) fail(where, `_meta.license "${meta.license}" not permitted`);
}

// ---------- word lists ----------

const lists = {};
for (const track of ['practical', 'sport']) {
  const file = `words-${track}.json`;
  const data = load(path.join(DATA, file));
  if (!data) continue;
  checkMeta(file, data._meta);
  const words = [];
  for (const [category, arr] of Object.entries(data.categories || {})) {
    if (!Array.isArray(arr) || arr.length === 0) fail(file, `category "${category}" is empty`);
    for (const w of arr) words.push({ text: w, category });
  }
  lists[track] = words;
  if (words.length < 380) fail(file, `only ${words.length} words (want ~400)`);
}

const confData = load(path.join(DATA, 'confusables.json'));
const groups = (confData && confData.groups) || [];
if (confData) checkMeta('confusables.json', confData._meta);
const declared = new Set();
for (const g of groups) for (const a of g) for (const b of g) if (a !== b) declared.add(`${a}|${b}`);

const known = new Set();
for (const [track, words] of Object.entries(lists)) {
  const where = `words-${track}.json`;
  const seen = new Map();
  for (const { text, category } of words) {
    if (seen.has(text)) fail(where, `duplicate "${text}" (in ${seen.get(text)} and ${category})`);
    seen.set(text, category);
    known.add(text);
    if (!/^[a-z][a-z' -]*[a-z]$/.test(text)) fail(where, `"${text}" must be lowercase letters, spaces or hyphens`);
    if (text.length > 18) fail(where, `"${text}" is too long for a chain card`);
    if (BANNED_WORDS.has(text)) fail(where, `banned/abstract word "${text}"`);
    for (const t of tokens(text)) if (BANNED_WORDS.has(t) && t !== text) fail(where, `"${text}" contains banned word "${t}"`);
  }
  const texts = [...seen.keys()];
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i];
      const b = texts[j];
      const ta = tokens(a);
      const tb = tokens(b);
      if (ta.some((p) => tb.some((q) => sameStem(p, q)))) {
        fail(where, `near-duplicate "${a}" / "${b}" (shared word or plural stem)`);
      } else if (Math.abs(a.length - b.length) <= 1 && editDistance(a, b) <= 1 && !declared.has(`${a}|${b}`)) {
        fail(where, `near-duplicate "${a}" / "${b}" (edit distance 1) — remove one or declare them in confusables.json`);
      }
    }
  }
}
// same word, same category across tracks
if (lists.practical && lists.sport) {
  const pc = new Map(lists.practical.map((w) => [w.text, w.category]));
  for (const { text, category } of lists.sport) {
    if (pc.has(text) && pc.get(text) !== category) fail('words', `"${text}" is "${pc.get(text)}" in practical but "${category}" in sport`);
  }
}

// ---------- confusables ----------

groups.forEach((g, i) => {
  const where = `confusables.json groups[${i}]`;
  if (!Array.isArray(g) || g.length < 2) fail(where, 'a group needs at least 2 words');
  if (new Set(g).size !== g.length) fail(where, 'duplicate word inside group');
  for (const w of g) if (!known.has(w)) fail(where, `"${w}" is not in any word list`);
  const inOneList = Object.values(lists).some((ws) => g.filter((w) => ws.some((x) => x.text === w)).length >= 2);
  if (!inOneList) warn(where, `no track list holds 2+ members of [${g.join(', ')}], so it can never be an L5 distractor`);
});

// ---------- levels ----------

const levels = load(path.join(DATA, 'levels.json')) || [];
const EXPECTED_LEVEL_IDS = ['found-F1', 'found-F2', 'found-F3', 'link-L1', 'link-L2', 'link-L3', 'link-L4', 'link-L5', 'link-L6'];
const ids = levels.map((l) => l.id);
if (JSON.stringify(ids) !== JSON.stringify(EXPECTED_LEVEL_IDS)) fail('levels.json', `ids/order must be ${EXPECTED_LEVEL_IDS.join(', ')}; got ${ids.join(', ')}`);
const SCAFFOLD_ORDER = { examples: 0, 'hints-on-request': 1, none: 2 };
const size = (l) => (Array.isArray(l.chainLength) ? l.chainLength[1] : l.chainLength);
let prevLink = null;
for (const l of levels) {
  const where = `levels.json ${l.id}`;
  if (!['foundations', 'link'].includes(l.technique)) fail(where, `unknown technique ${l.technique}`);
  if (!l.title) fail(where, 'missing title');
  const cl = l.chainLength;
  const okLen = Array.isArray(cl)
    ? cl.length === 2 && cl.every((n) => Number.isInteger(n) && n > 0) && cl[0] <= cl[1]
    : Number.isInteger(cl) && cl > 0;
  if (!okLen) fail(where, `bad chainLength ${JSON.stringify(cl)}`);
  if (!['cued', 'ordered', 'forward-backward'].includes(l.recall)) fail(where, `bad recall ${l.recall}`);
  if (!(l.scaffolding in SCAFFOLD_ORDER)) fail(where, `bad scaffolding ${l.scaffolding}`);
  if (typeof l.distractors !== 'boolean') fail(where, 'distractors must be boolean');
  if (l.distractors && l.scaffolding !== 'none') fail(where, 'distractor levels must have no scaffolding');
  if (!(l.speedTargetSecPerItem === null || (typeof l.speedTargetSecPerItem === 'number' && l.speedTargetSecPerItem > 0))) fail(where, 'speedTargetSecPerItem must be null or > 0');
  if (!Number.isInteger(l.minViewMs) || l.minViewMs < 1000 || l.minViewMs > 10000) fail(where, 'minViewMs must be an integer in 1000..10000');
  const gates = JSON.stringify(l.gates);
  if (l.technique === 'foundations' && gates !== '["acquired","retained"]') fail(where, 'foundations use the acquired and retained gates only');
  if (l.technique === 'link' && gates !== '["acquired","retained","fluent"]') fail(where, 'link levels need acquired, retained and fluent gates');
  if (l.technique === 'link') {
    if (prevLink) {
      if (size(l) < size(prevLink)) fail(where, 'chain length must not shrink from the previous level');
      if (SCAFFOLD_ORDER[l.scaffolding] < SCAFFOLD_ORDER[prevLink.scaffolding]) fail(where, 'scaffolding must fade, not return');
    }
    prevLink = l;
  }
}
const l6 = levels.find((l) => l.id === 'link-L6');
if (l6 && l6.speedTargetSecPerItem === null) fail('levels.json link-L6', 'needs a speed target per item');
const l5 = levels.find((l) => l.id === 'link-L5');
if (l5 && !l5.distractors) fail('levels.json link-L5', 'must use look-alike / sound-alike distractors');

// ---------- examples ----------

const ex = load(path.join(DATA, 'examples.json'));
if (ex) {
  checkMeta('examples.json', ex._meta);
  const practical = new Set((lists.practical || []).map((w) => w.text));
  (ex.pairs || []).forEach((p, i) => {
    const where = `examples.json pairs[${i}]`;
    if (!practical.has(p.a)) fail(where, `"${p.a}" is not in the practical list`);
    if (!practical.has(p.b)) fail(where, `"${p.b}" is not in the practical list`);
    checkCopyText(where, p.example);
    if (p.example && p.example.length > 160) fail(where, 'example too long (max 160 chars)');
  });
  for (const [kind, allowed] of [['visualize', ['w']], ['link', ['a', 'b', 'A', 'B']]]) {
    (ex[kind] || []).forEach((t, i) => {
      const where = `examples.json ${kind} template[${i}]`;
      checkCopyText(where, t);
      for (const m of t.matchAll(/\{(\w+)\}/g)) if (!allowed.includes(m[1])) fail(where, `unknown token {${m[1]}}`);
      if (!/\{\w+\}/.test(t)) fail(where, 'template has no tokens');
    });
    if (!ex[kind] || ex[kind].length < 3) fail('examples.json', `need at least 3 ${kind} templates`);
  }
}

// ---------- lessons ----------

const lessons = load(path.join(DATA, 'lessons.json'));
if (lessons) {
  checkMeta('lessons.json', lessons._meta);
  for (const id of LESSON_IDS) {
    const cards = (lessons.lessons || {})[id];
    if (!Array.isArray(cards)) {
      fail('lessons.json', `missing lesson ${id}`);
      continue;
    }
    if (cards.length < 4 || cards.length > 6) fail(`lessons.json ${id}`, `${cards.length} cards (want 4–6)`);
    cards.forEach((c, i) => {
      const where = `lessons.json ${id}[${i}]`;
      checkCopyText(where, c.title, { shaming: true });
      checkCopyText(where, c.body, { shaming: true });
      if (c.title && c.title.length > 40) fail(where, 'title too long (max 40)');
      if (c.body && c.body.length > 280) fail(where, 'body too long for a card (max 280)');
      if (c.okere !== undefined && !OKERE_STATES.includes(c.okere)) fail(where, `unknown okere state "${c.okere}"`);
    });
  }
}

// ---------- copy ----------

const copy = load(path.join(DATA, 'copy.json'));
if (copy) {
  checkMeta('copy.json', copy._meta);
  for (const s of OKERE_STATES) {
    const lines = (copy.reactions || {})[s];
    if (!Array.isArray(lines) || lines.length < 3 || lines.length > 5) fail(`copy.json reactions.${s}`, 'needs 3–5 lines');
    (lines || []).forEach((l, i) => {
      checkCopyText(`copy.json reactions.${s}[${i}]`, l, { shaming: true });
      if (l.length > 100) fail(`copy.json reactions.${s}[${i}]`, 'reaction too long (max 100)');
    });
  }
  for (const k of Object.keys(copy.reactions || {})) if (!OKERE_STATES.includes(k)) fail('copy.json reactions', `unknown state "${k}"`);
  for (const k of NOTIFICATION_KINDS) {
    const lines = (copy.notifications || {})[k];
    if (!Array.isArray(lines) || lines.length < 2) fail(`copy.json notifications.${k}`, 'needs at least 2 lines');
    (lines || []).forEach((l, i) => {
      const where = `copy.json notifications.${k}[${i}]`;
      checkCopyText(where, l, { shaming: true });
      if (l.length > MAX_NOTIFICATION_CHARS) fail(where, `${l.length} chars (max ${MAX_NOTIFICATION_CHARS})`);
    });
  }
}

// ---------- asset manifest ----------

const manifestPath = path.join(ROOT, 'assets', 'manifest.json');
const manifest = load(manifestPath);
if (manifest) {
  const entries = Array.isArray(manifest) ? manifest : manifest.assets;
  if (!Array.isArray(entries)) fail('manifest.json', 'expected an "assets" array');
  const seenIds = new Set();
  (entries || []).forEach((e, i) => {
    const where = `manifest.json [${e.id || i}]`;
    for (const f of MANIFEST_FIELDS) if (!e[f]) fail(where, `missing "${f}"`);
    if (seenIds.has(e.id)) fail(where, 'duplicate id');
    seenIds.add(e.id);
    if (e.license && !PERMITTED_LICENSES.has(e.license)) fail(where, `license "${e.license}" not permitted`);
    if (LICENSE_ONLY_IF_PLACEHOLDER.has(e.license) && e.status !== 'placeholder') fail(where, `${e.license} assets are allowed only as placeholders`);
    if (e.path && !fs.existsSync(path.join(ROOT, e.path))) fail(where, `path "${e.path}" does not exist`);
  });
  // every content data file must be in the manifest
  for (const f of fs.readdirSync(DATA).filter((f) => f.endsWith('.json'))) {
    const rel = `src/content/data/${f}`;
    if (!(entries || []).some((e) => e.path === rel)) fail('manifest.json', `no entry for ${rel}`);
  }
}

// ---------- report ----------

for (const w of warnings) console.warn(`warn  ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`FAIL  ${e}`);
  console.error(`\nContent validation failed: ${errors.length} error(s), ${warnings.length} warning(s).`);
  process.exit(1);
}
const counts = Object.entries(lists).map(([t, w]) => `${t} ${w.length}`).join(', ');
console.log(`Content validation passed (${counts} words; ${groups.length} confusable groups; ${levels.length} levels; ${warnings.length} warning(s)).`);

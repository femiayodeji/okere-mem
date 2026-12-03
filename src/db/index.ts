// Local persistence (expo-sqlite, synchronous API). Small JSON rows per entity;
// the data set is tiny, so sync reads at startup keep app-open-to-drill fast.
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import type {
  AttemptResult,
  DifficultyState,
  GateProgress,
  Settings,
  Stash,
  StreakState,
  TrackId,
} from '@/engine';

let db: SQLiteDatabase | null = null;

const SCHEMA = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS streak (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS gate_progress (level_id TEXT NOT NULL, track TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY (level_id, track));
CREATE TABLE IF NOT EXISTS stashes (id TEXT PRIMARY KEY NOT NULL, json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level_id TEXT NOT NULL, track TEXT NOT NULL, kind TEXT NOT NULL,
  accuracy REAL NOT NULL, local_date TEXT NOT NULL, created_at TEXT NOT NULL, json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS difficulty (key TEXT PRIMARY KEY NOT NULL, json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS acorns (id INTEGER PRIMARY KEY CHECK (id = 1), total INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS baseline (id INTEGER PRIMARY KEY CHECK (id = 1), accuracy REAL NOT NULL, taken_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
`;

export function getDb(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync('okere.db');
    db.execSync(SCHEMA);
  }
  return db;
}

type JsonRow = { json: string };
const parse = <T>(row: JsonRow | null): T | null => (row ? (JSON.parse(row.json) as T) : null);

// ---------- singletons ----------
export function loadSettings(): Settings | null {
  return parse<Settings>(getDb().getFirstSync<JsonRow>('SELECT json FROM settings WHERE id = 1'));
}
export function saveSettings(s: Settings): void {
  getDb().runSync('INSERT OR REPLACE INTO settings (id, json) VALUES (1, ?)', JSON.stringify(s));
}
export function loadStreak(): StreakState | null {
  return parse<StreakState>(getDb().getFirstSync<JsonRow>('SELECT json FROM streak WHERE id = 1'));
}
export function saveStreak(s: StreakState): void {
  getDb().runSync('INSERT OR REPLACE INTO streak (id, json) VALUES (1, ?)', JSON.stringify(s));
}
export function loadAcorns(): number {
  return getDb().getFirstSync<{ total: number }>('SELECT total FROM acorns WHERE id = 1')?.total ?? 0;
}
export function saveAcorns(total: number): void {
  getDb().runSync('INSERT OR REPLACE INTO acorns (id, total) VALUES (1, ?)', total);
}
export type Baseline = { accuracy: number; takenAt: string };
export function loadBaseline(): Baseline | null {
  const r = getDb().getFirstSync<{ accuracy: number; taken_at: string }>(
    'SELECT accuracy, taken_at FROM baseline WHERE id = 1',
  );
  return r ? { accuracy: r.accuracy, takenAt: r.taken_at } : null;
}
export function saveBaseline(b: Baseline): void {
  getDb().runSync('INSERT OR REPLACE INTO baseline (id, accuracy, taken_at) VALUES (1, ?, ?)', b.accuracy, b.takenAt);
}

// ---------- meta (small flags) ----------
export function loadMeta(): Record<string, string> {
  const rows = getDb().getAllSync<{ key: string; value: string }>('SELECT key, value FROM meta');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
export function saveMeta(key: string, value: string): void {
  getDb().runSync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', key, value);
}

// ---------- collections ----------
export function loadGateProgress(): GateProgress[] {
  return getDb().getAllSync<JsonRow>('SELECT json FROM gate_progress').map((r) => JSON.parse(r.json));
}
export function saveGateProgress(gp: GateProgress): void {
  getDb().runSync(
    'INSERT OR REPLACE INTO gate_progress (level_id, track, json) VALUES (?, ?, ?)',
    gp.levelId,
    gp.track,
    JSON.stringify(gp),
  );
}
export function loadStashes(): Stash[] {
  return getDb().getAllSync<JsonRow>('SELECT json FROM stashes').map((r) => JSON.parse(r.json));
}
export function saveStash(s: Stash): void {
  getDb().runSync('INSERT OR REPLACE INTO stashes (id, json) VALUES (?, ?)', s.id, JSON.stringify(s));
}
export function loadDifficulty(): DifficultyState[] {
  return getDb().getAllSync<JsonRow>('SELECT json FROM difficulty').map((r) => JSON.parse(r.json));
}
export function saveDifficulty(d: DifficultyState): void {
  getDb().runSync('INSERT OR REPLACE INTO difficulty (key, json) VALUES (?, ?)', d.key, JSON.stringify(d));
}

export type AttemptKind = 'gate-acquired' | 'gate-retained' | 'gate-fluent' | 'review' | 'practice' | 'baseline';
export type AttemptRow = {
  levelId: string;
  track: TrackId;
  kind: AttemptKind;
  accuracy: number;
  localDate: string;
  createdAt: string;
};
export function insertAttempt(row: AttemptRow, result: AttemptResult): void {
  getDb().runSync(
    'INSERT INTO attempts (level_id, track, kind, accuracy, local_date, created_at, json) VALUES (?, ?, ?, ?, ?, ?, ?)',
    row.levelId,
    row.track,
    row.kind,
    row.accuracy,
    row.localDate,
    row.createdAt,
    JSON.stringify(result),
  );
}
export function recentAttempts(limit = 50): AttemptRow[] {
  return getDb()
    .getAllSync<{
      level_id: string;
      track: TrackId;
      kind: AttemptKind;
      accuracy: number;
      local_date: string;
      created_at: string;
    }>('SELECT level_id, track, kind, accuracy, local_date, created_at FROM attempts ORDER BY id DESC LIMIT ?', limit)
    .map((r) => ({
      levelId: r.level_id,
      track: r.track,
      kind: r.kind,
      accuracy: r.accuracy,
      localDate: r.local_date,
      createdAt: r.created_at,
    }));
}

/** Wipes progress. Settings (incl. onboarding) are kept. */
export function resetProgress(): void {
  getDb().execSync(`
    DELETE FROM streak; DELETE FROM gate_progress; DELETE FROM stashes; DELETE FROM attempts;
    DELETE FROM difficulty; DELETE FROM acorns; DELETE FROM baseline; DELETE FROM meta;
  `);
}

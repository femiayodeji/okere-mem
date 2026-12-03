// App state: hydrated synchronously from SQLite, written through on every change.
import { create } from 'zustand';
import {
  completeDay,
  initialGateProgress,
  initialStreak,
  passedGateCount,
  toLocalDate,
  type AttemptResult,
  type DifficultyState,
  type GateProgress,
  type Settings,
  type Stash,
  type StreakState,
  type TrackId,
} from '@/engine';
import { LEVELS } from '@/content';
import * as db from '@/db';
import { clock } from './runtime';

export const DEFAULT_SETTINGS: Settings = {
  successTarget: 0.8,
  sound: true,
  haptics: true,
  reduceMotion: false,
  reminders: { morning: null, evening: '20:00' },
  onboarded: false,
};

type AppState = {
  hydrated: boolean;
  settings: Settings;
  streak: StreakState;
  progress: GateProgress[];
  stashes: Stash[];
  difficulty: Record<string, DifficultyState>;
  acorns: number;
  baseline: db.Baseline | null;
  meta: Record<string, string>;
  attempts: db.AttemptRow[];

  hydrate(): void;
  updateSettings(patch: Partial<Settings>): void;
  addAcorns(n: number): void;
  setGate(gp: GateProgress): void;
  upsertStash(s: Stash): void;
  setDifficulty(d: DifficultyState): void;
  recordAttempt(levelId: string, track: TrackId, kind: db.AttemptKind, result: AttemptResult): void;
  setBaseline(accuracy: number): void;
  completeToday(): void;
  setMeta(key: string, value: string): void;
  skipFoundations(): void;
  resetProgress(): void;
};

export const useApp = create<AppState>()((set, get) => ({
  hydrated: false,
  settings: DEFAULT_SETTINGS,
  streak: initialStreak(),
  progress: [],
  stashes: [],
  difficulty: {},
  acorns: 0,
  baseline: null,
  meta: {},
  attempts: [],

  hydrate() {
    const settings = { ...DEFAULT_SETTINGS, ...(db.loadSettings() ?? {}) };
    set({
      hydrated: true,
      settings,
      streak: db.loadStreak() ?? initialStreak(),
      progress: db.loadGateProgress(),
      stashes: db.loadStashes(),
      difficulty: Object.fromEntries(db.loadDifficulty().map((d) => [d.key, d])),
      acorns: db.loadAcorns(),
      baseline: db.loadBaseline(),
      meta: db.loadMeta(),
      attempts: db.recentAttempts(),
    });
  },

  updateSettings(patch) {
    const settings = { ...get().settings, ...patch };
    db.saveSettings(settings);
    set({ settings });
  },

  addAcorns(n) {
    if (n <= 0) return;
    const acorns = get().acorns + n;
    db.saveAcorns(acorns);
    set({ acorns });
  },

  setGate(gp) {
    db.saveGateProgress(gp);
    const rest = get().progress.filter((p) => !(p.levelId === gp.levelId && p.track === gp.track));
    set({ progress: [...rest, gp] });
  },

  upsertStash(s) {
    db.saveStash(s);
    set({ stashes: [...get().stashes.filter((x) => x.id !== s.id), s] });
  },

  setDifficulty(d) {
    db.saveDifficulty(d);
    set({ difficulty: { ...get().difficulty, [d.key]: d } });
  },

  recordAttempt(levelId, track, kind, result) {
    const now = clock.now();
    const row: db.AttemptRow = {
      levelId,
      track,
      kind,
      accuracy: result.accuracy,
      localDate: toLocalDate(now),
      createdAt: now.toISOString(),
    };
    db.insertAttempt(row, result);
    set({ attempts: [row, ...get().attempts].slice(0, 50) });
  },

  setBaseline(accuracy) {
    const b = { accuracy, takenAt: clock.now().toISOString() };
    db.saveBaseline(b);
    set({ baseline: b });
  },

  completeToday() {
    const streak = completeDay(get().streak, toLocalDate(clock.now()));
    db.saveStreak(streak);
    set({ streak });
  },

  setMeta(key, value) {
    db.saveMeta(key, value);
    set({ meta: { ...get().meta, [key]: value } });
  },

  /** Baseline at the success target lets the player skip Foundations (CLAUDE.md). */
  skipFoundations() {
    const now = clock.now();
    for (const level of LEVELS.filter((l) => l.technique === 'foundations')) {
      for (const track of ['practical', 'sport'] as TrackId[]) {
        get().setGate({
          ...initialGateProgress(level.id, track),
          acquired: 'passed',
          retained: 'passed',
          acquiredAt: now.toISOString(),
          acquiredDate: toLocalDate(now),
        });
      }
    }
    get().setMeta('foundationsSkipped', '1');
  },

  resetProgress() {
    db.resetProgress();
    set({
      streak: initialStreak(),
      progress: [],
      stashes: [],
      difficulty: {},
      acorns: 0,
      baseline: null,
      meta: {},
      attempts: [],
    });
  },
}));

export function gateFor(progress: GateProgress[], levelId: string, track: TrackId): GateProgress {
  return progress.find((p) => p.levelId === levelId && p.track === track) ?? initialGateProgress(levelId, track);
}

export function totalPassedGates(progress: GateProgress[]): number {
  return passedGateCount(progress);
}

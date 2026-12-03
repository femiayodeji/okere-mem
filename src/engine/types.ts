// Shared contracts for the Okere engine. Pure types only — no I/O, no UI.
// Engine, content and feature modules all build against these.

/** Local calendar date, 'YYYY-MM-DD', computed in the user's current timezone. */
export type LocalDate = string;

/** Injected clock/RNG so engine code stays deterministic. */
export interface Clock {
  now(): Date;
}
export type Rng = () => number; // [0, 1)

export type TrackId = 'practical' | 'sport';
export type TechniqueId = 'foundations' | 'link';
export type GateId = 'acquired' | 'retained' | 'fluent';
export type GateStatus = 'locked' | 'pending' | 'passed';

export interface Settings {
  successTarget: number; // 0.70–1.00, default 0.80
  sound: boolean;
  haptics: boolean;
  reduceMotion: boolean;
  reminders: { morning: string | null; evening: string | null }; // 'HH:MM' or null
  onboarded: boolean;
}

// ---------- Streak ----------
export interface StreakState {
  count: number;
  lastCompletedDate: LocalDate | null;
  best: number;
}
export interface StreakView {
  count: number;
  completedToday: boolean;
  /** consecutive missed days currently being bridged by grace (0, 1 or 2) */
  graceDaysUsed: number;
  /** true when tomorrow's miss would reset the streak */
  lastGraceDay: boolean;
}

// ---------- Content / levels (data, not code) ----------
export type RecallMode = 'cued' | 'ordered' | 'forward-backward';
export interface LevelDef {
  id: string; // e.g. 'link-L1', 'found-F1'
  technique: TechniqueId;
  title: string;
  chainLength: number | [number, number];
  recall: RecallMode;
  scaffolding: 'examples' | 'hints-on-request' | 'none';
  distractors: boolean; // look-alike / sound-alike
  speedTargetSecPerItem: number | null;
  gates: GateId[]; // Foundations: ['acquired','retained']
  minViewMs: number;
}

export interface Item {
  id: string;
  text: string;
  example?: string; // example link/image prompt shown when scaffolding allows
}

// ---------- Attempts / scoring ----------
export type ErrorType = 'order' | 'confusion' | 'omission';
export interface ItemResult {
  index: number; // expected position
  expected: string;
  given: string | null;
  correct: boolean;
  error: ErrorType | null;
}
export interface AttemptResult {
  accuracy: number; // 0..1
  items: ItemResult[];
  errorCounts: Record<ErrorType, number>;
  durationMs: number;
  avgSecPerItem: number;
}

// ---------- Gates ----------
export interface GateProgress {
  levelId: string;
  track: TrackId;
  acquired: GateStatus;
  retained: GateStatus;
  fluent: GateStatus;
  acquiredAt: string | null; // ISO timestamp
  acquiredDate: LocalDate | null;
  /** Added by engine: last gate attempt that failed (drives 'remediate' practice). Cleared on pass. */
  lastFailedGate?: GateId | null;
}

// ---------- Spaced review ----------
export interface Stash {
  id: string;
  levelId: string;
  track: TrackId;
  items: Item[];
  createdAt: string; // ISO
  dueAt: string; // ISO
  intervalDays: number;
  lastQuality: number | null; // 0..1 accuracy at last recall
  reviews: number;
}
export interface Scheduler {
  /** First schedule after learning; due >= 24h later. */
  initial(learnedAt: Date): { dueAt: Date; intervalDays: number };
  /** Next schedule from recall quality (0..1) relative to success target. */
  next(stash: Pick<Stash, 'intervalDays' | 'reviews'>, quality: number, successTarget: number, reviewedAt: Date): { dueAt: Date; intervalDays: number };
}
export type Freshness = 'fresh' | 'due' | 'dusty';

// ---------- Adaptive ----------
export interface DifficultyState {
  key: string; // `${technique}:${track}`
  itemCount: number;
  secPerItem: number;
  distractorSimilarity: number; // 0..1
  recallDelaySec: number;
  successStreak: number;
  missStreak: number;
  recentErrors: Record<ErrorType, number>;
}

// ---------- Session ----------
export interface PracticeTask {
  kind: 'learn' | 'fluent' | 'remediate' | 'practice';
  levelId: string;
  track: TrackId;
}
export interface SessionPlan {
  review: Stash[];
  practice: PracticeTask;
}

// ---------- Content-facing ----------
export type OkereState =
  | 'idle' | 'curious' | 'happy' | 'encourage' | 'proud'
  | 'sleepy' | 'thinking' | 'oops' | 'levelup' | 'dusty';
export interface LessonCard {
  title: string;
  body: string;
  okere?: OkereState;
}

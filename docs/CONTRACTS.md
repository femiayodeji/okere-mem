# Module contracts (Link slice v1)

Three modules are built in parallel. Types live in `src/engine/types.ts` (shared; change only by adding fields).
Import with the `@/` alias (`@/engine`, `@/content`). Each module exports everything from its `index.ts`.

## `@/engine` — pure TS, no I/O, no React, clock/RNG injected. Owner: engine agent.

```ts
// dates
toLocalDate(d: Date): LocalDate                       // uses the Date's local timezone
daysBetween(a: LocalDate, b: LocalDate): number       // calendar days b - a, DST-safe
// streak (grace: survives up to 2 consecutive missed days; 3rd missed day -> 0)
initialStreak(): StreakState
completeDay(s: StreakState, today: LocalDate): StreakState   // idempotent per date
viewStreak(s: StreakState, today: LocalDate): StreakView      // count is 0 if already broken
// scoring — an item is correct only in the correct position
scoreRecall(expected: string[], given: (string | null)[], durationMs: number, confusables?: Record<string, string[]>): AttemptResult
// error types: omission (null/blank), order (word is in the list, wrong place), confusion (not in list / look-alike)
// gates
initialGateProgress(levelId: string, track: TrackId): GateProgress   // acquired 'pending', others 'locked'
applyAcquired(gp, result: AttemptResult, successTarget: number, now: Date): GateProgress // pass -> retained 'pending'
applyRetained(gp, result, successTarget, now): GateProgress   // only counts if now >= acquiredAt + 24h; pass -> fluent 'pending' (if level has fluent gate)
applyFluent(gp, result, level: LevelDef, successTarget, now): GateProgress // needs different local date than acquiredDate AND avgSecPerItem <= speed target (default target when null: level.minViewMs/1000*2)
isLevelMastered(gp: GateProgress, level: LevelDef): boolean
missedItems(result: AttemptResult): ItemResult[]   // for targeted remediation
// scheduler (ladder 1,2,4,8,16,32 days, adjusted by quality vs target), behind the Scheduler interface
ladderScheduler: Scheduler
freshness(stash: Stash, now: Date): Freshness   // fresh: not due; due: due today/overdue <= 2 days; dusty: overdue > 2 days
isDue(stash: Stash, now: Date): boolean
// adaptive (practice drills only; gate tests use fixed difficulty)
initialDifficulty(key: string, level: LevelDef): DifficultyState
updateDifficulty(d: DifficultyState, result: AttemptResult, successTarget: number): DifficultyState // step up after 2 consecutive successes, down after 2 misses
drillFocus(d: DifficultyState): ErrorType | null   // dominant recent error type
// progression / session planning
nextLevel(progress: GateProgress[], levels: LevelDef[], track: TrackId): LevelDef | null // first level not mastered whose predecessor is mastered
planSession(input: { stashes: Stash[]; progress: GateProgress[]; levels: LevelDef[]; track: TrackId; now: Date }): SessionPlan
//   SessionPlan = { review: Stash[]; practice: PracticeTask }
//   PracticeTask = { kind: 'learn' | 'fluent' | 'remediate' | 'practice'; levelId: string; track: TrackId }
//   'fluent' when a level's fluent gate is pending and today != acquiredDate
// rewards
acornsFor(result: AttemptResult, isReview: boolean): number   // earned by successful retrieval only (correct items)
rankFor(passedGateCount: number): { id: string; title: string; next: number | null }  // beginner ... grandmaster
```

## `@/content` — data + generators. Owner: content agent.

```ts
LEVELS: LevelDef[]                // F1, F2, F3, then link-L1..L6, in order (data in levels.json)
getLevel(id: string): LevelDef
generateItems(level: LevelDef, track: TrackId, rng: Rng, opts?: { count?: number; distractorSimilarity?: number }): Item[]
generatePairs(rng: Rng, n: number, withExamples: boolean): { a: Item; b: Item; example?: string }[] // L1, F2
generateDigits(rng: Rng, n: number): string        // F3
chunkDigits(digits: string, size?: number): string[]
generateArithmetic(rng: Rng, n: number): { prompt: string; answer: number }[] // distraction task
confusablesFor(words: string[]): Record<string, string[]> // look-alike / sound-alike map for error classification
LESSONS: Record<'F1' | 'F2' | 'F3' | 'link-intro', LessonCard[]>   // LessonCard = { title: string; body: string; okere?: OkereState }
COPY: { reactions: Record<OkereState, string[]>; notifications: { evening: string[]; morning: string[]; missed: string[]; lastGrace: string[] } }
type OkereState = 'idle'|'curious'|'happy'|'encourage'|'proud'|'sleepy'|'thinking'|'oops'|'levelup'|'dusty'
```
Practical track items: concrete, picturable nouns. Sport track (link method): "random words" discipline — broader concrete list, used under speed pressure.

## App (`src/app`, `src/features`, `src/ui`, `src/db`) — Owner: app agent.
Expo Router screens, Zustand stores, SQLite persistence (expo-sqlite), local notifications, theme, placeholder Okere sprites, Reanimated animations, haptics, sound toggle.

# Okere — Memory Training Game

Okere ("squirrel" in Yoruba) is a daily-play mobile game that teaches and trains the world's memory techniques, from beginner to master. A squirrel that stashes thousands of nuts and finds them again is the central metaphor: **stash = memorize, retrieve = recall, dusty stash = fading memory.**

The game must be fun and addictive, but the core is real skill: players learn real techniques, prove mastery, and keep it over time.

## Status and scope

- Personal-use first. Public release possible later. Do not build for scale, accounts or leaderboards in v1.
- React Native, Android first. Keep code iOS-compatible (no Android-only APIs without a wrapper).
- Offline-first. No backend in v1. All content is game-generated (no user-supplied material, no runtime LLM calls).
- Part of the same family as Oso and Owiwi (squirrel-themed, personal apps). Keep branding consistent and minimal.

## Audience and tone

- **Audience:** teens (13+) and adults. Not designed for young children. Solo play, not competitive.
- **Voice:** playful, warm and encouraging. Adults under stress enjoy fun, so lean into it. Never talk down to the player, never shame them. Okere is a witty, affectionate guide.
- **Design style:** simple, minimalistic and non-distracting, with one clear primary action per screen. The cute mascot appears at key moments and does not crowd every screen.
- **No third-party services:** no Firebase, analytics, ads or accounts. Local-only state and local notifications.

## Decisions already made (do not re-open or re-add)

- **No daily challenge.** No bonus chests or variable-reward mechanics.
- **No "easier last drill".** Difficulty follows the success target only.
- **No leaderboards or social features in v1.**
- **No loss mechanics.** Neglected stashes get "dusty" visually; nothing is taken away.
- **No pay-to-keep-streak.** The grace is automatic.
- **Game-generated content only.**
- When unsure whether something is in scope, ask. Do not add features that are not in this file.

## Core loop

### Daily session (about 10–15 min)
1. **Review:** stashes that are due for spaced review.
2. **Practice:** a lesson or drill on the player's current technique.

Finishing both completes the day. If nothing is due for review (for example day one), Practice alone completes the day. Time from app open to first drill must be under about 60 seconds.

### Streak
- Increments once per completed day.
- **Grace:** the streak survives up to 2 consecutive missed days. A third consecutive missed day resets it to 0.
- Missed grace days do not add to the streak count. Show a clear grace-day indicator.
- Compute everything from the **user's local calendar dates**, not 24-hour windows. Handle timezone changes and DST. Unit test the edge cases.

### Mastery gates (no progression without mastery)
Each level has three gates, all required before the next level or technique unlocks:

| Gate | When | What |
|---|---|---|
| **Acquired** | End of the Practice session right after learning | Fixed-difficulty test at the level's size |
| **Retained** | In Review at least 24h later | Recall with no re-study |
| **Fluent** | A later Practice session, on a different day | Same material under a speed target |

- Pass mark = the player's **success target**.
- On failure, give **targeted remediation** on the items missed. Do not force a full repeat of the level.
- The gates sit inside Review and Practice, so no extra session types exist.

### Success target (the one difficulty setting)
- Range **70–100%**, default **80%**, configurable in Settings.
- It controls the gate pass mark and the adaptive target. Practice drills adapt so the player succeeds about at this rate. Gate tests use fixed difficulty.

## Adaptive engine (three layers)

1. **Difficulty:** per technique and track, tune item count, seconds per item, distractor similarity and recall delay toward the success target. Step up after consecutive successes, step down after a miss streak.
2. **Error-aware drills:** classify errors (order errors, confusion between similar items, omissions) and generate more of the matching drill.
3. **Spaced review:** each stash (a memorized unit) gets its own review schedule from recall quality.
   - Start with a simple interval ladder (1, 2, 4, 8, 16, 32 days), adjusted by recall score.
   - Keep the scheduler behind an interface so it can be replaced with an FSRS-style algorithm later.
   - The first review must be at least 24h after learning, and doubles as the Retained gate.

## Two tracks, one skill tree

Every technique is practiced in both tracks. Mastery is tracked per technique and track.

- **Practical:** lists, steps, vocabulary, facts, names and faces, speeches.
- **Sport:** numbers, words, cards, binary, speed-oriented drills.

### Skill tree (order is a design choice, not proven curriculum — tune by playing)
1. Foundations: visualization, association, chunking
2. **Link / story method** (build first)
3. Peg systems (rhyme and shape pegs)
4. Major system (numbers to sounds to words)
5. Memory palace (method of loci)
6. PAO / Dominic (person-action-object)
7. Specializations: names and faces, numbers, card decks, speeches, text and poetry

### Baseline and honesty
- A baseline test (no technique) at the start, so the player can see their lift later.
- The game cannot verify imagination. It verifies **outcomes**: ordered recall, cued recall and speed, and it enforces structure (for example, placing items along a route).
- **Do not claim general memory improvement** in UI copy. Evidence supports gains in the trained techniques and material, and transfer to general memory is weak. Use honest copy such as "get faster at the techniques you train."

## First slice to build: Link method, end to end

Build the daily loop, streak, gates, adaptive engine, spaced review and settings around this one technique first. Add other techniques later as data and drill modules.

### Drill structure
1. **Encode:** items appear one at a time. Player links each to the next with an absurd, vivid image. A "pictured it" tap is required, with a minimum viewing time.
2. **Distraction:** a short task (10–20s, such as simple arithmetic) to block rehearsal.
3. **Recall:** cued ("what came after X?") and ordered recall.
4. **Feedback:** per-item results, error type, retry on misses.

Scoring: an item is correct if recalled in the correct position. Accuracy = correct items / total items.

### Levels

| Level | Chain | Notes |
|---|---|---|
| L1 | 5 pairs | Cued recall. Example links shown. |
| L2 | 5-item chain | Ordered recall. Example links shown. |
| L3 | 8-item chain | Hints only on request. |
| L4 | 12-item chain | Forward and backward recall. |
| L5 | 15–20-item chain | No hints. Look-alike and sound-alike distractors. |
| L6 | 20-item chain | Speed target per item. |

**Scaffolding fades:** example images and links appear in L1–L2, hints on request in L3–L4, none from L5. The player's own image creation is the training, so do not over-supply pictures.

### Foundations (Level F, before L1)

Three short lessons (about 2 minutes each, swipeable cards, one mini-drill each). Agents write the final copy in the tone rules above. The owner reviews it before it ships.

| Lesson | Teaches | Mini-drill |
|---|---|---|
| F1 Visualization | Make a vivid image of a concrete word using senses, size, motion and exaggeration | See 5 concrete words, picture each, recall after a short distraction |
| F2 Association | Link two unrelated things with an absurd action | 5 pairs, cued recall, with example links shown |
| F3 Chunking | Group digits or items into meaningful chunks | Recall a 12-digit number unchunked, then chunked, and show the lift |

- Foundations uses the **Acquired and Retained gates only** (no Fluent gate, since speed doesn't matter for primers). Its small-size test uses the same success target.
- Passing Foundations unlocks L1. A player may skip Foundations after passing the baseline test at the success target.

## Gamification (supports learning, never replaces it)

- **Stash:** a visible store that grows as the player masters things. Its state reflects retention. Dusty means due or fading.
- **Acorns:** earned by successful **retrieval**, not just by practicing. Spent on cosmetics for the squirrel and stash.
- **Streak flame:** with a visible grace indicator.
- **Daily goal ring:** a small, visible target that is easy to finish.
- **Ranks:** beginner to grandmaster, tied to gate progress.
- **Okere reactions:** squirrel responds to streaks, misses and level-ups.
- **Animations (simple, Duolingo-like):** pop and sound on correct recall, combo meter, gate-unlock moment, stash filling, streak flame. Micro-interactions about 150–300ms, celebrations about 600–900ms, spring easing, haptics. Respect reduce-motion and sound toggles.

## Content and asset rules

### Learning content (generated by scripts, validated by scripts)
- Use concrete, easily picturable words, not abstract ones. Prefer published concreteness and imageability ratings; **check each dataset's license before use**.
- Avoid near-duplicates and sound-alike or look-alike items within one chain, except in levels that deliberately use them as distractors.
- Include names and faces that reflect real life, with Yoruba, Igbo and Hausa names alongside global ones.
- Build tools in `/tools/validate-content`. Agents generate content, scripts verify it. A content batch is not accepted until validation passes.
- Palaces: ship a few template palaces. Later, allow palaces built from places the player knows (designed in the palace module).

### Game assets
- **Okere (squirrel):** the signature asset. See "Brand and art direction" below for the approved look and states.
- **Animations:** build pops, bounces and flames in code with Reanimated. Do not depend on external animation files for v1.
- **Icons, sounds, fonts:** only CC0, CC-BY or self-made. Keep sources and licenses recorded.
- **Manifest:** `/assets/manifest.json` with an entry per asset: `id`, `type`, `purpose`, `source`, `license`, `status`. Agents must update it and may only add assets with a permitted license. Never invent a source.
- **Human review gate:** the owner approves style anchors (Okere, palette, first content batches) before bulk generation. Agents cannot reliably judge visual quality.

## UX: screens and navigation (proposed, adjust in design)

**Principles:** minimal and calm, one primary action per screen, large tap targets, lessons and feedback as **swipeable cards**, Okere reacts at key moments only, fully offline.

**Navigation:** bottom tabs: **Home**, **Skills**, **Stash**, **Settings**. Session and drill screens are full-screen flows with no tab bar.

| Screen | Purpose |
|---|---|
| Onboarding | Meet Okere, set the success target (default 80%), set reminder times, take the baseline test (skippable, can be done later) |
| Home | Okere state, streak flame with grace indicator, daily goal ring, acorn count, one big "Start today's session" button |
| Session | Review then Practice as a linear flow with a progress bar |
| Lesson | Short swipeable cards teaching a technique |
| Drill | Encode, distraction, recall and feedback, one task per screen |
| Results | Accuracy, per-item results, gate status, acorns earned, Okere reaction |
| Skills | Skill tree: techniques, levels, and three gate badges per level (Acquired, Retained, Fluent), plus lift versus baseline |
| Stash | The player's stashes with freshness (fresh or dusty) and next review date |
| Settings | Success target (70–100%), reminder times, sound, haptics, reduce motion, reset progress |

### Reminders (local notifications only)
- The player sets a morning and/or evening time. Default: one evening reminder.
- A streak nudge when a day was missed. A stronger one on the last grace day, before the streak would reset.
- Voice: dramatic, funny and affectionate, in Okere's character. Never guilt-tripping or shaming. At most 2 notifications a day.

## Brand and art direction (approved by the owner)

Reference files (owner-generated; record tool and date in the manifest): `/assets/brand/okere-brand-sheet.png` (app icon, logo, 10 Okere states) and `/assets/brand/okere-palette.jpg` (palette and tagline). Treat them as the style source of truth.

- **Tagline:** "Train Your Memory. Have Fun." Supporting line: "A fun memory training game, powered by the little squirrel's big stash."
- **Logo:** rounded, bold wordmark in navy, with a golden acorn forming the "O" and small yellow spark lines. **App icon:** Okere on a royal-blue rounded square.
- **Style:** friendly, rounded, soft-shaded cartoon. Big expressive eyes, cream face and belly, big bushy tail, small acorn motif. Warm and encouraging, never childish-noisy.
- **Palette** (sampled from the palette image, approximate, so confirm against the source):

| Role | Hex |
|---|---|
| Okere orange | `#CD4A06` |
| Cream | `#F9D8B0` |
| Navy (text, logo) | `#003B5D` |
| Green (success) | `#4D8E3C` |
| Light blue | `#77B1DF` |
| Acorn gold (accent, sparks) | take from the logo |
| Background | near-white `#FBFCFE` |

- **Typography:** rounded, friendly sans-serif in the spirit of the logo. Use an open-licensed font (Nunito is a good default) and record it in the manifest.

### Okere states and where they appear (suggested mapping, adjust in design)

| State | Used for |
|---|---|
| Idle (holding an acorn) | Home, default |
| Curious | Start of a lesson, new technique intro |
| Happy | Correct recall |
| Encourage (thumbs up, backpack) | After a miss or failed gate |
| Proud (crown) | Gate passed, streak milestones |
| Sleepy | Reminders, grace-day in use |
| Stuck / Thinking | Hints, waiting during recall |
| Oops / Miss | Wrong answer |
| Level Up (cape, arms up) | Level complete, gate unlock |
| Dusty Stash | Stashes due or fading in Review |

### Turning the reference art into production art
- The brand sheet is a flat image. It cannot be animated as is. Production needs each state as **separate layers or clean vector/sprites** (body, tail, head, eyes, mouth, arms, props) so code can animate blinks, bounces and expression swaps.
- This step needs a human (the owner or a designer). Agents must not auto-trace or redraw the character, because that will drift off-model. Agents may build the animation system against placeholder sprites and swap in the final art later.
- Keep the same character across all states (same proportions, colors, tail shape). Anything new must match the brand sheet.
- **Interim art (owner-approved 2026-12-03):** the 10 state sprites, app icon, logo and splash are cropped straight from the brand sheet by `tools/brand/extract.py` (crop + background removal, no redrawing). They animate as whole sprites (bob, breathe, tilt, hop, shake). Replace with layered art when it exists.

## Technical defaults (change if you prefer, but record the decision here)

- Expo + TypeScript (React Native), Expo Router for navigation
- Reanimated for animation, haptics via the platform API
- Local storage: SQLite. Local notifications for reminders
- State: lightweight store (for example Zustand)
- Tests: Jest

### Suggested structure
```
/src/engine     pure TypeScript: streak, gates, scheduler, adaptive, scoring (no UI, no I/O)
/src/content    generators, word lists, name lists
/src/features   daily, review, practice, stash, settings
/src/ui         components, theme, animation primitives
/assets         art, sound, manifest.json
/tools          content validation, asset checks
```

### Engineering rules
- Keep `/src/engine` pure and deterministic (inject the clock and RNG). **Unit test** streak and grace, gate transitions, scheduler intervals and adaptive stepping.
- Content definitions and level tables are data, not code, so new techniques are added without rewriting the engine.
- Plan before large changes. Keep commits small. Do not add features that are not in this file.

## Data model (conceptual)

`Technique` → `Level` → `GateProgress (acquired | retained | fluent)` · `Stash` (id, content set, schedule, last recall quality) · `Attempt` (items, errors by type, time) · `StreakState` · `Settings (successTarget 70–100, sound, haptics, reminders)`.

## Open questions

- Who produces the layered or vector production art for the 10 Okere states
- Final copy and examples for the Foundations lessons (outline is defined above)
- Final screen layouts and visual design (the screen list above is the proposal)
- Final spaced-repetition algorithm (interval ladder first, FSRS later)
- Palace module design (template palaces, then player-built)
- What to build for the Major system and later techniques, after the link slice works

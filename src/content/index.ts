// @/content — game-generated learning content (data + pure generators). See docs/CONTRACTS.md.
//
// OWNER REVIEW REQUIRED: all lesson copy, Okere reaction lines, notification lines and example
// link images in ./data/*.json are DRAFTS written by an agent. The owner must review them before
// shipping (CLAUDE.md: "Agents write the final copy ... The owner reviews it before it ships").
// Run `node tools/validate-content/run.js` after any content change.
import type { LessonCard, LevelDef, OkereState } from '../engine/types';
import levelsData from './data/levels.json';
import lessonsData from './data/lessons.json';
import copyData from './data/copy.json';

export type { OkereState, LessonCard } from '../engine/types';

export const LEVELS: LevelDef[] = levelsData as unknown as LevelDef[];

export function getLevel(id: string): LevelDef {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown level id: ${id}`);
  return level;
}

export type LessonId = 'F1' | 'F2' | 'F3' | 'link-intro';
export const LESSONS: Record<LessonId, LessonCard[]> = lessonsData.lessons as Record<LessonId, LessonCard[]>;

export interface Copy {
  reactions: Record<OkereState, string[]>;
  notifications: { evening: string[]; morning: string[]; missed: string[]; lastGrace: string[] };
}
export const COPY: Copy = {
  reactions: copyData.reactions as Record<OkereState, string[]>,
  notifications: copyData.notifications,
};

export {
  generateItems,
  generatePairs,
  generateDigits,
  chunkDigits,
  generateArithmetic,
  confusablesFor,
  levelSize,
  withArticle,
  DEFAULT_DISTRACTOR_SIMILARITY,
  ARITHMETIC_SEC_PER_PROBLEM,
} from './generators';
export { WORDS, wordsFor, slug, CONFUSABLE_GROUPS } from './words';
export type { WordEntry } from './words';

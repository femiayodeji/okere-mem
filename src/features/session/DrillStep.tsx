import { useMemo, useState } from 'react';
import type { AttemptResult, Item } from '@/engine';
import { buildSpec } from '../drill/model';
import { DrillFlow } from '../drill/DrillFlow';
import { ChunkDrill } from '../drill/ChunkDrill';
import { rng } from '../runtime';
import { applyOutcome, difficultyFor, type Outcome, type Step } from './plan';
import { ResultsView } from './ResultsView';

/** One drill (review or practice) followed by its Results screen. */
export function DrillStep({ step, onNext, nextLabel }: { step: Exclude<Step, { kind: 'lesson' }>; onNext: () => void; nextLabel: string }) {
  const isReview = step.kind === 'review';
  const track = isReview ? step.stash.track : step.track;
  const mode = isReview ? 'review' : step.mode;
  const spec = useMemo(() => {
    const { difficulty, focus } = difficultyFor(step.level, track);
    return buildSpec({
      level: step.level,
      track,
      mode,
      rng,
      items: isReview ? step.stash.items : step.items,
      difficulty,
      focus,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const finish = (r: AttemptResult, items: Item[] = spec.items) =>
    setOutcome(applyOutcome({ level: step.level, track, mode, stash: isReview ? step.stash : undefined, items }, r));

  if (outcome) return <ResultsView level={step.level} outcome={outcome} isReview={isReview} onNext={onNext} nextLabel={nextLabel} />;
  if (!isReview && step.level.id.includes('F3')) return <ChunkDrill minViewMs={step.level.minViewMs} onComplete={finish} />;
  return <DrillFlow spec={spec} onComplete={(r) => finish(r)} />;
}

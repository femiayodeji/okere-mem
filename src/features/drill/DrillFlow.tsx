import { useCallback, useMemo, useState } from 'react';
import { scoreRecall, type AttemptResult } from '@/engine';
import { encodeCards, recallPrompts, remediation, type DrillSpec, type EncodeCard, type Prompt } from './model';
import { EncodeView } from './EncodeView';
import { BriefView } from './BriefView';
import { DistractionView } from './DistractionView';
import { RecallView, type RecallOutput } from './RecallView';
import { FeedbackView } from './FeedbackView';

type Phase =
  | { k: 'brief' }
  | { k: 'encode' }
  | { k: 'distract' }
  | { k: 'recall' }
  | { k: 'feedback' }
  | { k: 'fix-encode'; cards: EncodeCard[]; prompts: Prompt[] }
  | { k: 'fix-recall'; prompts: Prompt[] }
  | { k: 'fix-feedback'; prompts: Prompt[]; result: AttemptResult };

/**
 * Encode → Distraction → Recall → Feedback (+ optional retry on misses).
 * Calls onComplete with the main attempt's result (remediation never changes it).
 */
export function DrillFlow({ spec, onComplete }: { spec: DrillSpec; onComplete: (r: AttemptResult) => void }) {
  const cards = useMemo(() => encodeCards(spec), [spec]);
  const prompts = useMemo(() => recallPrompts(spec), [spec]);
  const firstPhase: Phase = spec.encode ? { k: 'encode' } : { k: 'recall' };
  const [phase, setPhase] = useState<Phase>(spec.mode === 'baseline' ? firstPhase : { k: 'brief' });
  const [result, setResult] = useState<AttemptResult | null>(null);

  const afterEncode = useCallback(
    () => setPhase(spec.distractionSec > 0 ? { k: 'distract' } : { k: 'recall' }),
    [spec.distractionSec],
  );
  const afterDistract = useCallback(() => setPhase({ k: 'recall' }), []);

  const score = (ps: Prompt[], out: RecallOutput) =>
    scoreRecall(
      ps.map((p) => p.expected),
      out.given,
      out.durationMs,
      spec.confusables,
    );

  switch (phase.k) {
    case 'brief':
      return <BriefView spec={spec} onStart={() => setPhase(firstPhase)} />;
    case 'encode':
      return (
        <EncodeView key="enc" cards={cards} minViewMs={spec.minViewMs} scaffolding={spec.scaffolding} plain={spec.mode === 'baseline'} onDone={afterEncode} />
      );
    case 'distract':
      return <DistractionView seconds={spec.distractionSec} onDone={afterDistract} />;
    case 'recall':
      return (
        <RecallView
          key="rec"
          prompts={prompts}
          speedTargetSec={spec.speedTargetSec}
          onDone={(out) => {
            setResult(score(prompts, out));
            setPhase({ k: 'feedback' });
          }}
        />
      );
    case 'feedback': {
      const r = result!;
      const missed = r.items.filter((i) => !i.correct).map((i) => i.index);
      const canRetry = spec.mode !== 'baseline' && missed.length > 0;
      return (
        <FeedbackView
          result={r}
          prompts={prompts}
          onContinue={() => onComplete(r)}
          onRetry={canRetry ? () => setPhase({ k: 'fix-encode', ...remediation(spec, prompts, missed) }) : undefined}
        />
      );
    }
    case 'fix-encode':
      return (
        <EncodeView
          key="fix-enc"
          cards={phase.cards}
          minViewMs={Math.min(spec.minViewMs, 2500)}
          scaffolding={spec.scaffolding === 'none' ? 'hints-on-request' : spec.scaffolding}
          onDone={() => setPhase({ k: 'fix-recall', prompts: phase.prompts })}
        />
      );
    case 'fix-recall':
      return (
        <RecallView
          key="fix-rec"
          prompts={phase.prompts}
          speedTargetSec={null}
          onDone={(out) => setPhase({ k: 'fix-feedback', prompts: phase.prompts, result: score(phase.prompts, out) })}
        />
      );
    case 'fix-feedback':
      return <FeedbackView key="fix-fb" title="Second look" result={phase.result} prompts={phase.prompts} onContinue={() => onComplete(result!)} />;
  }
}

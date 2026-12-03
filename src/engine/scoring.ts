import type { AttemptResult, ErrorType, ItemResult } from './types';

function norm(s: string | null | undefined): string {
  return (s ?? '').trim().toLowerCase();
}

/**
 * Scores recall. An item is correct only if recalled in its expected position.
 * Errors: omission (null/blank), confusion (a look-alike from `confusables`, or a
 * word not in the list), order (a word from the list in the wrong position).
 */
export function scoreRecall(
  expected: string[],
  given: (string | null)[],
  durationMs: number,
  confusables?: Record<string, string[]>,
): AttemptResult {
  const expectedNorm = expected.map(norm);
  const inList = new Set(expectedNorm);
  const errorCounts: Record<ErrorType, number> = { order: 0, confusion: 0, omission: 0 };

  const items: ItemResult[] = expected.map((exp, index) => {
    const raw = given[index] ?? null;
    const g = norm(raw);
    const e = expectedNorm[index];
    let error: ErrorType | null = null;
    if (g === '') error = 'omission';
    else if (g === e) error = null;
    else {
      const looks = (confusables?.[exp] ?? confusables?.[e] ?? []).map(norm);
      if (looks.includes(g)) error = 'confusion';
      else if (inList.has(g)) error = 'order';
      else error = 'confusion';
    }
    if (error) errorCounts[error] += 1;
    const givenOut = raw === null || raw.trim() === '' ? null : raw;
    return { index, expected: exp, given: givenOut, correct: error === null, error };
  });

  const n = expected.length;
  const correct = items.filter((i) => i.correct).length;
  const ms = Math.max(0, durationMs);
  return {
    accuracy: n === 0 ? 0 : correct / n,
    items,
    errorCounts,
    durationMs: ms,
    avgSecPerItem: n === 0 ? 0 : ms / 1000 / n,
  };
}

export function missedItems(result: AttemptResult): ItemResult[] {
  return result.items.filter((i) => !i.correct);
}

/** Pass check with a small epsilon so 0.8 >= 0.8 survives float noise. */
export function meetsTarget(accuracy: number, successTarget: number): boolean {
  return accuracy + 1e-9 >= successTarget;
}

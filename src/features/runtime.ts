// The real clock and RNG, injected into the pure engine from here.
import type { Clock, Rng } from '@/engine';

export const clock: Clock = { now: () => new Date() };
export const rng: Rng = Math.random;

export function pick<T>(list: readonly T[], r: Rng = rng): T {
  return list[Math.floor(r() * list.length)];
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

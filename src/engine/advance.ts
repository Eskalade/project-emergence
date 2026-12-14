import {
  calculateTick,
  type EconomyState,
  type ActiveModifier,
} from './economy';
import type { StructureDefinition } from '../content/structures';

export const STEP_MS = 250;

// Callers carry the remainder across frames and saves. No wall-clock or offline
// time enters this deterministic boundary.
export function advanceEconomy(
  state: EconomyState,
  structures: StructureDefinition[],
  elapsedMs: number,
  modifiers: ActiveModifier[] = [],
) {
  if (!Number.isSafeInteger(elapsedMs) || elapsedMs < 0)
    throw new RangeError('Invalid simulation duration');
  const total = elapsedMs + (state.remainderMs ?? 0);
  const steps = Math.floor(total / STEP_MS);
  let next = state;
  for (let i = 0; i < steps; i++)
    next = calculateTick(next, structures, STEP_MS / 1000, modifiers);
  return { ...next, remainderMs: total % STEP_MS };
}

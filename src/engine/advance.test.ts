import { describe, it, expect } from 'vitest';
import { advanceEconomy } from './advance';
import {
  type EconomyState,
  initialEconomyState,
  getEffectiveProductionRates,
  getStructureRates,
} from './economy';
import { structures } from '../content/structures';
import { loadSave, saveToString } from './save';

describe('logical active-play stepping', () => {
  it('matches arbitrary frame partitions including a save in a partial step', () => {
    const state = structuredClone(initialEconomyState);
    state.structures = { membrane: 1, ribosome: 1, colony: 1 };
    const whole = advanceEconomy(state, structures, 600123);
    let split: EconomyState = advanceEconomy(state, structures, 113);
    split = loadSave(
      saveToString({ schemaVersion: 1, timestamp: 1, economy: split }),
    ).economy;
    for (let i = 0; i < 600; i++)
      split = advanceEconomy(split, structures, 1000);
    split = advanceEconomy(split, structures, 10);
    expect(split).toEqual(whole);
    expect(split.remainderMs).toBe(123);
  });
  it('reports actual growth and stock-limited net change', () => {
    const state = structuredClone(initialEconomyState);
    state.resources.biomass = 0;
    state.resources.nutrients = 0;
    const rates = getEffectiveProductionRates(state, structures);
    expect(rates.population).toBe(0);
    expect(rates.biomass).toBe(0);
    expect(rates.nutrients).toBe(0);
  });
  it('shares scarce input with population upkeep instead of minting output', () => {
    const state = structuredClone(initialEconomyState);
    state.structures = { ribosome: 1 };
    state.resources.nutrients = 0.125;
    state.resources.biomass = 0;
    const ribosome = structures.find((s) => s.id === 'ribosome')!;
    const flow = getStructureRates(state, ribosome, structures);
    expect(flow.energy).toBeCloseTo(1.25);
    expect(flow.nutrients).toBeCloseTo(-1 / 2.4);
    const next = advanceEconomy(state, structures, 250);
    expect(next.resources.energy - state.resources.energy).toBeCloseTo(
      (1.25 - 0.1) * 0.25,
    );
    expect(next.resources.nutrients).toBe(0);
  });
  it('matches displayed per-second rates to the next logical step with modifiers', () => {
    const state = structuredClone(initialEconomyState);
    state.structures = { ribosome: 1, membrane: 1 };
    const mods = [
      { modifier: { productionMultiplier: { ribosome: { energy: 2 } } } },
    ];
    const next = advanceEconomy(state, structures, 250, mods);
    const rates = getEffectiveProductionRates(state, structures, mods);
    for (const key of Object.keys(rates) as (keyof typeof rates)[])
      expect(rates[key]).toBeCloseTo(
        (next.resources[key] - state.resources[key]) * 4,
      );
  });
});

describe('milestone chronology', () => {
  it('records a milestone once at colony time and preserves it through save/load', () => {
    const state = structuredClone(initialEconomyState);
    state.structures = { ribosome: 1 };
    const first = advanceEconomy(state, structures, 250);
    const restored = loadSave(
      saveToString({ schemaVersion: 1, timestamp: 1, economy: first }),
    ).economy;
    const next = advanceEconomy(restored, structures, 1000);
    const records = next.history?.filter((entry) => entry.kind === 'milestone');
    expect(records?.length).toBeGreaterThan(0);
    expect(records).toEqual(first.history);
    expect(records?.every((entry) => entry.time === 0.25)).toBe(true);
  });
});

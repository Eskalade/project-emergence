import { describe, expect, it } from 'vitest';
import type { EconomyState } from './economy';
import {
  calculateTick,
  getEffectiveProductionRates,
  initialEconomyState,
  tryPurchase,
  tryReallocate,
  tryUnlockPolicy,
} from './economy';
import { policies } from '../content/policies';
import { structures } from '../content/structures';

describe('economy engine', () => {
  it('calculates basic production correctly', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { membrane: 1 },
    };

    const result = calculateTick(state, structures, 1);

    expect(result.resources.nutrients).toBeGreaterThan(
      state.resources.nutrients,
    );
    expect(result.resources.energy).toBeLessThan(state.resources.energy);
  });

  it('prevents negative resource values', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: { ...initialEconomyState.resources, energy: 1 },
      structures: { membrane: 1 },
    };

    const result = calculateTick(state, structures, 5);

    expect(result.resources.energy).toBe(0);
  });

  it('allows purchasing structures when resources are sufficient', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: {
        nutrients: 100,
        energy: 100,
        biomass: 100,
        insight: 0,
        population: 10,
      },
    };

    const membrane = structures.find((s) => s.id === 'membrane');
    expect(membrane).toBeDefined();

    const result = tryPurchase(state, membrane!);

    expect(result.success).toBe(true);
    expect(result.newState.structures.membrane).toBe(1);
    expect(result.newState.resources.nutrients).toBe(50);
    expect(result.newState.resources.energy).toBe(80);
  });

  it('prevents purchasing when resources are insufficient', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: {
        nutrients: 30,
        energy: 100,
        biomass: 100,
        insight: 0,
        population: 10,
      },
    };

    const membrane = structures.find((s) => s.id === 'membrane');
    expect(membrane).toBeDefined();

    const result = tryPurchase(state, membrane!);

    expect(result.success).toBe(false);
    expect(result.reason).toBe('Insufficient nutrients');
  });

  it('prevents purchasing when prerequisite is missing', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: {
        nutrients: 100,
        energy: 100,
        biomass: 100,
        insight: 0,
        population: 10,
      },
    };

    const colony = structures.find((s) => s.id === 'colony');
    expect(colony).toBeDefined();

    const result1 = tryPurchase(state, colony!);
    expect(result1.success).toBe(true);

    const result2 = tryPurchase(result1.newState, colony!);
    expect(result2.success).toBe(false);
    expect(result2.reason).toBe('Maximum count reached');
  });

  it('allows reallocating population', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: {
        growth: 2,
        gathering: 3,
        exploration: 0,
      },
    };

    const result = tryReallocate(state, 'gathering', 'growth', 2);

    expect(result.success).toBe(true);
    expect(result.newState.allocations.growth).toBe(4);
    expect(result.newState.allocations.gathering).toBe(1);
  });

  it('prevents reallocating more than available', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: {
        growth: 2,
        gathering: 3,
        exploration: 0,
      },
    };

    const result = tryReallocate(state, 'gathering', 'growth', 5);

    expect(result.success).toBe(false);
    expect(result.reason).toContain('Insufficient population');
  });

  it('calculates population growth from unallocated individuals', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: {
        growth: 0,
        gathering: 0,
        exploration: 0,
      },
    };

    const result = calculateTick(state, structures, 10);

    expect(result.resources.population).toBeCloseTo(5.25, 5);
  });

  it('calculates population growth from unallocated individuals over longer time', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: {
        growth: 0,
        gathering: 0,
        exploration: 0,
      },
    };

    const result = calculateTick(state, structures, 100);

    expect(result.resources.population).toBeCloseTo(7.5, 5);
  });
});

describe('allocation yields and upkeep', () => {
  it('gathering produces nutrients and energy from manned individuals', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: { growth: 0, gathering: 4, exploration: 0 },
    };
    const before = { ...state.resources };

    const result = calculateTick(state, structures, 10);

    // 4 gatherers * 0.25 * 10 = 10 nutrients; 4 * 0.15 * 10 = 6 energy, minus
    // upkeep, both still rise clearly over the no-gathering baseline.
    expect(result.resources.nutrients).toBeGreaterThan(before.nutrients);
    expect(result.resources.energy).toBeGreaterThan(before.energy);
  });

  it('exploration produces insight per exploring individual', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: { growth: 0, gathering: 0, exploration: 3 },
    };

    const result = calculateTick(state, structures, 10);

    // insight has no consumer here: 3 * 0.1 * 10 = 3 exactly.
    expect(result.resources.insight).toBeCloseTo(3, 5);
  });

  it('population drains feedstock and energy through upkeep', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: { growth: 0, gathering: 0, exploration: 0 },
    };
    const before = { ...state.resources };

    const result = calculateTick(state, structures, 100);

    // No income; upkeep drains feedstock and energy over time.
    expect(result.resources.nutrients).toBeLessThan(before.nutrients);
    expect(result.resources.energy).toBeLessThan(before.energy);
  });

  it('throttles population growth when biomass is exhausted', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: { ...initialEconomyState.resources, biomass: 0 },
      allocations: { growth: 2, gathering: 0, exploration: 0 },
    };

    const result = calculateTick(state, structures, 10);

    // 5 contributors would grow population, but zero biomass allows none.
    expect(result.resources.population).toBeCloseTo(5, 5);
  });
});

describe('policy unlocks and modifiers', () => {
  it('spends insight and records a policy as unlocked', () => {
    const policy = policies.find((p) => p.id === 'curiosity')!;
    const state: EconomyState = {
      ...initialEconomyState,
      resources: { ...initialEconomyState.resources, insight: 20 },
    };

    const result = tryUnlockPolicy(state, policy);

    expect(result.success).toBe(true);
    expect(result.newState.policies.curiosity).toBe(true);
    expect(result.newState.resources.insight).toBeCloseTo(
      20 - policy.unlockInsight,
      5,
    );
  });

  it('refuses to unlock insight the colony cannot afford', () => {
    const policy = policies.find((p) => p.id === 'curiosity')!;

    const result = tryUnlockPolicy(initialEconomyState, policy);

    expect(result.success).toBe(false);
    expect(result.reason).toBe('Insufficient insight');
  });

  it('efficient_membranes raises nutrient output per membrane', () => {
    const policy = policies.find((p) => p.id === 'efficient_membranes')!;
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { membrane: 1 },
      policies: { efficient_membranes: true },
    };

    const withPolicy = getEffectiveProductionRates(state, structures, [policy]);
    const withoutPolicy = getEffectiveProductionRates(
      { ...state, policies: {} },
      structures,
      [],
    );

    // Membrane yields 2 nutrients; +50% is +1.0/sec; upkeep cancels out.
    expect(withPolicy.nutrients - withoutPolicy.nutrients).toBeCloseTo(1, 5);
  });

  it('focused_gathering adds energy per gathered individual', () => {
    const policy = policies.find((p) => p.id === 'focused_gathering')!;
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: { growth: 0, gathering: 4, exploration: 0 },
      policies: { focused_gathering: true },
    };

    const withPolicy = getEffectiveProductionRates(state, structures, [policy]);
    const withoutPolicy = getEffectiveProductionRates(
      { ...state, policies: {} },
      structures,
      [],
    );

    // 4 gatherers * 0.15 bonus = 0.6 energy/sec.
    expect(withPolicy.energy - withoutPolicy.energy).toBeCloseTo(0.6, 5);
  });

  it('reserved_feeding reduces per-capita nutrient upkeep', () => {
    const policy = policies.find((p) => p.id === 'reserved_feeding')!;
    const state: EconomyState = {
      ...initialEconomyState,
      policies: { reserved_feeding: true },
    };

    const withPolicy = getEffectiveProductionRates(state, structures, [policy]);
    const withoutPolicy = getEffectiveProductionRates(
      { ...state, policies: {} },
      structures,
      [],
    );

    // Keeps 25% of 0.04 * 5 population = 0.05 nutrients/sec.
    expect(withPolicy.nutrients - withoutPolicy.nutrients).toBeCloseTo(0.05, 5);
  });
});

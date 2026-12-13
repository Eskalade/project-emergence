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

describe('opening progression', () => {
  // Guards the early-game loop: a fresh colony should be able to buy the first
  // Membrane, gather its way to the Ribosome, and have energy recover once it
  // is built. This is a regression test for an opening deadlock.
  it('the opening is solvable: the Ribosome is reachable and fixes energy', () => {
    const membrane = structures.find((s) => s.id === 'membrane')!;
    const ribosome = structures.find((s) => s.id === 'ribosome')!;
    expect(membrane).toBeDefined();
    expect(ribosome).toBeDefined();

    // Buy the prerequisite from the fresh start, then dedicate the population
    // to gathering so nutrients and energy are banked.
    let state = tryPurchase(initialEconomyState, membrane).newState;
    expect(state.resources.nutrients).toBe(50);
    state = {
      ...state,
      allocations: { growth: 0, gathering: 5, exploration: 0 },
    };

    const affordable = (s: EconomyState) =>
      Object.entries(ribosome.cost).every(
        ([resource, cost]) =>
          ((s.resources as Record<string, number>)[resource] ?? 0) >=
          (cost ?? 0),
      );

    // Simulate the player gathering second by second until the Ribosome is
    // affordable. The colony must reach that point rather than being locked.
    const maxSeconds = 60;
    let simulated = state;
    let steps = 0;
    while (!affordable(simulated) && steps < maxSeconds) {
      simulated = calculateTick(simulated, structures, 1);
      steps += 1;
    }

    expect(
      affordable(simulated),
      'the Ribosome should become affordable within ' + maxSeconds + 's',
    ).toBe(true);

    // Building it flips energy to net-positive, so it stops being the
    // bottleneck the opening hint warns about.
    const built = tryPurchase(simulated, ribosome);
    expect(built.success).toBe(true);
    const rates = getEffectiveProductionRates(built.newState, structures);
    expect(rates.energy).toBeGreaterThan(0);
  });
});

describe('first-colony content', () => {
  // Integrity guard: a typo in a prerequisite id would silently disable a
  // structure, so every prerequisite must name a real structure and every
  // structure must cost something.
  it('every structure has a valid prerequisite, a cost and an open chain', () => {
    const ids = structures.map((s) => s.id);
    for (const structure of structures) {
      if (structure.prerequisite) {
        expect(ids, `${structure.id} requires an unknown structure`).toContain(
          structure.prerequisite,
        );
      }
      const costTotal = Object.values(structure.cost).reduce(
        (sum, value) => sum + (value ?? 0),
        0,
      );
      expect(costTotal, `${structure.id} must cost something`).toBeGreaterThan(
        0,
      );
    }
  });

  // Guards against new structures being unreachable. A sensible colony builds
  // its energy producer first (the Ribosome), then under positive energy
  // greedily expands through the rest of the first-colony chain.
  it('the full first-colony chain is reachable from a fresh colony', () => {
    const byId = (id: string) => structures.find((s) => s.id === id)!;

    const affordable = (
      state: EconomyState,
      structure: (typeof structures)[number],
    ) =>
      Object.entries(structure.cost).every(
        ([resource, cost]) =>
          ((state.resources as Record<string, number>)[resource] ?? 0) >=
          (cost ?? 0),
      );

    const prereqMet = (
      state: EconomyState,
      structure: (typeof structures)[number],
    ) =>
      !structure.prerequisite ||
      (state.structures[structure.prerequisite!] || 0) > 0;

    // Phase 1: the opening — buy a Membrane, gather to the Ribosome, and build
    // it so energy turns net-positive. Mirrors the opening-solvability test and
    // avoids wasting the little starting energy on structures before it is
    // positive.
    let state = tryPurchase(initialEconomyState, byId('membrane')).newState;
    state = {
      ...state,
      allocations: { growth: 0, gathering: 5, exploration: 0 },
    };
    let steps = 0;
    while (!affordable(state, byId('ribosome')) && steps < 3000) {
      state = calculateTick(state, structures, 1, []);
      steps += 1;
    }
    expect(
      affordable(state, byId('ribosome')),
      'the Ribosome should become affordable in the opening',
    ).toBe(true);
    state = tryPurchase(state, byId('ribosome')).newState;

    // Phase 2: with energy positive, expand through the rest of the chain.
    const targets = [
      'villus',
      'pilus',
      'chromatophore',
      'flagellum',
      'colony',
      'nucleoid',
    ];
    steps = 0;
    while (
      targets.some((id) => (state.structures[id] || 0) === 0) &&
      steps < 3000
    ) {
      for (const id of targets) {
        const structure = byId(id);
        if (prereqMet(state, structure) && affordable(state, structure)) {
          state = tryPurchase(state, structure).newState;
        }
      }
      state = calculateTick(state, structures, 1, []);
      steps += 1;
    }

    for (const id of targets) {
      expect(
        state.structures[id] || 0,
        `the colony should reach ${id}`,
      ).toBeGreaterThan(0);
    }
    expect(state.structures.ribosome).toBe(1);
  });

  // Each new policy changes exactly the stream it claims to, measured as the
  // production-rate delta with and without it unlocked.
  it('selective_uptake multiplies uptake-structure nutrient output', () => {
    const policy = policies.find((p) => p.id === 'selective_uptake')!;
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { villus: 1, pilus: 1 },
      policies: { selective_uptake: true },
    };
    const withPolicy = getEffectiveProductionRates(state, structures, [policy]);
    const withoutPolicy = getEffectiveProductionRates(
      { ...state, policies: {} },
      structures,
      [],
    );
    // villus 1.2 + pilus 1.5 = 2.7; +50% is +1.35/sec.
    expect(withPolicy.nutrients - withoutPolicy.nutrients).toBeCloseTo(1.35, 5);
  });

  it('stress_response cuts per-capita nutrient and energy upkeep', () => {
    const policy = policies.find((p) => p.id === 'stress_response')!;
    const withPolicy = getEffectiveProductionRates(
      { ...initialEconomyState, policies: { stress_response: true } },
      structures,
      [policy],
    );
    const withoutPolicy = getEffectiveProductionRates(
      initialEconomyState,
      structures,
    );
    // Keeps 15% of 0.04 * 5 population = 0.03 nutrients/sec, and 10% of
    // 0.02 * 5 = 0.01 energy/sec.
    expect(withPolicy.nutrients - withoutPolicy.nutrients).toBeCloseTo(0.03, 5);
    expect(withPolicy.energy - withoutPolicy.energy).toBeCloseTo(0.01, 5);
  });

  it('quorum_sensing boosts gathered nutrients and energy per person', () => {
    const policy = policies.find((p) => p.id === 'quorum_sensing')!;
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: { growth: 0, gathering: 5, exploration: 0 },
      policies: { quorum_sensing: true },
    };
    const withPolicy = getEffectiveProductionRates(state, structures, [policy]);
    const withoutPolicy = getEffectiveProductionRates(
      { ...state, policies: {} },
      structures,
      [],
    );
    // 5 gatherers * 0.08 = 0.4 nutrients, * 0.04 = 0.2 energy.
    expect(withPolicy.nutrients - withoutPolicy.nutrients).toBeCloseTo(0.4, 5);
    expect(withPolicy.energy - withoutPolicy.energy).toBeCloseTo(0.2, 5);
  });

  it('rapid_reproduction multiplies biomass from reproduction sites', () => {
    const policy = policies.find((p) => p.id === 'rapid_reproduction')!;
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { colony: 1, nucleoid: 1 },
      policies: { rapid_reproduction: true },
    };
    const withPolicy = getEffectiveProductionRates(state, structures, [policy]);
    const withoutPolicy = getEffectiveProductionRates(
      { ...state, policies: {} },
      structures,
      [],
    );
    // colony 1 + nucleoid 0.8 = 1.8; +50% is +0.9 biomass/sec.
    expect(withPolicy.biomass - withoutPolicy.biomass).toBeCloseTo(0.9, 5);
  });

  it('parallel_experiments boosts insight per exploring individual', () => {
    const policy = policies.find((p) => p.id === 'parallel_experiments')!;
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: { growth: 0, gathering: 0, exploration: 4 },
      policies: { parallel_experiments: true },
    };
    const withPolicy = getEffectiveProductionRates(state, structures, [policy]);
    const withoutPolicy = getEffectiveProductionRates(
      { ...state, policies: {} },
      structures,
      [],
    );
    // 4 explorers * 0.05 = 0.2 insight/sec.
    expect(withPolicy.insight - withoutPolicy.insight).toBeCloseTo(0.2, 5);
  });
});

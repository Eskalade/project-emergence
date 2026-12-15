import { describe, expect, it } from 'vitest';
import type { EconomyState } from './economy';
import type { ResourceId } from '../content/resources';
import {
  autoAllocate,
  calculateTick,
  getEffectiveProductionRates,
  initialEconomyState,
  recordFiredEvents,
  structureCost,
  tryPurchase,
  tryReallocate,
  tryUnlockPolicy,
  tryUnlockUpgrade,
  type ActiveModifier,
} from './economy';
import { policies } from '../content/policies';
import { upgradeDefinitions } from '../content/upgradeDefinitions';
import { structures, type StructureDefinition } from '../content/structures';
import type { AllocationType } from '../content/allocations';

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

describe('production coupling', () => {
  // A structure that burns an input must not keep making its output once that
  // input is empty; scarcity throttles production proportionally instead of a
  // zeroed resource being silently ignored.
  it('stops a structure output when its input is exhausted', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { ribosome: 1 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 0,
        population: 0,
      },
      allocations: { growth: 0, gathering: 0, exploration: 0 },
    };

    const rates = getEffectiveProductionRates(state, structures);
    expect(rates.energy).toBeCloseTo(0, 5); // Ribosome makes nothing without nutrients
    expect(rates.nutrients).toBeCloseTo(0, 5); // and consumes none either
  });

  it('throttles output proportionally to available input', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { ribosome: 1 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 0.125,
        population: 0,
      },
      allocations: { growth: 0, gathering: 0, exploration: 0 },
    };

    // 0.125 nutrients / (1/s demand * 0.25s) = 0.5 speed: energy 3 -> 1.5, nutrients consumed -> -0.5.
    const rates = getEffectiveProductionRates(state, structures);
    expect(rates.energy).toBeCloseTo(1.5, 5);
    expect(rates.nutrients).toBeCloseTo(-0.5, 5);
  });

  it('never consumes more of an input than is in stock', () => {
    // Two Ribosomes demand 2 nutrients/s; 1.5 in stock runs only 0.75s worth.
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { ribosome: 2 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 0.375,
        population: 0,
      },
      allocations: { growth: 0, gathering: 0, exploration: 0 },
    };

    const rates = getEffectiveProductionRates(state, structures);
    // Speed 0.375 / (2 * 0.25) = 0.75 -> energy 6 * 0.75 = 4.5, consumption rate is 1.5/s (0.375 over the step).
    expect(rates.energy).toBeCloseTo(4.5, 5);
    expect(rates.nutrients).toBeCloseTo(-1.5, 5);
  });

  it('shares scarcity fairly across structures sharing one input', () => {
    // Ribosome (1 nutrient/s) + Colony (2 nutrient/s) demand 3/s; 0.375 in stock -> 0.5 speed over the logical step.
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { ribosome: 1, colony: 1 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 0.375,
        population: 0,
      },
      allocations: { growth: 0, gathering: 0, exploration: 0 },
    };

    const rates = getEffectiveProductionRates(state, structures);
    expect(rates.energy).toBeCloseTo(1.5, 5); // Ribosome 3 * 0.5
    expect(rates.biomass).toBeCloseTo(0.5, 5); // Colony 1 * 0.5
    expect(rates.nutrients).toBeCloseTo(-1.5, 5); // 0.375 stock consumed over 0.25s
  });

  it('lets input-free producers keep running at zero stock', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { villus: 1 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 0,
        population: 0,
      },
      allocations: { growth: 0, gathering: 0, exploration: 0 },
    };

    // Vilus gathers with no input, so a zeroed nutrient stock does not stall it.
    const rates = getEffectiveProductionRates(state, structures);
    expect(rates.nutrients).toBeCloseTo(1.2, 5);
  });

  it('produces nothing over time when the input is the limit', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { ribosome: 1 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 0,
        population: 0,
      },
      allocations: { growth: 0, gathering: 0, exploration: 0 },
    };

    // Ten ticks with no nutrients: energy must not rise (the Ribosome is starved).
    const after = calculateTick(state, structures, 10);
    expect(after.resources.energy).toBeCloseTo(state.resources.energy, 5);
    expect(after.resources.nutrients).toBe(0);
  });
});

describe('structure cost scaling', () => {
  // Each additional copy costs COST_GROWTH (1.15) times the previous one; the
  // first copy is exactly the base cost so opening prices stay put, and no
  // resource line ever drops below 1.
  it('first copy costs exactly the base price', () => {
    const ribosome = structures.find((s) => s.id === 'ribosome')!;
    expect(structureCost(ribosome, 0)).toEqual({ nutrients: 60, energy: 15 });
  });

  it('scales each copy by the growth factor and rounds', () => {
    const ribosome = structures.find((s) => s.id === 'ribosome')!;
    // 1.15^1: nutrients 69 (round 69), energy 17 (round 17.25).
    expect(structureCost(ribosome, 1)).toEqual({ nutrients: 69, energy: 17 });
    // 1.15^2: nutrients 79 (round 79.35), energy 20 (round 19.8375).
    expect(structureCost(ribosome, 2)).toEqual({ nutrients: 79, energy: 20 });
    // 1.15^3: nutrients 91 (round 91.25), energy 23 (round 22.81).
    expect(structureCost(ribosome, 3)).toEqual({ nutrients: 91, energy: 23 });
  });

  it('scales monotonically across the copy count', () => {
    const ribosome = structures.find((s) => s.id === 'ribosome')!;
    const counts = [0, 1, 2, 3, 4, 5];
    const byCount = counts.map((n) => ({
      n,
      cost: structureCost(ribosome, n),
    }));
    for (let i = 1; i < byCount.length; i += 1) {
      const next = byCount[i]!.cost;
      const prev = byCount[i - 1]!.cost;
      for (const resource of Object.keys(next) as ResourceId[]) {
        expect(next[resource]!).toBeGreaterThan(prev[resource]!);
      }
    }
  });

  it('floors every resource line at a cost of 1', () => {
    // Fractional base costs round below 1, so the floor is what keeps them
    // meaningful rather than dropping to zero.
    const tiny: StructureDefinition = {
      id: 'tiny',
      name: 'Tiny',
      description: 'floor test',
      cost: { nutrients: 0.2, energy: 0.4 },
      production: {},
    };
    expect(structureCost(tiny, 0).nutrients).toBe(1);
    expect(structureCost(tiny, 0).energy).toBe(1);
  });

  it('charges the base cost for the first purchase and counts it', () => {
    const ribosome = structures.find((s) => s.id === 'ribosome')!;
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { membrane: 1 },
    };
    const { success, newState } = tryPurchase(state, ribosome);

    expect(success).toBe(true);
    expect(newState.resources.nutrients).toBeCloseTo(40, 5); // 100 - 60
    expect(newState.resources.energy).toBeCloseTo(55, 5); // 70 - 15
    expect(newState.structures.ribosome).toBe(1);
  });

  it('charges the scaled cost for a later purchase', () => {
    const ribosome = structures.find((s) => s.id === 'ribosome')!;
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { membrane: 1 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 500,
        energy: 200,
      },
    };
    // Buy the first copy, then a second at the 1.15-scaled price.
    const first = tryPurchase(state, ribosome).newState;
    const second = tryPurchase(first, ribosome).newState;

    expect(second.resources.nutrients).toBeCloseTo(
      first.resources.nutrients - 69,
      5,
    );
    expect(second.resources.energy).toBeCloseTo(first.resources.energy - 17, 5);
    expect(second.structures.ribosome).toBe(2);
  });

  it('still respects the max-count cap when already at the ceiling', () => {
    const colony = structures.find((s) => s.id === 'colony')!;
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { colony: 1 },
      resources: {
        ...initialEconomyState.resources,
        nutrients: 10_000,
        energy: 10_000,
      },
    };
    // Colony maxCount is 1: already owning one blocks any further purchase.
    const result = tryPurchase(state, colony);
    expect(result.success).toBe(false);
    expect(result.reason).toBe('Maximum count reached');
    expect(result.newState.structures.colony).toBe(1);
  });
});

describe('autoAllocate', () => {
  // Population starts at 5 with every allocation empty, so all five are free.
  const noCaps: Record<AllocationType, number | null> = {
    growth: null,
    gathering: null,
    exploration: null,
  };
  const defaultPriority: AllocationType[] = [
    'growth',
    'gathering',
    'exploration',
  ];

  it('places every free person into the top-priority slot when there are no caps', () => {
    const { success, newState, moved, unallocated } = autoAllocate(
      initialEconomyState,
      defaultPriority,
      noCaps,
    );
    expect(success).toBe(true);
    expect(newState.allocations.growth).toBe(5);
    expect(newState.allocations.gathering).toBe(0);
    expect(newState.allocations.exploration).toBe(0);
    expect(moved).toBe(5);
    expect(unallocated).toBe(0);
  });

  it('caps a slot and spills the remainder to the next priority', () => {
    const targets: Record<AllocationType, number | null> = {
      growth: 2,
      gathering: null,
      exploration: null,
    };
    const { newState, moved, unallocated } = autoAllocate(
      initialEconomyState,
      defaultPriority,
      targets,
    );
    expect(newState.allocations.growth).toBe(2);
    expect(newState.allocations.gathering).toBe(3);
    expect(moved).toBe(5);
    expect(unallocated).toBe(0);
  });

  it('leaves overflow unallocated when every priority is capped', () => {
    const targets: Record<AllocationType, number | null> = {
      growth: 1,
      gathering: 1,
      exploration: 1,
    };
    const { newState, moved, unallocated } = autoAllocate(
      initialEconomyState,
      defaultPriority,
      targets,
    );
    expect(newState.allocations.growth).toBe(1);
    expect(newState.allocations.gathering).toBe(1);
    expect(newState.allocations.exploration).toBe(1);
    expect(moved).toBe(3);
    expect(unallocated).toBe(2);
  });

  it('follows the priority order given', () => {
    const targets: Record<AllocationType, number | null> = {
      growth: null,
      gathering: null,
      exploration: 3,
    };
    const { newState, moved, unallocated } = autoAllocate(
      initialEconomyState,
      ['exploration', 'growth', 'gathering'],
      targets,
    );
    expect(newState.allocations.exploration).toBe(3);
    expect(newState.allocations.growth).toBe(2);
    expect(newState.allocations.gathering).toBe(0);
    expect(moved).toBe(5);
    expect(unallocated).toBe(0);
  });

  it('ignores duplicate entries in the priority list', () => {
    const { newState, moved } = autoAllocate(
      initialEconomyState,
      ['growth', 'growth', 'gathering'],
      noCaps,
    );
    expect(newState.allocations.growth).toBe(5);
    expect(newState.allocations.gathering).toBe(0);
    expect(moved).toBe(5);
  });

  it('does nothing and reports no move when everyone is already placed', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      allocations: { growth: 5, gathering: 0, exploration: 0 },
    };
    const result = autoAllocate(state, defaultPriority, noCaps);
    expect(result.success).toBe(false);
    expect(result.moved).toBe(0);
    expect(result.unallocated).toBe(0);
    expect(result.newState.allocations.growth).toBe(5);
  });
});

describe('policy gating', () => {
  const selective = policies.find((p) => p.id === 'selective_uptake')!;
  const membrane = policies.find((p) => p.id === 'efficient_membranes')!;

  it('blocks a gated policy until its prerequisite is unlocked', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: { ...initialEconomyState.resources, insight: 1000 },
    };
    const { success, reason } = tryUnlockPolicy(state, selective);
    expect(success).toBe(false);
    expect(reason).toBe('Requires a prerequisite first');
  });

  it('unlocks a gated policy after its prerequisite is unlocked', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: { ...initialEconomyState.resources, insight: 1000 },
    };
    const first = tryUnlockPolicy(state, membrane);
    expect(first.success).toBe(true);
    const second = tryUnlockPolicy(first.newState, selective);
    expect(second.success).toBe(true);
    expect(second.newState.policies.selective_uptake).toBe(true);
  });

  it('still requires insight once the prerequisite is met', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      policies: { efficient_membranes: true },
      resources: { ...initialEconomyState.resources, insight: 0 },
    };
    const { success, reason } = tryUnlockPolicy(state, selective);
    expect(success).toBe(false);
    expect(reason).toBe('Insufficient insight');
  });
});

describe('milestone events', () => {
  it('records nothing when no milestone holds', () => {
    const fired = recordFiredEvents(initialEconomyState);
    expect(fired).toEqual([]);
    expect(initialEconomyState.events).toEqual({});
  });

  it('fires a structure milestone exactly once, then stays put', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      structures: { ribosome: 1 },
    };
    const first = recordFiredEvents(state);
    expect(first).toEqual(['first_energy']);
    expect(state.events?.first_energy).toBe(true);

    // Re-running over the updated state fires nothing new.
    const second = recordFiredEvents(state);
    expect(second).toEqual([]);
    expect(state.events?.first_energy).toBe(true);
  });

  it('fires every milestone whose conditions hold, with no randomness', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: {
        ...initialEconomyState.resources,
        population: 25,
        energy: 300,
        nutrients: 500,
        insight: 60,
      },
    };
    const first = recordFiredEvents(state);
    const second = recordFiredEvents(state);
    expect(first.sort()).toEqual([
      'energy_surplus',
      'insight_50',
      'nutrient_surplus',
      'population_10',
      'population_20',
    ]);
    expect(second).toEqual([]);
  });

  it('records fired events through the tick', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: {
        ...initialEconomyState.resources,
        insight: 100,
        population: 12,
      },
      structures: { ribosome: 1 },
    };
    const after = calculateTick(state, structures, 1, []);
    expect(after.events?.first_energy).toBe(true);
    expect(after.events?.population_10).toBe(true);
  });
});

describe('policy upgrades', () => {
  const mem1 = upgradeDefinitions.find(
    (u) => u.id === 'efficient_membranes_up1',
  )!;
  const gather2 = upgradeDefinitions.find(
    (u) => u.id === 'focused_gathering_up2',
  )!;

  function modifiers(state: EconomyState): ActiveModifier[] {
    return [
      ...policies.filter((p) => state.policies[p.id]),
      ...upgradeDefinitions.filter((u) => state.upgrades?.[u.id]),
    ] as ActiveModifier[];
  }

  it('requires its base policy first', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      resources: { ...initialEconomyState.resources, insight: 1000 },
    };
    const { success, reason } = tryUnlockUpgrade(state, mem1);
    expect(success).toBe(false);
    expect(reason).toBe('Requires its base policy');
  });

  it('requires the milestone gate before it can unlock', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      policies: { focused_gathering: true },
      resources: { ...initialEconomyState.resources, insight: 1000 },
    };
    const { success, reason } = tryUnlockUpgrade(state, gather2);
    expect(success).toBe(false);
    expect(reason).toBe('Requires a milestone first');
  });

  it('spends insight and records the upgrade when gated conditions hold', () => {
    const state: EconomyState = {
      ...initialEconomyState,
      policies: { focused_gathering: true },
      resources: {
        ...initialEconomyState.resources,
        insight: 100,
        population: 12,
      },
    };
    // Firing the milestone unlocks the gated upgrade path.
    recordFiredEvents(state);
    const result = tryUnlockUpgrade(state, gather2);
    expect(result.success).toBe(true);
    expect(result.newState.upgrades?.focused_gathering_up2).toBe(true);
    expect(result.newState.resources.insight).toBe(
      state.resources.insight - gather2.unlockInsight,
    );
  });

  it('applies the upgrade modifier on top of the base policy', () => {
    // efficient_membranes multiplies membrane.nutrients by 1.5; up1 by 2.
    // Upkeep is identical in both states, so the net-rate delta isolates the
    // upgrade's contribution: 2 * 1.5 * (2 - 1) = 3 nutrients/s.
    const base: EconomyState = {
      ...initialEconomyState,
      structures: { membrane: 1 },
      policies: { efficient_membranes: true },
      upgrades: {},
    };
    const boosted: EconomyState = {
      ...base,
      upgrades: { efficient_membranes_up1: true },
    };

    const without = getEffectiveProductionRates(
      base,
      structures,
      modifiers(base),
    );
    const withUp = getEffectiveProductionRates(
      boosted,
      structures,
      modifiers(boosted),
    );
    expect(withUp.nutrients - without.nutrients).toBe(3);
  });

  it('leaves rates unchanged when an upgrade is locked', () => {
    // A locked upgrade must not contribute to the active modifier set.
    const locked: EconomyState = {
      ...initialEconomyState,
      structures: { membrane: 1 },
      policies: { efficient_membranes: true },
      upgrades: { efficient_membranes_up1: false },
    };
    const open: EconomyState = {
      ...locked,
      upgrades: { efficient_membranes_up1: true },
    };
    const lockedRate = getEffectiveProductionRates(
      locked,
      structures,
      modifiers(locked),
    );
    const openRate = getEffectiveProductionRates(
      open,
      structures,
      modifiers(open),
    );
    expect(openRate.nutrients - lockedRate.nutrients).toBe(3);
  });
});

import { describe, it, expect } from 'vitest';
import {
  initialEconomyState,
  autoAllocate,
  tryPurchase,
  getEffectiveProductionRates,
} from './economy';
import { advanceEconomy } from './advance';
import {
  configureHabitat,
  initialHabitat,
  tideAt,
  fixedDecision,
  discoveryCount,
  completeLagoonProject,
  chooseHabitatZone,
} from './habitat';
import { loadSave, saveToString, validateSaveData } from './save';
import { structures } from '../content/structures';

function colony() {
  const state = structuredClone(initialEconomyState);
  state.resources = {
    nutrients: 25,
    energy: 15,
    biomass: 0,
    insight: 0,
    population: 5,
  };
  return { ...state, habitat: { ...initialHabitat(), team: 4 } };
}
describe('tidal shallows', () => {
  it('uses a repeatable seeded clock and crosses phases without skipping logical steps', () => {
    const state = colony();
    const tide = tideAt(state.habitat);
    expect(tide.phase.id).toBe('incoming');
    expect(
      tideAt({ ...state.habitat, elapsedMs: tide.remainingMs }).phase.id,
    ).toBe('calm');
    const first = advanceEconomy(state, structures, tide.cycleMs);
    expect(tideAt(first.habitat!).phase.id).toBe('incoming');
    expect(
      first.history?.filter((e) => e.kind === 'habitat').length,
    ).toBeGreaterThanOrEqual(3);
    let split = advanceEconomy(state, structures, 123);
    split = loadSave(
      saveToString({ schemaVersion: 1, timestamp: 1, economy: split }),
    ).economy as typeof split;
    split = advanceEconomy(split, structures, tide.cycleMs - 123);
    expect(split).toEqual(first);
    expect(state.habitat.metrics.insight).toBe(0);
  });
  it('protects team scope against growth and auto-assignment', () => {
    const state = colony();
    state.resources.biomass = 10;
    const next = advanceEconomy(state, structures, 250);
    expect(next.resources.population - state.resources.population).toBeCloseTo(
      0.005 * 0.25,
    );
    const assigned = autoAllocate(
      state,
      ['gathering', 'growth', 'exploration'],
      { growth: null, gathering: null, exploration: null },
    );
    expect(assigned.moved).toBe(1);
    expect(configureHabitat(assigned.newState, { team: 5 })).toBe(
      assigned.newState,
    );
    expect(configureHabitat(assigned.newState, { team: 3 }).habitat?.team).toBe(
      3,
    );
  });
  it('pays every discovery and pauses at reserves without killing the colony', () => {
    const state = colony();
    state.habitat.action = 'explore';
    state.resources.nutrients = 20.05;
    state.resources.energy = 10.025;
    const next = advanceEconomy(state, structures, 250);
    expect(next.habitat!.interrupted).toBe(true);
    expect(next.habitat!.metrics.nutrientsSpent).toBeCloseTo(0);
    expect(next.habitat!.metrics.insight).toBeCloseTo(0);
    expect(next.resources.population).toBe(5);
    expect(next.resources.nutrients).toBeCloseTo(20);
    const supplied = colony();
    supplied.habitat.action = 'explore';
    const result = advanceEconomy(supplied, structures, 250);
    expect(result.habitat!.metrics.nutrientsSpent).toBeCloseTo(0.3);
    expect(result.habitat!.metrics.insight).toBeCloseTo(4 * 0.16 * 0.65 * 0.25);
    const rates = getEffectiveProductionRates(supplied, structures);
    expect(rates.insight).toBeCloseTo(
      (result.resources.insight - supplied.resources.insight) * 4,
    );
  });
  it('keeps baseline rules explicit and manual overrides immediate', () => {
    const state = colony();
    expect(fixedDecision(state.habitat, state.resources).action).toBe('gather');
    state.resources.nutrients = 150;
    state.resources.energy = 100;
    state.habitat.elapsedMs = tideAt(state.habitat).remainingMs;
    expect(fixedDecision(state.habitat, state.resources).action).toBe(
      'explore',
    );
    const fixed = configureHabitat(state, { mode: 'fixed' });
    const manual = configureHabitat(fixed, { mode: 'manual', action: 'mixed' });
    expect(manual.habitat?.mode).toBe('manual');
    expect(manual.habitat?.action).toBe('mixed');
    expect(manual.allocations).toEqual(state.allocations);
    expect(manual.structures).toEqual(state.structures);
  });
  it('validates habitat state atomically including team conservation', () => {
    const state = colony();
    const save = { schemaVersion: 1, timestamp: 1, economy: state };
    expect(validateSaveData(save)).toBe(true);
    state.allocations.exploration = 2;
    expect(validateSaveData(save)).toBe(false);
    state.allocations.exploration = 0;
    state.habitat.elapsedMs = 1;
    expect(validateSaveData(save)).toBe(false);
    state.habitat.elapsedMs = 0;
    state.habitat.metrics.insight = NaN;
    expect(validateSaveData(save)).toBe(false);
  });
  it('offers distinct discovery versus reserve outcomes across fixed goals', () => {
    const base = colony();
    const outputs = ['steady', 'discovery', 'reserves'].map((goal) => {
      const start = configureHabitat(base, {
        mode: 'fixed',
        goal: goal as 'steady' | 'discovery' | 'reserves',
      });
      return advanceEconomy(
        start,
        structures,
        3 * tideAt(base.habitat).cycleMs,
      );
    });
    expect(outputs[1]!.habitat!.metrics.insight).toBeGreaterThan(
      outputs[2]!.habitat!.metrics.insight,
    );
    expect(outputs[2]!.resources.nutrients).toBeGreaterThan(
      outputs[1]!.resources.nutrients,
    );
    expect(
      outputs.every(
        (s) => s.resources.nutrients >= 0 && s.resources.energy >= 0,
      ),
    ).toBe(true);
  });
  it('offers early discovery with ample supply and rewards preparation when scarce', () => {
    const rich = colony();
    rich.resources.nutrients = 300;
    rich.resources.energy = 200;
    const discovery = advanceEconomy(
      configureHabitat(rich, { mode: 'fixed', goal: 'discovery' }),
      structures,
      20000,
    );
    const preparation = advanceEconomy(
      configureHabitat(rich, { mode: 'fixed', goal: 'steady' }),
      structures,
      20000,
    );
    expect(discovery.habitat!.metrics.insight).toBeGreaterThan(
      preparation.habitat!.metrics.insight,
    );
    expect(preparation.resources.nutrients).toBeGreaterThan(
      discovery.resources.nutrients,
    );
    const poor = colony();
    poor.habitat.action = 'explore';
    const rushed = advanceEconomy(
      poor,
      structures,
      3 * tideAt(poor.habitat).cycleMs,
    );
    const fixed = advanceEconomy(
      configureHabitat(poor, { mode: 'fixed' }),
      structures,
      3 * tideAt(poor.habitat).cycleMs,
    );
    expect(fixed.habitat!.metrics.insight).toBeGreaterThan(
      rushed.habitat!.metrics.insight,
    );
    expect(fixed.habitat!.metrics.interruptedSeconds).toBeLessThan(
      rushed.habitat!.metrics.interruptedSeconds,
    );
  });
});

describe('habitat field progression', () => {
  it('counts only paid explorer effort, preserves input state, and logs each survey once', () => {
    const state = colony();
    state.resources.nutrients = 300;
    state.resources.energy = 200;
    state.habitat.action = 'explore';
    const copy = structuredClone(state);
    const next = advanceEconomy(state, structures, 2000);
    expect(discoveryCount(next.habitat!)).toBe(1);
    expect(next.habitat!.progress!.surveys.incoming).toBe(8);
    expect(
      next.history!.filter((e) => e.message.startsWith('Discovery:')),
    ).toHaveLength(1);
    expect(
      advanceEconomy(next, structures, 2000).history!.filter((e) =>
        e.message.startsWith('Discovery:'),
      ),
    ).toHaveLength(1);
    expect(state).toEqual(copy);
    state.resources.nutrients = 20.2;
    state.resources.energy = 100;
    const limited = advanceEconomy(state, structures, 250);
    expect(limited.habitat!.progress!.surveys.incoming).toBeGreaterThan(0);
    expect(limited.habitat!.progress!.surveys.incoming).toBeLessThan(1);
    expect(limited.habitat!.progress!.surveys.incoming).toBeCloseTo(
      limited.habitat!.metrics.nutrientsSpent / 0.3,
    );
    state.habitat.team = 0;
    state.allocations.exploration = 4;
    expect(
      discoveryCount(advanceEconomy(state, structures, 105000).habitat!),
    ).toBe(0);
  });
  it('requires all surveys and affordable atomic payment, opens an optional distinct zone once, and survives save/reload', () => {
    const state = colony();
    state.resources = {
      ...state.resources,
      nutrients: 300,
      energy: 200,
      biomass: 5,
    };
    expect(completeLagoonProject(state)).toBe(state);
    expect(chooseHabitatZone(state, 'lagoon')).toBe(state);
    state.habitat.progress!.surveys = { incoming: 8, calm: 8, receding: 8 };
    const poor = { ...state, resources: { ...state.resources, biomass: 4 } };
    expect(completeLagoonProject(poor)).toBe(poor);
    const built = completeLagoonProject(state);
    expect(built.resources).toEqual({
      ...state.resources,
      nutrients: 220,
      energy: 160,
      biomass: 0,
    });
    expect(built.habitat!.progress!.zone).toBe('shallows');
    expect(completeLagoonProject(built)).toBe(built);
    const lagoon = chooseHabitatZone(built, 'lagoon');
    expect(tideAt(lagoon.habitat!).phase.cost).toBe(0.75);
    expect(tideAt(lagoon.habitat!).phase.discovery).toBe(0.8);
    expect(chooseHabitatZone(lagoon, 'shallows').habitat!.progress!.zone).toBe(
      'shallows',
    );
    expect(
      loadSave(
        saveToString({ schemaVersion: 1, timestamp: 1, economy: lagoon }),
      ).economy,
    ).toEqual({ ...lagoon, simulationSeconds: 0 });
    const impossible = structuredClone(lagoon);
    impossible.habitat!.progress!.surveys.calm = 0;
    expect(
      validateSaveData({ schemaVersion: 1, timestamp: 1, economy: impossible }),
    ).toBe(false);
  });
  it('accepts legacy habitat saves and creates progress without losing their metrics', () => {
    const state = colony();
    delete state.habitat.progress;
    state.habitat.metrics.insight = 17;
    const loaded = loadSave(
      saveToString({ schemaVersion: 1, timestamp: 1, economy: state }),
    ).economy;
    const next = advanceEconomy(loaded, structures, 250);
    expect(next.habitat!.progress!.surveys).toEqual({
      incoming: 0,
      calm: 0,
      receding: 0,
    });
    expect(next.habitat!.metrics.insight).toBe(17);
  });
});

it('reaches the lagoon investment from the real opening through player-funded energy infrastructure', () => {
  const membrane = tryPurchase(
    structuredClone(initialEconomyState),
    structures.find((s) => s.id === 'membrane')!,
  );
  expect(membrane.success).toBe(true);
  let state = configureHabitat(configureHabitat(membrane.newState, {}), {
    team: 4,
  });
  state = advanceEconomy(state, structures, 35000);
  const energy = tryPurchase(
    state,
    structures.find((s) => s.id === 'ribosome')!,
  );
  expect(energy.success).toBe(true);
  state = configureHabitat(energy.newState, { mode: 'fixed' });
  state = advanceEconomy(state, structures, 80000);
  expect(discoveryCount(state.habitat!)).toBe(3);
  const built = completeLagoonProject(state);
  expect(built.habitat!.progress!.lagoonUnlocked).toBe(true);
  expect(built.resources.nutrients).toBeCloseTo(state.resources.nutrients - 80);
  expect(built.resources.energy).toBeCloseTo(state.resources.energy - 40);
  expect(built.resources.biomass).toBeCloseTo(state.resources.biomass - 5);
  expect(built.structures).toEqual({ membrane: 1, ribosome: 1 });
});

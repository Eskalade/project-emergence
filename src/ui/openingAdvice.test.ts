import { it, expect } from 'vitest';
import { openingAdvice, gatheringBalance } from './openingAdvice';
import {
  getEffectiveProductionRates,
  initialEconomyState,
} from '../engine/economy';
import { initialHabitat } from '../engine/habitat';
import { structures } from '../content/structures';
import { policies } from '../content/policies';
import { trialReasons, insightComparison } from './learningPresentation';
import type { Evaluation } from '../engine/learning';
function colony() {
  return {
    ...structuredClone(initialEconomyState),
    structures: { membrane: 1, ribosome: 1 },
    habitat: { ...initialHabitat(), team: 4 },
  };
}
it('does not claim a growing, biomass-stocked colony is stalled', () => {
  const state = colony();
  const rates = getEffectiveProductionRates(state, structures);
  expect(rates.biomass).toBeLessThan(0);
  expect(rates.population).toBeGreaterThan(0);
  expect(openingAdvice(state).structure).not.toBe('colony');
  expect(openingAdvice(state).target).toBe('habitat');
  state.resources.biomass = 0;
  expect(openingAdvice(state).structure).toBe('colony');
  state.allocations.gathering = 1;
  expect(openingAdvice(state).structure).not.toBe('colony'); // Growth is deliberately unassigned.
});
it('diagnoses energy demand even when exhausted stock throttles structures', () => {
  const state = colony();
  state.structures.ribosome = 0;
  state.resources.energy = 0;
  expect(getEffectiveProductionRates(state, structures).energy).toBeGreaterThan(
    0,
  );
  expect(gatheringBalance(state).energy).toBeLessThan(0);
  expect(openingAdvice(state).structure).toBe('ribosome');
});
it('matches full-operation gathering rates including modifiers without modifying the colony', () => {
  const state = colony();
  state.resources = {
    nutrients: 10000,
    energy: 10000,
    biomass: 10,
    insight: 0,
    population: 5,
  };
  state.allocations.gathering = 1;
  state.policies = { efficient_membranes: true, reserved_feeding: true };
  const copy = structuredClone(state),
    active = policies.filter(
      (p) => state.policies[p.id as keyof typeof state.policies],
    );
  for (const elapsedMs of [0, 35000, 65000]) {
    const current = { ...state, habitat: { ...state.habitat, elapsedMs } };
    const actual = getEffectiveProductionRates(current, structures, active),
      balance = gatheringBalance(current);
    expect(balance.nutrients).toBeCloseTo(actual.nutrients, 7);
    expect(balance.energy).toBeCloseTo(actual.energy, 7);
  }
  expect(state).toEqual(copy);
});
it('guides unassigned teams, insufficient expedition supplies, surveys and a fundable frontier', () => {
  const state = colony();
  state.habitat.team = 0;
  state.allocations.gathering = 5;
  expect(openingAdvice(state).target).toBe('allocations');
  state.allocations.gathering = 0;
  state.habitat.team = 4;
  state.resources.nutrients = 5;
  expect(openingAdvice(state).title).toBe('Build an expedition buffer');
  state.resources.nutrients = 100;
  state.habitat.progress!.surveys = { incoming: 8, calm: 8, receding: 8 };
  expect(openingAdvice(state).title).toBe('Choose your next foraging ground');
  state.habitat.progress!.lagoonUnlocked = true;
  state.resources.insight = 4;
  expect(openingAdvice(state).title).toBe('Explore for your next investment');
  state.resources.insight = 10;
  expect(openingAdvice(state).target).toBe('policies');
});
it('summarizes repeated comparison failures without dropping the distinct rejection causes', () => {
  const failures = [
    'Objective gain below 5% versus baseline',
    'Objective gain below 5% versus established',
    'Fewer surveys versus baseline',
    'Fewer surveys versus established',
    'Colony ends below protected supply floors',
  ];
  const reasons = trialReasons(failures);
  expect(reasons).toHaveLength(3);
  expect(reasons[0]).toContain('5%');
  expect(reasons[1]).toContain('missed field surveys');
  expect(reasons[2]).toContain('upkeep');
  expect(failures).toHaveLength(5);
});
it('labels real insight differences rather than presenting evaluation score as a resource', () => {
  const report = {
    means: { learned: { insight: 114 }, survey: { insight: 100 } },
  } as Evaluation;
  expect(insightComparison(report)).toBe(
    '14.0% more team insight than fixed control in these matching trials.',
  );
  report.means.survey.insight = 0;
  expect(insightComparison(report)).toContain('114.0 team insight versus 0.0');
});

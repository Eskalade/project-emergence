import { describe, it, expect } from 'vitest';
import { initialEconomyState } from './economy';
import {
  initialHabitat,
  configureHabitat,
  chooseHabitatZone,
  tideAt,
} from './habitat';
import { advanceEconomy } from './advance';
import { structures } from '../content/structures';
import { loadSave, saveToString } from './save';
import { newLearner, runEpisode } from './learning';
import {
  adoptPolicy,
  revertPolicy,
  observation,
  modelHash,
  evidenceFailures,
  validSlot,
  prepareLivePolicy,
  contextKey,
  legalActions,
  type Evidence,
  type TableModel,
  type Scorecard,
} from './policyModel';
function fixture() {
  return {
    ...structuredClone(initialEconomyState),
    resources: {
      nutrients: 300,
      energy: 200,
      biomass: 0,
      insight: 0,
      population: 5,
    },
    habitat: { ...initialHabitat(), team: 4 },
  };
}
// Synthetic passing evidence exercises authorization/rollback paths only. It is
// never a measured result, shipped model, or production adoption certificate.
function proof(state = fixture()) {
  const model: TableModel = { version: 2, q: {}, visits: {} };
  model.q[observation(state)] = [0, 10, 0];
  model.visits[observation(state)] = [0, 18000, 0];
  const base: Scorecard = {
    score: 100,
    insight: 100,
    discoveries: 3,
    interrupted: 0,
    switches: 10,
    endingNutrients: 30,
    endingEnergy: 20,
    minimumNutrients: 20,
    minimumEnergy: 10,
    maxPopulation: 5,
  };
  const evidence: Evidence = {
    version: 2,
    context: contextKey(state),
    modelHash: modelHash(model),
    ids: Array.from({ length: 12 }, (_, i) => 90000 + i),
    trainingEpisodes: 1000,
    trainingUpdates: 18000,
    nutrientFloor: 20,
    energyFloor: 10,
    population: [5, 6],
    nutrients: [100, 500],
    energy: [100, 400],
    pairs: Array.from({ length: 12 }, () => ({
      candidate: { ...base, score: 110, insight: 110 },
      baseline: { ...base },
      established: { ...base },
    })),
  };
  return { model, evidence };
}
describe('evaluated policy deployment', () => {
  it('rejects failed/incomplete/development/corrupt evidence and mismatched contexts or supplies', () => {
    const state = fixture(),
      { model, evidence } = proof(state);
    expect(
      adoptPolicy(state, model, { ...evidence, trainingEpisodes: 999 }),
    ).toBe(state);
    expect(
      adoptPolicy(state, model, {
        ...evidence,
        ids: Array.from({ length: 12 }, (_, i) => 20000 + i),
      }),
    ).toBe(state);
    const failed = structuredClone(evidence);
    failed.pairs[0]!.candidate.endingEnergy = 0;
    expect(evidenceFailures(failed)).toContain(
      'Colony ends below protected supply floors',
    );
    expect(adoptPolicy(state, model, failed)).toBe(state);
    const regress = structuredClone(evidence);
    regress.pairs[0]!.candidate.score = 0;
    expect(evidenceFailures(regress)).toContain(
      'Paired objective regression versus baseline',
    );
    expect(adoptPolicy(state, { ...model, q: {} }, evidence)).toBe(state);
    expect(
      adoptPolicy({ ...state, structures: { membrane: 1 } }, model, evidence)
        .habitat!.mode,
    ).toBe('manual');
    expect(
      adoptPolicy(
        { ...state, resources: { ...state.resources, energy: 50 } },
        model,
        evidence,
      ).habitat!.mode,
    ).toBe('manual');
    expect(configureHabitat(state, { mode: 'learned' })).toBe(state);
    expect(validSlot({ model, evidence: null })).toBe(false);
  });
  it('holds frozen learned decisions for 15 seconds while permitting immediate manual takeover and reversion', () => {
    const state = fixture(),
      { model, evidence } = proof(state);
    const adopted = adoptPolicy(state, model, evidence);
    expect(adopted.habitat!.mode).toBe('learned');
    model.q[observation(state)]![1] = 999; // Input model cannot mutate deployed values.
    const first = advanceEconomy(adopted, structures, 250);
    expect(first.habitat!.action).toBe('mixed');
    expect(first.learnedPolicy).toBe(adopted.learnedPolicy); // No table clone every tick.
    const near = advanceEconomy(first, structures, 14500);
    expect(near.habitat!.decisionUntilMs).toBe(15000);
    expect(near.habitat!.action).toBe('mixed');
    const boundary = advanceEconomy(near, structures, 500);
    expect(boundary.habitat!.decisionUntilMs).toBe(30000);
    const manual = configureHabitat(near, {
      mode: 'manual',
      action: 'explore',
    });
    expect(prepareLivePolicy(manual)).toBe(manual);
    expect(manual.habitat!.action).toBe('explore');
    expect(revertPolicy(near).habitat!.mode).toBe('manual');
    const changed = { ...near, structures: { membrane: 1 } };
    const paused = advanceEconomy(changed, structures, 250);
    expect(paused.habitat!.mode).toBe('fixed');
    expect(
      paused.history!.some((e) => e.message.includes('Learned control paused')),
    ).toBe(true);
    expect(
      prepareLivePolicy({
        ...near,
        resources: { ...near.resources, population: 7 },
      }).habitat!.mode,
    ).toBe('fixed');
  });
  it('round trips adopted and previous policy saves, restores a matching previous policy, and rejects corrupt tables', () => {
    const state = fixture(),
      { model, evidence } = proof(state);
    const first = adoptPolicy(state, model, evidence);
    const distinct = structuredClone(model);
    distinct.q[observation(state)]![1] = 11;
    const second = adoptPolicy(first, distinct, {
      ...evidence,
      modelHash: modelHash(distinct),
    });
    expect(revertPolicy(second).learnedPolicy).toBe(first.learnedPolicy);
    const loaded = loadSave(
      saveToString({ schemaVersion: 1, timestamp: 1, economy: second }),
    ).economy;
    expect(loaded).toEqual({ ...second, simulationSeconds: 0 });
    expect(advanceEconomy(loaded, structures, 1000)).toEqual(
      advanceEconomy(second, structures, 1000),
    );
    const corrupt = structuredClone(second);
    Object.assign(corrupt.learnedPolicy!.model, { q: {} });
    expect(() =>
      loadSave(
        saveToString({ schemaVersion: 1, timestamp: 1, economy: corrupt }),
      ),
    ).toThrow();
    const unlocked = structuredClone(first);
    unlocked.habitat!.progress = {
      zone: 'shallows',
      lagoonUnlocked: true,
      surveys: { incoming: 8, calm: 8, receding: 8 },
    };
    expect(
      prepareLivePolicy(chooseHabitatZone(unlocked, 'lagoon')).habitat!.mode,
    ).toBe('fixed');
  });
  it('uses reserve budgeting without looking at future tides and keeps spending safeguards during a held action', () => {
    const state = fixture();
    expect(
      legalActions(4, {
        ...state,
        resources: { ...state.resources, nutrients: 21, energy: 11 },
      }),
    ).toEqual(['gather']);
    expect(legalActions(4, state)).toContain('explore');
    const { model, evidence } = proof(state);
    const adopted = advanceEconomy(
      adoptPolicy(state, model, evidence),
      structures,
      250,
    );
    adopted.resources.nutrients = 20;
    adopted.resources.energy = 10;
    const limited = advanceEconomy(adopted, structures, 250);
    expect(limited.habitat!.action).toBe('mixed');
    expect(limited.habitat!.interrupted).toBe(true);
    expect(limited.habitat!.metrics.nutrientsSpent).toBe(
      adopted.habitat!.metrics.nutrientsSpent,
    );
  });
});

it('compares an established model through the real runtime, including population-triggered fallback', () => {
  const state = fixture();
  state.resources.biomass = 10;
  const { model, evidence } = proof(state);
  evidence.population = [5, 5.001];
  const active = adoptPolicy(state, model, evidence);
  const expected = advanceEconomy(
    active,
    structures,
    3 * tideAt(active.habitat!).cycleMs,
  );
  const result = runEpisode(active, newLearner(), 'established');
  expect(expected.habitat!.mode).toBe('fixed');
  expect(result.endingNutrients).toBeCloseTo(expected.resources.nutrients, 8);
  expect(result.endingEnergy).toBeCloseTo(expected.resources.energy, 8);
  expect(result.insight).toBeCloseTo(expected.habitat!.metrics.insight, 8);
});

it('retains every performance threshold for v3 and binds evidence to its fitted parameters and full training objective', () => {
  const state = fixture(),
    old = proof(state);
  const model = {
    ...newLearner(),
    parameters: [400, 350, 400, 350, 400, 350, 0],
    episodes: 1000,
    experiences: 18000,
    generations: 10,
  };
  const evidence: Evidence = {
    ...old.evidence,
    version: 3,
    ids: Array.from({ length: 12 }, (_, i) => 190000 + i),
    trainingObjective: 'episode',
    modelHash: modelHash(model),
  };
  expect(adoptPolicy(state, model, evidence).habitat!.mode).toBe('learned');
  for (const [key, value] of [
    ['score', 104.99],
    ['insight', 94.99],
    ['discoveries', 2.99],
    ['switches', 11.01],
    ['interrupted', 2.01],
    ['endingEnergy', 9.99],
    ['endingNutrients', 19.99],
  ] as const) {
    const bad = structuredClone(evidence);
    for (const p of bad.pairs) p.candidate[key] = value;
    expect(adoptPolicy(state, model, bad)).toBe(state);
  }
  const equality = structuredClone(evidence);
  for (const p of equality.pairs) p.candidate.score = 105;
  expect(evidenceFailures(equality)).toEqual([]);
  expect(
    adoptPolicy(
      state,
      { ...model, parameters: [0, 0, 0, 0, 0, 0, 0] },
      evidence,
    ),
  ).toBe(state);
  expect(
    adoptPolicy(state, model, { ...evidence, trainingObjective: 'immediate' }),
  ).toBe(state);
  const active = adoptPolicy(state, model, evidence);
  expect(
    loadSave(saveToString({ schemaVersion: 1, timestamp: 1, economy: active }))
      .economy.learnedPolicy,
  ).toEqual(active.learnedPolicy);
});

it('preserves old v2 model saves and safely pauses stale evidence instead of rejecting the colony', () => {
  const state = fixture(),
    { model, evidence } = proof(state);
  const old = adoptPolicy(state, model, evidence);
  old.learnedPolicy!.evidence.context = 'old v2 colony rules';
  const loaded = loadSave(
    saveToString({ schemaVersion: 1, timestamp: 1, economy: old }),
  ).economy;
  const next = advanceEconomy(loaded, structures, 250);
  expect(next.habitat!.mode).toBe('fixed');
  expect(next.resources.population).toBe(5);
  expect(next.learnedPolicy!.model).toEqual(model);
});

it('runs an actually qualified v3 model identically in frozen trials and live quarter-second control', async () => {
  const { readFileSync } = await import('node:fs');
  const raw = JSON.parse(
    readFileSync('docs/evidence/learning-v3-holdout.json', 'utf8'),
  ) as {
    results: {
      name: string;
      job: import('./learning').TrainingJob;
      report: import('./learning').Evaluation;
    }[];
  };
  const measured = raw.results.find((r) => r.name === 'sustainable')!;
  expect(measured.report.improved).toBe(true);
  const live = adoptPolicy(
    measured.job.snapshot,
    measured.job.learner,
    measured.report.evidence,
  );
  expect(live.habitat!.mode).toBe('learned');
  const expected = runEpisode(
    measured.job.snapshot,
    measured.job.learner,
    'learned',
  );
  const after = advanceEconomy(
    live,
    structures,
    3 * tideAt(live.habitat!).cycleMs,
  );
  expect(after.resources.nutrients).toBeCloseTo(expected.endingNutrients, 8);
  expect(after.resources.energy).toBeCloseTo(expected.endingEnergy, 8);
  expect(after.habitat!.metrics.insight).toBeCloseTo(expected.insight, 8);
  expect(after.habitat!.metrics.interruptedSeconds).toBe(expected.interrupted);
  expect(after.learnedPolicy).toBe(live.learnedPolicy);
  const resumed = adoptPolicy(
    configureHabitat(live, { mode: 'manual', action: 'gather' }),
    measured.job.learner,
    measured.report.evidence,
  );
  expect(resumed.previousLearnedPolicy).toBeUndefined();
  expect(revertPolicy(resumed).habitat!.mode).toBe('manual');
  const established = runEpisode(live, newLearner(), 'established');
  expect(established.endingNutrients).toBeCloseTo(expected.endingNutrients, 8);
  expect(established.insight).toBeCloseTo(expected.insight, 8);
  expect(
    configureHabitat(after, { mode: 'manual', action: 'gather' }).habitat!.mode,
  ).toBe('manual');
});

it('keeps manual takeover recoverable when the same evaluated policy is resumed', () => {
  const state = fixture(),
    { model, evidence } = proof(state);
  const adopted = adoptPolicy(state, model, evidence);
  expect(adoptPolicy(adopted, model, evidence)).toBe(adopted);
  const manual = configureHabitat(adopted, {
    mode: 'manual',
    action: 'explore',
  });
  const resumed = adoptPolicy(manual, model, evidence);
  expect(resumed.previousLearnedPolicy).toBeUndefined();
  expect(revertPolicy(resumed).habitat!.mode).toBe('manual');
  expect(revertPolicy(resumed).habitat!.action).toBe('explore');
});

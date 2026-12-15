import { describe, it, expect } from 'vitest';
import { initialEconomyState } from './economy';
import { initialHabitat } from './habitat';
import {
  evidenceFailures,
  observation,
  parameterAction,
  INITIAL_PARAMETERS,
} from './policyModel';
import {
  startTraining,
  trainEpisode,
  evaluate,
  TRAINING_EPISODES,
  serializeJob,
  loadJob,
  chooseAction,
  newLearner,
  scenario,
  runEpisode,
} from './learning';
function fixture() {
  return {
    ...structuredClone(initialEconomyState),
    resources: {
      nutrients: 25,
      energy: 15,
      biomass: 0,
      insight: 0,
      population: 5,
    },
    habitat: { ...initialHabitat(), team: 4 },
  };
}
function train(state = fixture(), immediate = false) {
  let job = startTraining(state, immediate ? 'immediate' : 'episode');
  for (let i = 0; i < TRAINING_EPISODES; i++) job = trainEpisode(job);
  return job;
}
describe('episodic policy learning', () => {
  it('learns parameters from experienced episode returns and resumes exactly across partial candidate/generation boundaries', () => {
    const live = fixture(),
      copy = structuredClone(live);
    let job = startTraining(live);
    for (let i = 0; i < 103; i++) {
      const before = serializeJob(job),
        next = trainEpisode(job);
      if ([0, 2, 3, 98, 99, 102].includes(i))
        expect(trainEpisode(loadJob(serializeJob(job)))).toEqual(next);
      expect(serializeJob(job)).toBe(before);
      job = next;
    }
    expect(job.learner.parameters).not.toEqual(INITIAL_PARAMETERS);
    expect(job.learner.generations).toBe(1);
    expect(job.learner.experiences).toBeGreaterThan(1800);
    expect(live).toEqual(copy);
  });
  it('distinguishes supply situations collapsed by v2, without seeing the seed or future schedule', () => {
    const a = fixture();
    a.resources.nutrients = 300;
    a.resources.energy = 85;
    const b = structuredClone(a);
    b.resources.energy = 200;
    expect(observation(a)).toBe(observation(b)); // v2 could not express different responses here.
    const parameters = [50, 100, 50, 50, 20, 10, 0];
    expect(parameterAction(parameters, a)).toBe('mixed');
    expect(parameterAction(parameters, b)).toBe('explore');
    const action = parameterAction(parameters, a);
    a.habitat.seed++;
    a.habitat.elapsedMs = 5000;
    expect(parameterAction(parameters, a)).toBe(action);
  });
  it('uses experienced reward rather than a preset tidal script to fit the next generation', () => {
    let job = startTraining(fixture());
    for (let i = 0; i < 99; i++) job = trainEpisode(job);
    const inverse = structuredClone(job);
    inverse.search.pool = inverse.search.pool.map((p) => ({
      ...p,
      score: -p.score,
    }));
    expect(trainEpisode(job).learner.parameters).not.toEqual(
      trainEpisode(inverse).learner.parameters,
    );
    expect(newLearner(987).parameters).toEqual(newLearner().parameters); // Same phase-neutral initial policy.
  });
  it('outperforms neutral and short-sighted controls on development data while keeping actual accounting frozen', () => {
    const job = train(),
      cold = startTraining(fixture()),
      report = evaluate(job, 'validation');
    const frozen = serializeJob(job),
      myopic = evaluate(train(fixture(), true), 'validation');
    expect(report.means.learned.score).toBeGreaterThan(
      report.means.survey.score * 1.05,
    );
    expect(report.means.learned.score).toBeGreaterThan(
      evaluate(cold, 'validation').means.learned.score,
    );
    expect(report.means.learned.score).toBeGreaterThan(
      myopic.means.learned.score,
    );
    expect(report.means.learned.discoveries).toBe(3);
    expect(report.means.learned.interrupted).toBe(0);
    expect(report.means.learned.switches).toBeLessThan(
      report.means.survey.switches,
    );
    expect(evidenceFailures(report.evidence)).toContain(
      'Incomplete or incompatible held-out evidence',
    );
    expect(serializeJob(job)).toBe(frozen);
    for (const row of report.rows)
      for (const [name, out] of Object.entries(row.outcomes)) {
        if (name !== 'legacy')
          expect(out.insight).toBeLessThanOrEqual(
            out.nutrientCost * 0.64 + 1e-7,
          );
        expect(out.minimumNutrients).toBeGreaterThanOrEqual(0);
        expect(out.minimumEnergy).toBeGreaterThanOrEqual(0);
      }
    expect(report.means.legacy.discoveries).toBe(0);
    expect(evaluate(job, 'validation')).toEqual(report);
  }, 30000);
  it('rejects incompatible/corrupt optimizer checkpoints and counts actual experience rather than inventing table updates', () => {
    const job = startTraining(fixture());
    for (const corrupt of [
      { ...job, version: 2 },
      { ...job, search: { ...job.search, sigma: [] } },
      { ...job, learner: { ...job.learner, parameters: [null] } },
    ])
      expect(() => loadJob(JSON.stringify(corrupt))).toThrow();
    const one = fixture();
    one.habitat.team = 1;
    one.resources.nutrients = 200;
    one.resources.energy = 100;
    expect(chooseAction(newLearner(), one).action).not.toBe('mixed');
    let seeded = { ...job, learner: newLearner(987) };
    let standard = job;
    for (let i = 0; i < 5; i++) {
      seeded = trainEpisode(seeded);
      standard = trainEpisode(standard);
    }
    expect(seeded.search.candidate).not.toEqual(standard.search.candidate);
  });
  it('preserves starting scenarios, historical metrics and paired aggregation', () => {
    const state = fixture();
    state.structures = { membrane: 1, ribosome: 1 };
    const job = startTraining(state),
      saved = serializeJob(job),
      start = scenario(state, 40000),
      copy = structuredClone(start);
    const result = runEpisode(start, job.learner, 'survey');
    expect(start).toEqual(copy);
    expect(serializeJob(job)).toBe(saved);
    start.habitat!.metrics.insight = 999;
    expect(runEpisode(start, job.learner, 'survey')).toEqual(result);
    const report = evaluate(job, 'validation');
    expect(evaluate(job, 'validation')).toEqual(report);
    expect(report.means.legacy.insight).toBeCloseTo(
      report.rows.reduce((sum, r) => sum + r.outcomes.legacy.insight, 0) / 12,
    );
  });
});

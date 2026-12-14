import { EXPLORATION_RATE } from '../content/allocations';
import { actions, tidalPhases, type ForageAction } from '../content/habitat';
import { policies } from '../content/policies';
import { upgradeDefinitions } from '../content/upgradeDefinitions';
import { structures } from '../content/structures';
import { advanceEconomy } from './advance';
import type { EconomyState } from './economy';
import {
  fixedDecision,
  surveyDecision,
  initialHabitat,
  tideAt,
  discoveryCount,
} from './habitat';
import { validateSaveData } from './save';
import {
  contextKey,
  selectAction,
  validModel,
  modelHash,
  evidenceFailures,
  policyMismatch,
  prepareLivePolicy,
  POLICY_DWELL_MS,
  type SearchModel,
  INITIAL_PARAMETERS,
  type Evidence,
  type Scorecard,
} from './policyModel';
export { observation, contextKey, legalActions } from './policyModel';
export const LEARNING_VERSION = 3;
export const TRAINING_EPISODES = 1000;
export const SEARCH_POPULATION = 25,
  SEARCH_CASES = 4,
  ELITE_COUNT = 5;
export const TRAIN_START = 30000,
  VALIDATION_START = 40000,
  HOLDOUT_START = 190000;
export interface Learner extends SearchModel {
  rng: number;
}
export interface SearchCandidate {
  parameters: number[];
  score: number;
  discoveries: number;
}
export interface SearchState {
  mean: number[];
  sigma: number[];
  pool: SearchCandidate[];
  candidate: number[];
  scores: number[];
  surveyCounts: number[];
}
export interface TrainingJob {
  version: 3;
  snapshot: EconomyState;
  context: string;
  learner: Learner;
  search: SearchState;
}
export interface Outcome extends Scorecard {
  firstReturn: number;
  firstDiscoveries: number;
  nutrientCost: number;
  energyCost: number;
  fallback: number;
  actions: number[];
  phaseActions: number[];
}
export type PolicyName =
  | 'learned'
  | 'untrained'
  | 'fixed'
  | 'survey'
  | 'established'
  | 'legacy'
  | ForageAction;
export const CONTROLLERS: PolicyName[] = [
  'learned',
  'untrained',
  'fixed',
  'survey',
  'established',
  'gather',
  'mixed',
  'explore',
  'legacy',
];
export function newLearner(
  seed = 123456789,
  objective: Learner['objective'] = 'episode',
): Learner {
  return {
    version: 3,
    objective,
    parameters: [...INITIAL_PARAMETERS],
    rng: seed >>> 0,
    episodes: 0,
    experiences: 0,
    generations: 0,
  };
}
export function random(rng: { rng: number }) {
  rng.rng = (Math.imul(rng.rng, 1664525) + 1013904223) >>> 0;
  return rng.rng / 4294967296;
}
export function startTraining(
  snapshot: EconomyState,
  objective: Learner['objective'] = 'episode',
): TrainingJob {
  if (!snapshot.habitat?.team)
    throw new Error('Assign a habitat team before rehearsing.');
  if (!validateSaveData({ schemaVersion: 1, timestamp: 1, economy: snapshot }))
    throw new Error('Invalid training snapshot.');
  return {
    version: 3,
    search: {
      mean: [...INITIAL_PARAMETERS],
      sigma: Array(7).fill(45),
      pool: [],
      candidate: [...INITIAL_PARAMETERS],
      scores: [],
      surveyCounts: [],
    },
    snapshot: structuredClone(snapshot),
    context: contextKey(snapshot),
    learner: newLearner(123456789, objective),
  };
}
export function chooseAction(learner: Learner, state: EconomyState) {
  return selectAction(learner, state);
}
export function scenario(snapshot: EconomyState, id: number) {
  const state = structuredClone(snapshot),
    h = state.habitat!;
  const rng = { rng: (Math.imul(id + 1, 2654435761) ^ 0x91e10da5) >>> 0 };
  h.seed = Math.floor(random(rng) * 4294967296);
  h.elapsedMs =
    Math.floor(random(rng) * Math.floor(tideAt(h).cycleMs / 5000)) * 5000;
  h.mode = 'manual';
  h.action = 'gather';
  h.metrics = initialHabitat().metrics;
  h.interrupted = false;
  state.resources.nutrients =
    h.nutrientFloor +
    Math.max(10, snapshot.resources.nutrients - h.nutrientFloor) *
      (0.25 + 1.5 * random(rng));
  state.resources.energy =
    h.energyFloor +
    Math.max(5, snapshot.resources.energy - h.energyFloor) *
      (0.25 + 1.5 * random(rng));
  state.history = [];
  state.remainderMs = 0;
  return state;
}
function modifiers(s: EconomyState) {
  return [
    ...policies.filter((p) => s.policies[p.id]),
    ...upgradeDefinitions.filter((p) => s.upgrades?.[p.id]),
  ];
}
export function transition(
  state: EconomyState,
  action: ForageAction,
  onStep?: (s: EconomyState) => void,
  preserveControl = false,
) {
  let next: EconomyState = preserveControl
    ? state
    : {
        ...state,
        habitat: { ...state.habitat!, mode: 'manual', action },
      };
  const active = modifiers(state);
  for (let i = 0; i < 20; i++) {
    next = advanceEconomy(next, structures, 250, active);
    onStep?.(next);
  }
  return next;
}
export function intervalReward(before: EconomyState, after: EconomyState) {
  const a = before.habitat!,
    b = after.habitat!;
  const penalty =
    a.goal === 'discovery' ? 0.1 : a.goal === 'reserves' ? 0.8 : 0.4;
  return (
    b.metrics.insight -
    a.metrics.insight +
    12 * (discoveryCount(b) - discoveryCount(a)) -
    penalty * (b.metrics.interruptedSeconds - a.metrics.interruptedSeconds)
  );
}
export function runEpisode(
  start: EconomyState,
  learner: Learner,
  controller: PolicyName,
): Outcome {
  let state = structuredClone(start);
  state.habitat!.metrics = initialHabitat().metrics;
  const initialDiscoveries = discoveryCount(state.habitat!);
  const legacyTeam = controller === 'legacy' ? state.habitat!.team : 0;
  const legacyRate =
    legacyTeam *
    (EXPLORATION_RATE.insight +
      modifiers(state).reduce(
        (n, m) => n + (m.modifier.allocationBonus?.exploration?.insight ?? 0),
        0,
      ));
  if (controller === 'legacy') {
    state.allocations.exploration += legacyTeam;
    state.habitat!.team = 0;
  }
  const established =
    start.learnedPolicy && !policyMismatch(start, start.learnedPolicy)
      ? start.learnedPolicy.model
      : null;
  const replayEstablished = controller === 'established' && !!established;
  if (replayEstablished)
    state.habitat = {
      ...state.habitat!,
      mode: 'learned',
      decisionUntilMs: state.habitat!.elapsedMs,
    };
  const length = (3 * tideAt(state.habitat!).cycleMs) / 5000;
  const out: Outcome = {
    score: 0,
    firstReturn: 0,
    firstDiscoveries: 0,
    insight: 0,
    discoveries: 0,
    interrupted: 0,
    switches: 0,
    endingNutrients: 0,
    endingEnergy: 0,
    minimumNutrients: state.resources.nutrients,
    minimumEnergy: state.resources.energy,
    maxPopulation: state.resources.population,
    nutrientCost: 0,
    energyCost: 0,
    fallback: 0,
    actions: [0, 0, 0],
    phaseActions: Array(9).fill(0),
  };
  let action: ForageAction = 'gather',
    previous: ForageAction = 'gather';
  const dwell = POLICY_DWELL_MS / 5000;
  for (let step = 0; step < length; step++) {
    const modelController =
      controller === 'learned' || controller === 'untrained';
    if (replayEstablished) {
      state = prepareLivePolicy(state);
      action = state.habitat!.action;
    } else if (!modelController || step % dwell === 0) {
      if (controller === 'learned') {
        const choice = chooseAction(learner, state);
        action = choice.action;
        if (choice.fallback) out.fallback++;
      } else if (controller === 'untrained') {
        action = selectAction(newLearner(), state).action;
        out.fallback++;
      } else if (controller === 'survey') {
        action = surveyDecision(state.habitat!, state.resources).action;
        out.fallback++;
      } else if (controller === 'fixed')
        action = fixedDecision(state.habitat!, state.resources).action;
      else if (controller === 'established')
        action = surveyDecision(state.habitat!, state.resources).action;
      else action = controller === 'legacy' ? 'gather' : controller;
    }
    let intervalSwitches =
      !replayEstablished && step > 0 && action !== previous ? 1 : 0;
    if (!replayEstablished || step === 0) previous = action;
    out.actions[actions.indexOf(action)]!++;
    out.phaseActions[
      tidalPhases.findIndex((p) => p.id === tideAt(state.habitat!).phase.id) *
        3 +
        actions.indexOf(action)
    ]!++;
    const next = transition(
      state,
      action,
      (s) => {
        if (replayEstablished && s.habitat!.action !== previous) {
          intervalSwitches++;
          previous = s.habitat!.action;
        }
        out.minimumNutrients = Math.min(
          out.minimumNutrients,
          s.resources.nutrients,
        );
        out.minimumEnergy = Math.min(out.minimumEnergy, s.resources.energy);
        out.maxPopulation = Math.max(out.maxPopulation, s.resources.population);
      },
      replayEstablished,
    );
    out.switches += intervalSwitches;
    const reward =
      (controller === 'legacy' ? legacyRate * 5 : intervalReward(state, next)) -
      intervalSwitches * 0.25;
    out.score += reward;
    if (step < dwell) {
      out.firstReturn += reward;
      out.firstDiscoveries = discoveryCount(next.habitat!) - initialDiscoveries;
    }
    state = next;
  }
  const m = state.habitat!.metrics;
  return {
    ...out,
    insight: controller === 'legacy' ? legacyRate * length * 5 : m.insight,
    discoveries: discoveryCount(state.habitat!) - initialDiscoveries,
    interrupted: m.interruptedSeconds,
    nutrientCost: m.nutrientsSpent,
    energyCost: m.energySpent,
    endingNutrients: state.resources.nutrients,
    endingEnergy: state.resources.energy,
  };
}
function normal(rng: { rng: number }) {
  return (
    Math.sqrt(-2 * Math.log(Math.max(1e-9, random(rng)))) *
    Math.cos(2 * Math.PI * random(rng))
  );
}
// Whole-episode policy search: all candidates in one generation experience the
// same four training worlds, so a lucky tide cannot win their comparison.
export function trainEpisode(job: TrainingJob): TrainingJob {
  if (job.learner.episodes >= TRAINING_EPISODES) return job;
  const learner = { ...job.learner },
    search = { ...job.search };
  const generation = Math.floor(
    learner.episodes / (SEARCH_POPULATION * SEARCH_CASES),
  );
  const caseIndex = learner.episodes % SEARCH_CASES;
  const start = scenario(
    job.snapshot,
    TRAIN_START + generation * 100 + caseIndex,
  );
  const result = runEpisode(
    start,
    { ...learner, parameters: search.candidate },
    'learned',
  );
  learner.episodes++;
  learner.experiences += (3 * tideAt(start.habitat!).cycleMs) / POLICY_DWELL_MS;
  search.scores = [
    ...search.scores,
    learner.objective === 'episode' ? result.score : result.firstReturn,
  ];
  search.surveyCounts = [
    ...search.surveyCounts,
    learner.objective === 'episode'
      ? result.discoveries
      : result.firstDiscoveries,
  ];
  if (search.scores.length === SEARCH_CASES) {
    search.pool = [
      ...search.pool,
      {
        parameters: search.candidate,
        score: search.scores.reduce((a, b) => a + b, 0) / SEARCH_CASES,
        discoveries:
          search.surveyCounts.reduce((a, b) => a + b, 0) / SEARCH_CASES,
      },
    ];
    search.scores = [];
    search.surveyCounts = [];
    if (search.pool.length === SEARCH_POPULATION) {
      const elite = [...search.pool]
        .sort((a, b) => b.discoveries - a.discoveries || b.score - a.score)
        .slice(0, ELITE_COUNT);
      search.mean = search.mean.map(
        (_, i) =>
          elite.reduce((sum, c) => sum + c.parameters[i]!, 0) / ELITE_COUNT,
      );
      search.sigma = search.sigma.map((_, i) =>
        Math.max(
          12,
          Math.sqrt(
            elite.reduce(
              (sum, c) => sum + (c.parameters[i]! - search.mean[i]!) ** 2,
              0,
            ) / ELITE_COUNT,
          ),
        ),
      );
      learner.parameters = [...search.mean];
      learner.generations++;
      search.pool = [];
      search.candidate = [...search.mean];
    } else
      search.candidate = search.mean.map((m, i) =>
        Math.max(0, Math.min(500, m + normal(learner) * search.sigma[i]!)),
      );
  }
  return { ...job, learner, search };
}
export interface Evaluation {
  protocol: 3;
  split: 'validation' | 'holdout';
  rows: { id: number; outcomes: Record<PolicyName, Outcome> }[];
  means: Record<PolicyName, Outcome>;
  improved: boolean;
  failures: string[];
  evidence: Evidence;
}
export function evaluateScenario(
  job: TrainingJob,
  id: number,
): Evaluation['rows'][number] {
  const start = scenario(job.snapshot, id);
  return {
    id,
    outcomes: Object.fromEntries(
      CONTROLLERS.map((name) => [name, runEpisode(start, job.learner, name)]),
    ) as Record<PolicyName, Outcome>,
  };
}
export function summarizeEvaluation(
  rows: Evaluation['rows'],
  split: Evaluation['split'],
  job: TrainingJob,
): Evaluation {
  if (rows.length !== 12)
    throw new Error('Evaluation requires all paired scenarios');
  const means = Object.fromEntries(
    CONTROLLERS.map((name) => {
      const result = {
        ...rows[0]!.outcomes[name],
        actions: [0, 0, 0],
        phaseActions: Array(9).fill(0),
      };
      for (const key of Object.keys(result) as (keyof Outcome)[]) {
        if (key === 'actions' || key === 'phaseActions')
          result[key] = result[key].map(
            (_, i) =>
              rows.reduce((n, r) => n + r.outcomes[name][key][i]!, 0) / 12,
          );
        else
          result[key] =
            rows.reduce((n, r) => n + r.outcomes[name][key], 0) / 12;
      }
      return [name, result];
    }),
  ) as Record<PolicyName, Outcome>;
  const starts = rows.map((r) => scenario(job.snapshot, r.id));
  const range = (key: 'nutrients' | 'energy'): [number, number] => [
    Math.min(...starts.map((s) => s.resources[key])),
    Math.max(...starts.map((s) => s.resources[key])),
  ];
  const evidence: Evidence = {
    version: 3,
    context: job.context,
    modelHash: modelHash(job.learner),
    ids: rows.map((r) => r.id),
    trainingEpisodes: job.learner.episodes,
    trainingUpdates: job.learner.experiences,
    trainingObjective: job.learner.objective,
    nutrientFloor: job.snapshot.habitat!.nutrientFloor,
    energyFloor: job.snapshot.habitat!.energyFloor,
    population: [
      job.snapshot.resources.population,
      Math.max(
        ...rows.flatMap((r) =>
          Object.values(r.outcomes).map((o) => o.maxPopulation),
        ),
      ),
    ],
    nutrients: range('nutrients'),
    energy: range('energy'),
    pairs: rows.map((r) => ({
      candidate: r.outcomes.learned,
      baseline: r.outcomes.survey,
      established: r.outcomes.established,
    })),
  };
  // Development data can diagnose metrics but can never authorize adoption.
  const forAssessment = {
    ...evidence,
    ids: Array.from({ length: 12 }, (_, i) => HOLDOUT_START + i),
  };
  const failures = evidenceFailures(
    split === 'validation' ? forAssessment : evidence,
  );
  return {
    protocol: 3,
    split,
    rows,
    means,
    evidence,
    improved: failures.length === 0,
    failures,
  };
}
export function evaluate(
  job: TrainingJob,
  split: Evaluation['split'] = 'holdout',
) {
  return summarizeEvaluation(
    Array.from({ length: 12 }, (_, i) =>
      evaluateScenario(
        job,
        (split === 'validation' ? VALIDATION_START : HOLDOUT_START) + i,
      ),
    ),
    split,
    job,
  );
}
export function serializeJob(job: TrainingJob) {
  return JSON.stringify(job);
}
export function loadJob(raw: string): TrainingJob {
  if (raw.length > 2000000) throw new Error('Rehearsal too large');
  const j = JSON.parse(raw) as TrainingJob;
  if (
    !j ||
    j.version !== 3 ||
    !validModel(j.learner) ||
    j.learner.version !== 3 ||
    !validateSaveData({
      schemaVersion: 1,
      timestamp: 1,
      economy: j.snapshot,
    }) ||
    !j.snapshot.habitat?.team ||
    j.context !== contextKey(j.snapshot)
  )
    throw new Error(
      'Incompatible rehearsal; older versions are preserved separately.',
    );
  const s = j.search,
    l = j.learner;
  const vector = (v: unknown, lower: number, upper: number): v is number[] =>
    Array.isArray(v) &&
    v.length === 7 &&
    v.every((n) => Number.isFinite(n) && n >= lower && n <= upper);
  if (
    !Number.isSafeInteger(l.rng) ||
    l.rng < 0 ||
    l.rng > 0xffffffff ||
    !s ||
    !vector(s.mean, 0, 500) ||
    !vector(s.sigma, 12, 500) ||
    !vector(s.candidate, 0, 500) ||
    !Array.isArray(s.pool) ||
    s.pool.length !== Math.floor((l.episodes % 100) / 4) ||
    s.pool.some(
      (c) =>
        !c ||
        !vector(c.parameters, 0, 500) ||
        !Number.isFinite(c.score) ||
        Math.abs(c.score) > 1e6 ||
        !Number.isFinite(c.discoveries) ||
        c.discoveries < 0 ||
        c.discoveries > 3,
    ) ||
    !Array.isArray(s.scores) ||
    s.scores.length !== l.episodes % 4 ||
    s.scores.some((n) => !Number.isFinite(n) || Math.abs(n) > 1e6) ||
    !Array.isArray(s.surveyCounts) ||
    s.surveyCounts.length !== s.scores.length ||
    s.surveyCounts.some((n) => !Number.isFinite(n) || n < 0 || n > 3)
  )
    throw new Error('Invalid optimizer checkpoint');
  return j;
}

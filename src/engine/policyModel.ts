import { operatingDemand } from './flows';
import { structures } from '../content/structures';
import { policies } from '../content/policies';
import { upgradeDefinitions } from '../content/upgradeDefinitions';
import {
  SIM,
  POPULATION_UPKEEP,
  GATHER_RATES,
  EXPLORATION_RATE,
} from '../content/allocations';
import {
  actions,
  fieldSurveys,
  expedition,
  surveyEffortRequired,
  tidalPhases,
  lagoonPhases,
  lagoonProjectCost,
  type ForageAction,
} from '../content/habitat';
import { tideAt, surveyDecision } from './habitat';
import type { EconomyState } from './economy';

export const POLICY_VERSION = 3;
export const POLICY_DWELL_MS = 15000;
function checksum(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++)
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}
// Compute once, not once per live step. A content balance change invalidates old
// evidence; algorithm/control changes must increment POLICY_VERSION as well.
const RULESET = checksum(
  JSON.stringify({
    version: POLICY_VERSION,
    dwell: POLICY_DWELL_MS,
    structures: structures.map((s) => [s.id, s.production, s.upkeep]),
    modifiers: [...policies, ...upgradeDefinitions].map((p) => [
      p.id,
      p.modifier,
    ]),
    SIM,
    POPULATION_UPKEEP,
    GATHER_RATES,
    EXPLORATION_RATE,
    tidalPhases,
    lagoonPhases,
    expedition,
    surveyEffortRequired,
    lagoonProjectCost,
  }),
);

export interface TableModel {
  version: 2;
  q: Record<string, number[]>;
  visits: Record<string, number[]>;
}
export interface SearchModel {
  version: 3;
  objective: 'episode' | 'immediate';
  parameters: number[];
  episodes: number;
  experiences: number;
  generations: number;
}
export type PolicyModel = TableModel | SearchModel;
export const INITIAL_PARAMETERS = [50, 50, 50, 50, 50, 50, 20];
export function parameterAction(
  parameters: number[],
  state: EconomyState,
): ForageAction {
  const h = state.habitat!,
    phase = tideAt(h).phase.id;
  const i = tidalPhases.findIndex((p) => p.id === phase) * 2;
  const unfinished = (h.progress?.surveys[phase] ?? 0) < surveyEffortRequired;
  const discount = unfinished ? parameters[6]! : 0;
  const nutrients = Math.max(0, parameters[i]! - discount),
    energy = Math.max(0, parameters[i + 1]! - discount);
  const legal = legalActions(h.team, state),
    n = state.resources.nutrients - h.nutrientFloor,
    e = state.resources.energy - h.energyFloor;
  if (legal.includes('explore') && n >= nutrients && e >= energy)
    return 'explore';
  if (legal.includes('mixed') && n >= nutrients / 2 && e >= energy / 2)
    return 'mixed';
  return 'gather';
}
export interface Scorecard {
  score: number;
  insight: number;
  discoveries: number;
  interrupted: number;
  switches: number;
  endingNutrients: number;
  endingEnergy: number;
  minimumNutrients: number;
  minimumEnergy: number;
  maxPopulation: number;
}
export interface Evidence {
  version: 2 | 3;
  context: string;
  modelHash: string;
  ids: number[];
  trainingEpisodes: number;
  trainingUpdates: number;
  trainingObjective?: 'episode' | 'immediate';
  nutrientFloor: number;
  energyFloor: number;
  population: [number, number];
  nutrients: [number, number];
  energy: [number, number];
  pairs: {
    candidate: Scorecard;
    baseline: Scorecard;
    established: Scorecard;
  }[];
}
export interface PolicySlot {
  model: PolicyModel;
  evidence: Evidence;
  returnMode: 'manual' | 'fixed';
  returnAction: ForageAction;
}
const bin = (value: number, limits: number[]) =>
  limits.filter((n) => value >= n).length;
export function observation(state: EconomyState) {
  const h = state.habitat!,
    t = tideAt(h);
  const mask = fieldSurveys.reduce(
    (n, s, i) =>
      n +
      ((h.progress?.surveys[s.phase] ?? 0) >= surveyEffortRequired
        ? 1 << i
        : 0),
    0,
  );
  return `${h.progress?.zone ?? 'shallows'}/${t.phase.id}/${t.remainingMs <= 15000 ? 1 : 0}/${bin(state.resources.nutrients - h.nutrientFloor, [10, 40])}/${bin(state.resources.energy - h.energyFloor, [5, 15, 30, 60])}/${h.action}/${mask}`;
}
export function contextKey(state: EconomyState) {
  const sorted = (map: object) =>
    Object.fromEntries(
      Object.entries(map).sort(([a], [b]) => a.localeCompare(b)),
    );
  const h = state.habitat;
  return JSON.stringify({
    ruleset: RULESET,
    structures: sorted(state.structures),
    allocations: state.allocations,
    policies: sorted(state.policies),
    upgrades: sorted(state.upgrades ?? {}),
    team: h?.team,
    goal: h?.goal,
    nutrients: h?.nutrientFloor,
    energy: h?.energyFloor,
    zone: h?.progress?.zone ?? 'shallows',
  });
}
export function legalActions(
  team: number,
  state?: EconomyState,
): ForageAction[] {
  const physical: ForageAction[] =
    team === 1 ? ['gather', 'explore'] : [...actions];
  if (!state || !state.habitat) return physical;
  const h = state.habitat,
    seconds = POLICY_DWELL_MS / 1000;
  const upper = {
    ...state,
    resources: {
      ...state.resources,
      population:
        state.resources.population *
        Math.pow(1 + SIM.growthRate * 0.25, seconds / 0.25),
    },
  };
  const mods = [
    ...policies.filter((p) => state.policies[p.id]),
    ...upgradeDefinitions.filter((p) => state.upgrades?.[p.id]),
  ];
  const demand = operatingDemand(upper, structures, mods);
  const maxCost = h.progress?.zone === 'lagoon' ? 0.75 : 1.5;
  return physical.filter((a) => {
    const explorers =
      a === 'explore' ? team : a === 'mixed' ? Math.floor(team / 2) : 0;
    return (
      explorers === 0 ||
      (state.resources.nutrients - h.nutrientFloor >=
        seconds *
          (demand.nutrients + explorers * expedition.nutrients * maxCost) &&
        state.resources.energy - h.energyFloor >=
          seconds * (demand.energy + explorers * expedition.energy * maxCost))
    );
  });
}
export function selectAction(
  model: PolicyModel,
  state: EconomyState,
): { action: ForageAction; fallback: boolean } {
  if (model.version === 3)
    return {
      action: parameterAction(model.parameters, state),
      fallback: false,
    };
  const legal = legalActions(state.habitat!.team, state),
    key = observation(state),
    values = model.q[key] ?? [0, 0, 0],
    visits = model.visits[key] ?? [0, 0, 0];
  const candidates = legal.filter((a) => visits[actions.indexOf(a)]! >= 2);
  if (!candidates.length) {
    const base = surveyDecision(state.habitat!, state.resources).action;
    return { action: legal.includes(base) ? base : 'gather', fallback: true };
  }
  return {
    action: candidates.reduce((a, b) =>
      values[actions.indexOf(b)]! > values[actions.indexOf(a)]! ? b : a,
    ),
    fallback: false,
  };
}
export function modelHash(model: PolicyModel) {
  return checksum(
    JSON.stringify(
      model.version === 2
        ? { version: model.version, q: model.q, visits: model.visits }
        : {
            version: model.version,
            parameters: model.parameters,
            objective: model.objective,
            episodes: model.episodes,
            experiences: model.experiences,
            generations: model.generations,
          },
    ),
  ); // Corruption check, not an anti-cheat signature.
}
export function validModel(raw: unknown): raw is PolicyModel {
  if (!raw || typeof raw !== 'object') return false;
  const m = raw as PolicyModel;
  if (m.version === 3)
    return (
      ['episode', 'immediate'].includes(m.objective) &&
      Array.isArray(m.parameters) &&
      m.parameters.length === 7 &&
      m.parameters.every((n) => Number.isFinite(n) && n >= 0 && n <= 500) &&
      Number.isSafeInteger(m.episodes) &&
      m.episodes >= 0 &&
      m.episodes <= 1000 &&
      Number.isSafeInteger(m.experiences) &&
      m.experiences >= 18 * m.episodes &&
      m.experiences <= 24 * m.episodes &&
      Number.isSafeInteger(m.generations) &&
      m.generations === Math.floor(m.episodes / 100)
    );
  if (m.version !== 2) return false;
  for (const table of [m.q, m.visits]) {
    if (
      !table ||
      typeof table !== 'object' ||
      Array.isArray(table) ||
      Object.keys(table).length > 4320
    )
      return false;
    for (const [key, values] of Object.entries(table))
      if (
        !/^(shallows|lagoon)\/(incoming|calm|receding)\/[01]\/[012]\/[01234]\/(gather|mixed|explore)\/[0-7]$/.test(
          key,
        ) ||
        !Array.isArray(values) ||
        values.length !== 3 ||
        values.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e6) ||
        (table === m.visits &&
          values.some((v) => !Number.isSafeInteger(v) || v < 0))
      )
        return false;
  }
  return true;
}
export function evidenceFailures(e: Evidence): string[] {
  if (
    !e ||
    ![2, 3].includes(e.version) ||
    typeof e.context !== 'string' ||
    e.context.length > 10000 ||
    typeof e.modelHash !== 'string' ||
    !Array.isArray(e.ids) ||
    e.ids.length !== 12 ||
    e.ids.some((id, i) => id !== (e.version === 3 ? 190000 : 90000) + i) ||
    !Array.isArray(e.pairs) ||
    e.pairs.length !== 12
  )
    return ['Incomplete or incompatible held-out evidence'];
  if (
    ![e.nutrientFloor, e.energyFloor].every(
      (n) => Number.isFinite(n) && n >= 0,
    ) ||
    ![e.population, e.nutrients, e.energy].every(
      (range) =>
        Array.isArray(range) &&
        range.length === 2 &&
        range.every((n) => Number.isFinite(n) && n >= 0) &&
        range[0] <= range[1],
    )
  )
    return ['Invalid evaluation envelope'];
  const keys = [
    'score',
    'insight',
    'discoveries',
    'interrupted',
    'switches',
    'endingNutrients',
    'endingEnergy',
    'minimumNutrients',
    'minimumEnergy',
    'maxPopulation',
  ] as const;
  if (
    e.pairs.some(
      (p) =>
        !p ||
        [p.candidate, p.baseline, p.established].some(
          (s) =>
            !s ||
            keys.some(
              (k) => !Number.isFinite(s[k]) || (k !== 'score' && s[k] < 0),
            ),
        ),
    )
  )
    return ['Invalid comparison metrics'];
  const mean = (
    who: 'candidate' | 'baseline' | 'established',
    key: keyof Scorecard,
  ) => e.pairs.reduce((sum, p) => sum + p[who][key], 0) / 12;
  const failures: string[] = [];
  if (e.version === 3 && e.trainingObjective !== 'episode')
    failures.push('Training objective is not the full episode');
  if (
    e.trainingEpisodes !== 1000 ||
    !Number.isSafeInteger(e.trainingUpdates) ||
    e.trainingUpdates < 18000 ||
    e.trainingUpdates > 24000
  )
    failures.push('Training is incomplete');
  for (const baseline of ['baseline', 'established'] as const) {
    if (
      mean('candidate', 'score') <
        mean(baseline, 'score') + Math.abs(mean(baseline, 'score')) * 0.05 ||
      mean('candidate', 'score') <= mean(baseline, 'score')
    )
      failures.push(`Objective gain below 5% versus ${baseline}`);
    if (mean('candidate', 'discoveries') + 1e-8 < mean(baseline, 'discoveries'))
      failures.push(`Fewer surveys versus ${baseline}`);
    if (mean('candidate', 'insight') < mean(baseline, 'insight') * 0.95)
      failures.push(`Insight regression versus ${baseline}`);
    if (mean('candidate', 'interrupted') > mean(baseline, 'interrupted') + 2)
      failures.push(`Excess interruptions versus ${baseline}`);
    if (mean('candidate', 'switches') > mean(baseline, 'switches') + 1)
      failures.push(`Excess switching versus ${baseline}`);
    if (
      e.pairs.some(
        (p) =>
          p.candidate.score <
          p[baseline].score - Math.abs(p[baseline].score) * 0.2,
      )
    )
      failures.push(`Paired objective regression versus ${baseline}`);
  }
  if (
    e.pairs.some(
      (p) =>
        p.candidate.endingNutrients < e.nutrientFloor ||
        p.candidate.endingEnergy < e.energyFloor,
    )
  )
    failures.push('Colony ends below protected supply floors');
  return failures;
}
export function validSlot(raw: unknown): raw is PolicySlot {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as PolicySlot;
  const model = s.model;
  return (
    validModel(model) &&
    ['manual', 'fixed'].includes(s.returnMode) &&
    actions.includes(s.returnAction) &&
    !!s.evidence &&
    model.version === s.evidence.version &&
    (model.version === 2
      ? Object.keys(model.q).length === Object.keys(model.visits).length &&
        Object.keys(model.q).every((key) => Object.hasOwn(model.visits, key)) &&
        Object.values(model.visits)
          .flat()
          .reduce((a, b) => a + b, 0) === s.evidence.trainingUpdates
      : model.episodes === s.evidence.trainingEpisodes &&
        model.experiences === s.evidence.trainingUpdates &&
        model.generations === 10 &&
        model.objective === s.evidence.trainingObjective) &&
    s.evidence.modelHash === modelHash(model) &&
    evidenceFailures(s.evidence).length === 0
  );
}
export function policyMismatch(
  state: EconomyState,
  slot: PolicySlot,
  adopting = false,
): string | null {
  if (contextKey(state) !== slot.evidence.context)
    return 'Colony rules, build, team, goal, reserve or location changed';
  const pop = state.resources.population;
  if (
    pop < slot.evidence.population[0] - 1e-7 ||
    pop > slot.evidence.population[1] + 1e-7
  )
    return 'Population is outside evaluated conditions';
  if (
    adopting &&
    (state.resources.nutrients < slot.evidence.nutrients[0] ||
      state.resources.nutrients > slot.evidence.nutrients[1] ||
      state.resources.energy < slot.evidence.energy[0] ||
      state.resources.energy > slot.evidence.energy[1])
  )
    return 'Current supplies are outside the evaluated starting range';
  return null;
}
export function prepareLivePolicy(state: EconomyState): EconomyState {
  const h = state.habitat;
  if (h?.mode !== 'learned') return state;
  const slot = state.learnedPolicy;
  const mismatch = slot
    ? policyMismatch(state, slot)
    : 'No evaluated model is available';
  if (mismatch)
    return {
      ...state,
      history: [
        ...(state.history ?? []),
        {
          kind: 'habitat' as const,
          time: state.simulationSeconds ?? 0,
          message: `Learned control paused: ${mismatch}. Survey-aware fixed control restored.`,
        },
      ].slice(-60),
      habitat: {
        ...h,
        mode: 'fixed',
        reason: `Learned control paused: ${mismatch}.`,
      },
    };
  if (h.elapsedMs < (h.decisionUntilMs ?? 0)) return state;
  const choice = selectAction(slot!.model, state);
  return {
    ...state,
    habitat: {
      ...h,
      action: choice.action,
      decisionUntilMs: h.elapsedMs + POLICY_DWELL_MS,
      reason: choice.fallback
        ? 'Unfamiliar conditions: survey-aware fixed fallback.'
        : 'Frozen learned response within the reserve budget; held for 15 seconds. No random experiments.',
    },
  };
}
export function adoptPolicy(
  state: EconomyState,
  model: PolicyModel,
  evidence: Evidence,
): EconomyState {
  if (!state.habitat?.team || !evidence) return state;
  const existing = state.learnedPolicy;
  const samePolicy =
    !!existing &&
    existing.evidence.modelHash === evidence.modelHash &&
    existing.evidence.context === evidence.context;
  const continuing = samePolicy && state.habitat.mode === 'learned';
  const slot: PolicySlot = {
    model,
    evidence,
    returnMode: continuing
      ? existing.returnMode
      : state.habitat.mode === 'manual'
        ? 'manual'
        : 'fixed',
    returnAction: continuing ? existing.returnAction : state.habitat.action,
  };
  if (!validSlot(slot) || policyMismatch(state, slot, true)) return state;
  if (
    continuing &&
    JSON.stringify(existing.evidence) === JSON.stringify(evidence)
  )
    return state;
  const frozen = structuredClone(slot);
  return {
    ...state,
    ...(state.learnedPolicy && !samePolicy
      ? { previousLearnedPolicy: state.learnedPolicy }
      : {}),
    learnedPolicy: frozen,
    history: [
      ...(state.history ?? []),
      {
        kind: 'habitat' as const,
        time: state.simulationSeconds ?? 0,
        message:
          'Evaluated learned policy adopted. Manual takeover remains available.',
      },
    ].slice(-60),
    habitat: {
      ...state.habitat,
      mode: 'learned',
      decisionUntilMs: state.habitat.elapsedMs,
      reason: 'Evaluated candidate adopted explicitly.',
    },
  };
}
export function revertPolicy(state: EconomyState): EconomyState {
  if (!state.habitat || !state.learnedPolicy) return state;
  const previous = state.previousLearnedPolicy;
  if (previous && !policyMismatch(state, previous, true))
    return {
      ...state,
      history: [
        ...(state.history ?? []),
        {
          kind: 'habitat' as const,
          time: state.simulationSeconds ?? 0,
          message: 'Previous evaluated policy restored.',
        },
      ].slice(-60),
      learnedPolicy: previous,
      previousLearnedPolicy: state.learnedPolicy,
      habitat: {
        ...state.habitat,
        mode: 'learned',
        decisionUntilMs: state.habitat.elapsedMs,
        reason: 'Previous evaluated policy restored.',
      },
    };
  return {
    ...state,
    history: [
      ...(state.history ?? []),
      {
        kind: 'habitat' as const,
        time: state.simulationSeconds ?? 0,
        message: 'Learned policy reverted to previous manual/fixed control.',
      },
    ].slice(-60),
    habitat: {
      ...state.habitat,
      mode: state.learnedPolicy.returnMode,
      action: state.learnedPolicy.returnAction,
      reason: 'Previous manual/fixed control restored.',
    },
  };
}

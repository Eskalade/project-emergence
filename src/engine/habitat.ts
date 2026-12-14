import {
  expedition,
  lagoonPhases,
  surveyEffortRequired,
  fieldSurveys,
  lagoonProjectCost,
  type TidePhaseId,
  tidalPhases,
  type ForageAction,
  type ForageGoal,
} from '../content/habitat';
import type { EconomyState } from './economy';

export interface HabitatProgress {
  zone: 'shallows' | 'lagoon';
  surveys: Record<TidePhaseId, number>;
  lagoonUnlocked: boolean;
}
export function initialProgress(): HabitatProgress {
  return {
    zone: 'shallows',
    surveys: { incoming: 0, calm: 0, receding: 0 },
    lagoonUnlocked: false,
  };
}
export function discoveryCount(h: HabitatState) {
  return fieldSurveys.filter(
    (s) => (h.progress?.surveys[s.phase] ?? 0) >= surveyEffortRequired,
  ).length;
}
export interface HabitatState {
  progress?: HabitatProgress;
  id: 'tidal_shallows';
  seed: number;
  elapsedMs: number;
  team: number;
  mode: 'manual' | 'fixed' | 'learned';
  decisionUntilMs?: number;
  action: ForageAction;
  goal: ForageGoal;
  nutrientFloor: number;
  energyFloor: number;
  reason: string;
  interrupted: boolean;
  metrics: {
    insight: number;
    nutrientsGathered: number;
    energyGathered: number;
    nutrientsSpent: number;
    energySpent: number;
    interruptedSeconds: number;
  };
}
export function initialHabitat(): HabitatState {
  return {
    id: 'tidal_shallows',
    progress: initialProgress(),
    seed: 271828,
    elapsedMs: 0,
    team: 0,
    mode: 'manual',
    action: 'gather',
    goal: 'steady',
    nutrientFloor: 20,
    energyFloor: 10,
    reason: 'Manual gathering selected.',
    interrupted: false,
    metrics: {
      insight: 0,
      nutrientsGathered: 0,
      energyGathered: 0,
      nutrientsSpent: 0,
      energySpent: 0,
      interruptedSeconds: 0,
    },
  };
}
export function tideAt(h: HabitatState) {
  // Seeded, repeatable phase lengths; no live wall clock and no random draws.
  const lengths = [0, 1, 2].map(
    (i) => 30000 + ((h.seed >>> (i * 3)) % 3) * 5000,
  );
  const cycleMs = lengths.reduce((a, b) => a + b, 0);
  let within = h.elapsedMs % cycleMs;
  for (let i = 0; i < 3; i++) {
    const duration = lengths[i]!;
    if (within < duration)
      return {
        phase: (h.progress?.zone === 'lagoon' ? lagoonPhases : tidalPhases)[i]!,
        remainingMs: duration - within,
        cycleMs,
      };
    within -= duration;
  }
  throw new Error('Invalid tide clock');
}
export function fixedDecision(
  h: HabitatState,
  stocks: EconomyState['resources'],
): { action: ForageAction; reason: string } {
  const { phase } = tideAt(h);
  const buffer = h.goal === 'reserves' ? 60 : h.goal === 'discovery' ? 5 : 25;
  if (
    stocks.nutrients < h.nutrientFloor + buffer ||
    stocks.energy < h.energyFloor + buffer / 2
  )
    return {
      action: 'gather',
      reason: 'Building a buffer above your protected reserves.',
    };
  if (phase.id === 'incoming' && h.goal !== 'discovery')
    return {
      action: 'gather',
      reason: 'Using the incoming nutrient pulse to prepare for lean water.',
    };
  if (h.goal === 'reserves')
    return {
      action: 'mixed',
      reason: 'Reserves are comfortable; split gathering and discovery.',
    };
  return {
    action: 'explore',
    reason: 'Reserves cover the chosen buffer; pursue discoveries.',
  };
}
export function surveyDecision(
  h: HabitatState,
  stocks: EconomyState['resources'],
): { action: ForageAction; reason: string } {
  const tide = tideAt(h);
  if ((h.progress?.surveys[tide.phase.id] ?? 0) < surveyEffortRequired) {
    const canFund =
      stocks.nutrients >=
        h.nutrientFloor +
          surveyEffortRequired * expedition.nutrients * tide.phase.cost +
          10 &&
      stocks.energy >=
        h.energyFloor +
          surveyEffortRequired * expedition.energy * tide.phase.cost +
          5;
    return canFund
      ? {
          action: 'explore',
          reason:
            'Survey this tide phase while expedition supplies are available.',
        }
      : {
          action: 'gather',
          reason: 'Prepare supplies for the unfinished field survey.',
        };
  }
  return fixedDecision(h, stocks);
}
export function completeLagoonProject(state: EconomyState): EconomyState {
  const h = state.habitat;
  if (!h || discoveryCount(h) !== 3 || h.progress?.lagoonUnlocked) return state;
  if (
    Object.entries(lagoonProjectCost).some(
      ([key, cost]) =>
        state.resources[key as keyof typeof lagoonProjectCost] < cost,
    )
  )
    return state;
  const resources = { ...state.resources };
  for (const [key, cost] of Object.entries(lagoonProjectCost))
    resources[key as keyof typeof lagoonProjectCost] -= cost;
  return {
    ...state,
    resources,
    habitat: {
      ...h,
      progress: { ...(h.progress ?? initialProgress()), lagoonUnlocked: true },
    },
    history: [
      ...(state.history ?? []),
      {
        message:
          'Sheltered lagoon established. A calmer foraging location is now available.',
        kind: 'habitat' as const,
        time: state.simulationSeconds ?? 0,
      },
    ].slice(-60),
  };
}
export function chooseHabitatZone(
  state: EconomyState,
  zone: 'shallows' | 'lagoon',
): EconomyState {
  const h = state.habitat;
  if (
    !h ||
    !['shallows', 'lagoon'].includes(zone) ||
    (zone === 'lagoon' && !h.progress?.lagoonUnlocked) ||
    (h.progress?.zone ?? 'shallows') === zone
  )
    return state;
  return {
    ...state,
    habitat: { ...h, progress: { ...(h.progress ?? initialProgress()), zone } },
    history: [
      ...(state.history ?? []),
      {
        kind: 'habitat' as const,
        time: state.simulationSeconds ?? 0,
        message: `Foraging team moved to the ${zone === 'lagoon' ? 'sheltered lagoon' : 'tidal shallows'}.`,
      },
    ].slice(-60),
  };
}
export function configureHabitat(
  state: EconomyState,
  patch: Partial<
    Pick<
      HabitatState,
      'team' | 'mode' | 'action' | 'goal' | 'nutrientFloor' | 'energyFloor'
    >
  >,
): EconomyState {
  if (patch.mode === 'learned') return state; // Only evaluated adoption may enter this mode.
  if (!state.habitat) {
    if (!state.structures.membrane) return state;
    return { ...state, habitat: initialHabitat() };
  }
  const h = { ...state.habitat, ...patch };
  const assigned = Object.values(state.allocations).reduce((a, b) => a + b, 0);
  if (
    !Number.isSafeInteger(h.team) ||
    h.team < 0 ||
    h.team >
      Math.min(
        expedition.teamLimit,
        Math.floor(state.resources.population) - assigned,
      )
  )
    return state;
  if (
    !['manual', 'fixed', 'learned'].includes(h.mode) ||
    !['gather', 'mixed', 'explore'].includes(h.action) ||
    !['steady', 'discovery', 'reserves'].includes(h.goal)
  )
    return state;
  if (
    ![h.nutrientFloor, h.energyFloor].every(
      (v) => Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER,
    )
  )
    return state;
  if (h.mode === 'fixed') Object.assign(h, surveyDecision(h, state.resources));
  else h.reason = `Manual ${h.action} selected.`;
  return { ...state, habitat: h };
}
export function habitatFlow(
  h: HabitatState,
  stocks: EconomyState['resources'],
  seconds: number,
) {
  const { phase } = tideAt(h);
  const explorers =
    h.action === 'explore'
      ? h.team
      : h.action === 'mixed'
        ? Math.floor(h.team / 2)
        : 0;
  const gatherers = h.team - explorers;
  const nutrientCost = explorers * expedition.nutrients * phase.cost * seconds;
  const energyCost = explorers * expedition.energy * phase.cost * seconds;
  // Stocks already reflect the base colony's claims. Gathering output cannot
  // be spent before this step finishes, matching the economy's stock model.
  const speed = Math.max(
    0,
    Math.min(
      1,
      nutrientCost
        ? Math.max(0, stocks.nutrients - h.nutrientFloor) / nutrientCost
        : 1,
      energyCost ? Math.max(0, stocks.energy - h.energyFloor) / energyCost : 1,
    ),
  );
  return {
    insight: explorers * expedition.insight * phase.discovery * seconds * speed,
    nutrientsGathered:
      gatherers * expedition.gatherNutrients * phase.gather * seconds,
    energyGathered: gatherers * expedition.gatherEnergy * seconds,
    nutrientsSpent: nutrientCost * speed,
    energySpent: energyCost * speed,
    interruptedSeconds: explorers > 0 ? seconds * (1 - speed) : 0,
  };
}
export function applyHabitat(
  before: EconomyState,
  after: EconomyState,
  seconds: number,
): EconomyState {
  if (!before.habitat) return after;
  const h = {
    ...before.habitat,
    metrics: { ...before.habitat.metrics },
    progress: {
      ...(before.habitat.progress ?? initialProgress()),
      surveys: {
        ...(before.habitat.progress?.surveys ?? initialProgress().surveys),
      },
    },
  };
  if (h.mode === 'fixed' && h.elapsedMs % expedition.decisionMs === 0)
    Object.assign(h, surveyDecision(h, before.resources));
  const flow = habitatFlow(h, after.resources, seconds);
  after.resources.nutrients += flow.nutrientsGathered - flow.nutrientsSpent;
  after.resources.energy += flow.energyGathered - flow.energySpent;
  after.resources.insight += flow.insight;
  for (const key of Object.keys(flow) as (keyof typeof flow)[])
    h.metrics[key] += flow[key];
  const phase = tideAt(h).phase;
  const previous = h.progress.surveys[phase.id];
  h.progress.surveys[phase.id] = Math.min(
    surveyEffortRequired,
    previous + flow.nutrientsSpent / (expedition.nutrients * phase.cost),
  );
  if (
    previous < surveyEffortRequired &&
    h.progress.surveys[phase.id] >= surveyEffortRequired
  )
    after.history = [
      ...(after.history ?? []),
      {
        message: `Discovery: ${fieldSurveys.find((s) => s.phase === phase.id)!.name}.`,
        kind: 'habitat' as const,
        time: after.simulationSeconds ?? 0,
      },
    ].slice(-60);
  h.elapsedMs += Math.round(seconds * 1000);
  h.interrupted = flow.interruptedSeconds > 0;
  const messages: string[] = [];
  if (tideAt(h).phase.id !== tideAt(before.habitat).phase.id)
    messages.push(`${tideAt(h).phase.name}: ${tideAt(h).phase.cue}`);
  if (h.interrupted !== before.habitat.interrupted)
    messages.push(
      h.interrupted
        ? 'Expedition supply limited: protected reserves are not available for exploration.'
        : 'Expedition supply interruption ended.',
    );
  for (const message of messages)
    after.history = [
      ...(after.history ?? []),
      { message, kind: 'habitat' as const, time: after.simulationSeconds ?? 0 },
    ].slice(-60);
  after.habitat = h;
  return after;
}
export function validHabitat(value: unknown): value is HabitatState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const h = value as HabitatState;
  if (
    h.decisionUntilMs !== undefined &&
    (!Number.isSafeInteger(h.decisionUntilMs) || h.decisionUntilMs < 0)
  )
    return false;
  const p = h.progress;
  if (
    p !== undefined &&
    (!p ||
      !['shallows', 'lagoon'].includes(p.zone) ||
      typeof p.lagoonUnlocked !== 'boolean' ||
      !p.surveys ||
      !fieldSurveys.every(
        (s) =>
          Number.isFinite(p.surveys[s.phase]) &&
          p.surveys[s.phase] >= 0 &&
          p.surveys[s.phase] <= surveyEffortRequired,
      ) ||
      (p.zone === 'lagoon' && !p.lagoonUnlocked) ||
      (p.lagoonUnlocked && discoveryCount(h) !== 3))
  )
    return false;
  return (
    h.id === 'tidal_shallows' &&
    Number.isSafeInteger(h.seed) &&
    h.seed >= 0 &&
    h.seed <= 0xffffffff &&
    Number.isSafeInteger(h.elapsedMs) &&
    h.elapsedMs >= 0 &&
    h.elapsedMs % 250 === 0 &&
    Number.isSafeInteger(h.team) &&
    h.team >= 0 &&
    h.team <= expedition.teamLimit &&
    ['manual', 'fixed', 'learned'].includes(h.mode) &&
    ['gather', 'mixed', 'explore'].includes(h.action) &&
    ['steady', 'discovery', 'reserves'].includes(h.goal) &&
    [h.nutrientFloor, h.energyFloor].every(
      (v) => Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER,
    ) &&
    typeof h.interrupted === 'boolean' &&
    typeof h.reason === 'string' &&
    h.reason.length <= 200 &&
    !!h.metrics &&
    typeof h.metrics === 'object' &&
    Object.keys(initialHabitat().metrics).every((key) => {
      const v = h.metrics[key as keyof typeof h.metrics];
      return Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
    })
  );
}
